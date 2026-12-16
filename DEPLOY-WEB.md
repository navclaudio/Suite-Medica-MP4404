# Publicar la versión web (iPad / navegador) gratis

Subí SOLO la carpeta `www` (sus archivos: index.html, optima-salud.html, ser-salud-empresas.html, pericias.html, sw.js, manifest.webmanifest, iconos y `_headers`). La página de entrada es `index.html`; Óptima está en `/optima-salud.html`.

## Opción A · Netlify (la más fácil, sin cuenta de GitHub)
1. Entrá a app.netlify.com y creá cuenta gratis.
2. "Add new site" → "Deploy manually".
3. Arrastrá la carpeta `www` completa a la zona de carga.
4. Te da un link tipo `https://algo.netlify.app`. Opcional: Site settings → Change site name.
5. Para actualizar: Deploys → arrastrá de nuevo la carpeta `www`. En `sw.js` cambiá `salud-v1` por `salud-v2` (así los equipos bajan la versión nueva).

## Opción B · Cloudflare Pages
1. dash.cloudflare.com → Workers & Pages → Create → Pages → "Upload assets".
2. Nombre del proyecto, subí la carpeta `www`, "Deploy".
3. Link: `https://nombre.pages.dev`. Para actualizar: "Create new deployment" y subí la carpeta de nuevo (y cambiá la versión en `sw.js`).

## En el iPad
1. Abrí el link en **Safari** (no Chrome) con internet.
2. Entrá una vez a cada app que uses (así quedan guardadas para abrir sin señal).
3. Compartir → **Agregar a pantalla de inicio**. Abrila siempre desde ese ícono.
4. Permitir ubicación cuando la pida. Para imprimir: Compartir → Imprimir/Guardar en Archivos.

## Importante
- Los usuarios y datos son los mismos que en el APK (Supabase).
- Probá siempre a abrir la app una vez con señal antes de salir a domicilio.
- No es una cuenta pública de datos: los datos solo se ven con usuario y clave.
