package ar.com.medicolaboralsalta.app;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.core.location.LocationManagerCompat;

import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Puente nativo para todos los HTML de la app: expone window.AndroidPrintBridge
 * (impresión / PDF, guardado de archivos, GPS, sensores, permisos y enlaces externos).
 */
@CapacitorPlugin(name = "NativeBridge")
public class NativeBridgePlugin extends Plugin implements SensorEventListener, LocationListener {

    private static final String[] PERMS = {
            Manifest.permission.ACCESS_FINE_LOCATION,
            Manifest.permission.ACCESS_COARSE_LOCATION,
            Manifest.permission.CAMERA
    };

    private final List<WebView> printViews = new ArrayList<>();
    private final Handler main = new Handler(Looper.getMainLooper());
    private Location best = null;
    private boolean locOn = false;
    private boolean sensWanted = false;
    private boolean sensOn = false;
    private long lastPush = 0;

    @Override
    public void load() {
        getBridge().getWebView().addJavascriptInterface(new JsApi(), "AndroidPrintBridge");
        main.postDelayed(this::askPermissions, 800);
    }

    @Override
    protected void handleOnPause() {
        super.handleOnPause();
        unregisterSensors();
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (sensWanted) registerSensors();
    }

    /* ---------------- permisos ---------------- */

    private boolean has(String p) {
        return ContextCompat.checkSelfPermission(getContext(), p) == PackageManager.PERMISSION_GRANTED;
    }

    private void askPermissions() {
        Activity a = getActivity();
        if (a == null) return;
        List<String> miss = new ArrayList<>();
        for (String p : PERMS) if (!has(p)) miss.add(p);
        if (!miss.isEmpty()) ActivityCompat.requestPermissions(a, miss.toArray(new String[0]), 7311);
        else startLocation();
    }

    /* ---------------- GPS ---------------- */

    private void startLocation() {
        if (!(has(Manifest.permission.ACCESS_FINE_LOCATION) || has(Manifest.permission.ACCESS_COARSE_LOCATION))) return;
        LocationManager lm = (LocationManager) getContext().getSystemService(Context.LOCATION_SERVICE);
        if (lm == null) return;
        try {
            for (String pr : new String[]{LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER, LocationManager.PASSIVE_PROVIDER}) {
                try {
                    Location l = lm.getLastKnownLocation(pr);
                    if (l != null) offer(l);
                } catch (Exception ignored) { }
            }
            if (!locOn) {
                if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER))
                    lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000, 0, this, Looper.getMainLooper());
                if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER))
                    lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 2000, 0, this, Looper.getMainLooper());
                locOn = true;
                main.postDelayed(this::stopLocation, 180000);
            }
        } catch (SecurityException ignored) { }
    }

    private void stopLocation() {
        try {
            LocationManager lm = (LocationManager) getContext().getSystemService(Context.LOCATION_SERVICE);
            if (lm != null) lm.removeUpdates(this);
        } catch (Exception ignored) { }
        locOn = false;
    }

    private synchronized void offer(Location l) {
        if (l == null) return;
        if (best == null || l.getTime() - best.getTime() > 10000 || l.getAccuracy() <= best.getAccuracy()) best = l;
    }

    @Override public void onLocationChanged(Location location) { offer(location); }
    @Override public void onStatusChanged(String provider, int status, Bundle extras) { }
    @Override public void onProviderEnabled(String provider) { }
    @Override public void onProviderDisabled(String provider) { }

    /* ---------------- sensores (giroscopio / inclinómetro) ---------------- */

    private void registerSensors() {
        SensorManager sm = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        if (sm == null || sensOn) return;
        Sensor s = sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        if (s == null) s = sm.getDefaultSensor(Sensor.TYPE_GAME_ROTATION_VECTOR);
        if (s == null) return;
        sm.registerListener(this, s, SensorManager.SENSOR_DELAY_GAME);
        sensOn = true;
    }

    private void unregisterSensors() {
        SensorManager sm = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        if (sm != null) sm.unregisterListener(this);
        sensOn = false;
    }

    @Override
    public void onSensorChanged(SensorEvent e) {
        long now = SystemClock.uptimeMillis();
        if (now - lastPush < 50) return;
        lastPush = now;
        float[] r = new float[9];
        SensorManager.getRotationMatrixFromVector(r, e.values);
        double a, b, g;
        // Misma conversión que usa Chrome para DeviceOrientationEvent (alpha, beta, gamma)
        if (r[8] > 0) {
            a = Math.atan2(-r[1], r[4]);
            b = Math.asin(Math.max(-1, Math.min(1, r[7])));
            g = Math.atan2(-r[6], r[8]);
        } else if (r[8] < 0) {
            a = Math.atan2(r[1], -r[4]);
            b = -Math.asin(Math.max(-1, Math.min(1, r[7])));
            b += (b >= 0) ? -Math.PI : Math.PI;
            g = Math.atan2(r[6], -r[8]);
        } else {
            a = Math.atan2(r[3], r[0]);
            b = (r[7] > 0) ? Math.PI / 2 : -Math.PI / 2;
            g = 0;
        }
        if (a < 0) a += 2 * Math.PI;
        final String js = String.format(Locale.US, "window.__nbOri&&window.__nbOri(%.2f,%.2f,%.2f)",
                Math.toDegrees(a), Math.toDegrees(b), Math.toDegrees(g));
        final WebView wv = getBridge().getWebView();
        wv.post(() -> wv.evaluateJavascript(js, null));
    }

    @Override public void onAccuracyChanged(Sensor sensor, int accuracy) { }

    /* ---------------- archivos ---------------- */

    private void toast(String m) {
        main.post(() -> Toast.makeText(getContext(), m, Toast.LENGTH_LONG).show());
    }

    private String saveFile(String name, String mime, String b64) {
        Context ctx = getContext();
        try {
            if (name == null || name.trim().isEmpty()) name = "archivo";
            name = name.replaceAll("[\\\\/:*?\"<>|]", "_");
            if (mime == null || mime.isEmpty()) mime = "application/octet-stream";
            byte[] data = Base64.decode(b64, Base64.DEFAULT);
            Uri uri;
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                cv.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/SaludOcupacional");
                ContentResolver cr = ctx.getContentResolver();
                uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                if (uri == null) throw new Exception("No se pudo crear el archivo");
                try (OutputStream os = cr.openOutputStream(uri)) {
                    if (os == null) throw new Exception("No se pudo escribir el archivo");
                    os.write(data);
                }
            } else {
                File dir = ctx.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (dir == null) dir = ctx.getCacheDir();
                if (!dir.exists()) dir.mkdirs();
                File f = new File(dir, name);
                try (FileOutputStream os = new FileOutputStream(f)) { os.write(data); }
                uri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", f);
            }
            toast("Guardado en Descargas/SaludOcupacional: " + name);
            final Uri u = uri;
            final String mt = mime;
            main.post(() -> {
                try {
                    Intent i = new Intent(Intent.ACTION_VIEW);
                    i.setDataAndType(u, mt);
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                    getActivity().startActivity(Intent.createChooser(i, "Abrir con"));
                } catch (Exception ignored) { }
            });
            return uri.toString();
        } catch (Exception ex) {
            toast("No se pudo guardar: " + ex.getMessage());
            return "";
        }
    }

    /* ---------------- impresión ---------------- */

    private void printHtml(final String html, final String title) {
        final Activity act = getActivity();
        if (act == null) return;
        act.runOnUiThread(() -> {
            final WebView pw = new WebView(act);
            pw.getSettings().setJavaScriptEnabled(true);
            pw.setWebViewClient(new WebViewClient() {
                boolean done = false;

                @Override
                public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                    try {
                        return getBridge().getLocalServer().shouldInterceptRequest(req);
                    } catch (Exception e) {
                        return null;
                    }
                }

                @Override
                public void onPageFinished(WebView v, String url) {
                    if (done) return;
                    done = true;
                    v.postDelayed(() -> printWebView(v, title), 500);
                }
            });
            printViews.add(pw);
            if (printViews.size() > 3) printViews.remove(0);
            pw.loadDataWithBaseURL("https://localhost/", html, "text/html", "UTF-8", null);
        });
    }

    private void printWebView(WebView v, String title) {
        try {
            String t = (title == null || title.trim().isEmpty()) ? "Documento" : title.trim();
            PrintManager pm = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
            PrintDocumentAdapter ad = v.createPrintDocumentAdapter(t);
            pm.print(t, ad, new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
        } catch (Exception e) {
            toast("No se pudo imprimir: " + e.getMessage());
        }
    }

    private void openUrl(String url) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(i);
        } catch (ActivityNotFoundException e) {
            toast("No hay una app para abrir: " + url);
        } catch (Exception e) {
            toast("No se pudo abrir el enlace");
        }
    }

    /* ---------------- API visible desde JavaScript ---------------- */

    public class JsApi {
        @JavascriptInterface public boolean isApp() { return true; }

        @JavascriptInterface public void requestAllPermissions() { main.post(NativeBridgePlugin.this::askPermissions); }

        @JavascriptInterface public void startLocation() { main.post(NativeBridgePlugin.this::startLocation); }

        @JavascriptInterface
        public String getNativeLocation() {
            Location l;
            synchronized (NativeBridgePlugin.this) { l = best; }
            if (l == null) return "";
            if (System.currentTimeMillis() - l.getTime() > 600000) return "";
            return String.format(Locale.US, "%.7f,%.7f,%.1f,%d", l.getLatitude(), l.getLongitude(), l.getAccuracy(), l.getTime());
        }

        @JavascriptInterface
        public boolean isLocationEnabled() {
            LocationManager lm = (LocationManager) getContext().getSystemService(Context.LOCATION_SERVICE);
            return lm != null && LocationManagerCompat.isLocationEnabled(lm);
        }

        @JavascriptInterface
        public void openLocationSettings() {
            main.post(() -> {
                try {
                    Intent i = new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getActivity().startActivity(i);
                } catch (Exception ignored) { }
            });
        }

        @JavascriptInterface public void startSensors() { sensWanted = true; main.post(NativeBridgePlugin.this::registerSensors); }

        @JavascriptInterface public void stopSensors() { sensWanted = false; main.post(NativeBridgePlugin.this::unregisterSensors); }

        @JavascriptInterface public void printHtml(String html, String title) { NativeBridgePlugin.this.printHtml(html, title); }

        @JavascriptInterface
        public void printDocument(String title) {
            main.post(() -> printWebView(getBridge().getWebView(), title));
        }

        @JavascriptInterface public String saveFile(String name, String mime, String b64) { return NativeBridgePlugin.this.saveFile(name, mime, b64); }

        @JavascriptInterface public void saveAndOpenPdf(String name, String b64) { NativeBridgePlugin.this.saveFile(name, "application/pdf", b64); }

        @JavascriptInterface public void openExternal(String url) { main.post(() -> openUrl(url)); }

        @JavascriptInterface
        public void openWhatsApp(String num, String text) {
            String n = num == null ? "" : num.replaceAll("\\D", "");
            String u = "https://wa.me/" + n + "?text=" + Uri.encode(text == null ? "" : text);
            main.post(() -> openUrl(u));
        }

        @JavascriptInterface
        public void openEmail(String to, String subject, String body) {
            String u = "mailto:" + (to == null ? "" : Uri.encode(to, "@.+-_")) + "?subject=" + Uri.encode(subject == null ? "" : subject) + "&body=" + Uri.encode(body == null ? "" : body);
            main.post(() -> openUrl(u));
        }
    }
}
