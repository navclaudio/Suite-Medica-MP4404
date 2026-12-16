/* PUENTE APK v2 · impresión/PDF, descargas, GPS, giroscopio y permisos (solo actúa dentro del APK) */
(function(){
var NB=window.AndroidPrintBridge;
window.NBPrint={app:!!NB,html:function(h,t){return false}};
if(!NB)return;
/* ---- PDF propio (no depende del diálogo de impresión de Android): HTML -> páginas A4 -> PDF -> Descargas/SaludOcupacional ---- */
function nbMsg(t,err){var d=document.getElementById('__nbmsg');if(!t){if(d)d.remove();return}
 if(!d){d=document.createElement('div');d.id='__nbmsg';d.style.cssText='position:fixed;left:12px;right:12px;bottom:70px;z-index:2147483647;padding:12px 14px;border-radius:10px;font:600 14px system-ui,sans-serif;color:#fff;text-align:center;box-shadow:0 4px 18px #0006';document.body.appendChild(d)}
 d.style.background=err?'#991b1b':'#12304f';d.textContent=t;if(err)setTimeout(function(){nbMsg('')},6000)}
function cssDe(doc){var out=[];
 function sel(s){s=String(s).replace(/:root/g,'.__nb').replace(/(^|[\s,>+~(])(html|body)(?![\w-])/g,'$1.__nb');for(var i=0;i<4;i++)s=s.replace(/\.__nb\s*[>+~]?\s*\.__nb/g,'.__nb');return s}
 function rules(rs,pr){for(var i=0;i<rs.length;i++){var r=rs[i];
  try{
   if(r.type===1)out.push(sel(r.selectorText)+'{'+r.style.cssText+'}');
   else if(r.type===4){var mt=r.media.mediaText;if(/print/.test(mt)&&!/not/.test(mt))rules(r.cssRules);else if(/^\s*screen\s*$/.test(mt))continue;else{out.push('@media '+mt+'{');rules(r.cssRules);out.push('}')}}
   else if(r.type===5||r.type===6)continue;
   else out.push(r.cssText)}catch(e){}}}
 for(var k=0;k<doc.styleSheets.length;k++){try{rules(doc.styleSheets[k].cssRules,0)}catch(e){}}
 return out.join('\n')}
function imgsADatos(doc){var L=doc.images,p=[];for(var i=0;i<L.length;i++)(function(im){
 if(/^data:/.test(im.src))return;
 p.push(new Promise(function(ok){function go(){try{var c=doc.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);im.setAttribute('src',c.toDataURL('image/png'))}catch(e){im.removeAttribute('src')}ok()}
  if(im.complete)go();else{im.onload=go;im.onerror=function(){im.removeAttribute('src');ok()};setTimeout(ok,4000)}}))})(L[i]);return Promise.all(p)}
function b64a(u8){var s='',n=0x8000;for(var i=0;i<u8.length;i+=n)s+=String.fromCharCode.apply(null,u8.subarray(i,i+n));return btoa(s)}
function armarPdf(pags,W,M){ // pags: [{jpg:Uint8Array,w,h}] en px CSS
 var k=595.28/794,PW=595.28,PH=841.89,enc=new TextEncoder(),parts=[],len=0,offs=[];
 function put(x){var u=typeof x==='string'?enc.encode(x):x;parts.push(u);len+=u.length}
 function obj(n,body){offs[n]=len;put(n+' 0 obj\n');put(body);put('\nendobj\n')}
 put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
 var kids=[];for(var i=0;i<pags.length;i++)kids.push((3+i*3)+' 0 R');
 obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,'<</Type/Pages/Count '+pags.length+'/Kids['+kids.join(' ')+']>>');
 for(var j=0;j<pags.length;j++){var p=pags[j],n=3+j*3,w=p.w*k,h=p.h*k,x=M*k,y=PH-M*k-h;
  obj(n,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+PW+' '+PH+']/Resources<</XObject<</Im0 '+(n+2)+' 0 R>>>>/Contents '+(n+1)+' 0 R>>');
  var cs='q '+w.toFixed(2)+' 0 0 '+h.toFixed(2)+' '+x.toFixed(2)+' '+y.toFixed(2)+' cm /Im0 Do Q';
  obj(n+1,'<</Length '+cs.length+'>>\nstream\n'+cs+'\nendstream');
  offs[n+2]=len;put((n+2)+' 0 obj\n<</Type/XObject/Subtype/Image/Width '+p.pw+'/Height '+p.ph+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+p.jpg.length+'>>\nstream\n');put(p.jpg);put('\nendstream\nendobj\n')}
 var total=2+pags.length*3,xr=len;put('xref\n0 '+(total+1)+'\n0000000000 65535 f \n');
 for(var q=1;q<=total;q++)put(('0000000000'+offs[q]).slice(-10)+' 00000 n \n');
 put('trailer\n<</Size '+(total+1)+'/Root 1 0 R>>\nstartxref\n'+xr+'\n%%EOF');
 var out=new Uint8Array(len),o=0;parts.forEach(function(u){out.set(u,o);o+=u.length});return out}

/* ---- plan B anti-blanco: PDF de TEXTO (Helvetica, WinAnsi) cuando el dibujo sale vacío ---- */
function extractText(root){var out=[],B=/^(P|DIV|H[1-6]|TR|LI|UL|OL|TABLE|SECTION|ARTICLE|HEADER|FOOTER|BLOCKQUOTE|PRE|FIELDSET)$/;
 (function w(n){if(n.nodeType===3){var t=n.nodeValue.replace(/\s+/g,' ');if(t.trim())out.push(t)}else if(n.nodeType===1){var tg=n.tagName;if(/^(SCRIPT|STYLE|NOSCRIPT|BUTTON|SVG|CANVAS)$/i.test(tg))return;try{if(n.hidden||n.ownerDocument.defaultView.getComputedStyle(n).display==='none')return}catch(e){}
  if(tg==='BR'){out.push('\n');return}var b=B.test(tg);if(b)out.push('\n');
  if(tg==='IMG'){return}
  for(var c=n.firstChild;c;c=c.nextSibling){w(c);if(c.nodeType===1&&/^(TD|TH)$/.test(c.tagName))out.push('  |  ')}
  if(b)out.push('\n')}})(root);
 return out.join('').replace(/[ \t]+\n/g,'\n').replace(/\n[ \t]+/g,'\n').replace(/\n{3,}/g,'\n\n').trim()}
function armarPdfTexto(txt){
 var FS=10,LH=13.5,PW=595.28,PH=841.89,MX=48,MY=52,maxW=PW-2*MX,cw=FS*0.54,per=Math.floor(maxW/cw),lines=[];
 var map={'‘':"'",'’':"'",'“':'"','”':'"','–':'-','—':'-','•':'-','…':'...',' ':' ','→':'->','✓':'v','✔':'v'};
 String(txt).split('\n').forEach(function(l){l=l.replace(/./g,function(c){return map[c]||c});if(!l.trim()){lines.push('');return}
  var cur='';l.split(' ').forEach(function(wd){while(wd.length>per){if(cur){lines.push(cur);cur=''}lines.push(wd.slice(0,per));wd=wd.slice(per)}
   if((cur+' '+wd).trim().length>per){lines.push(cur);cur=wd}else cur=(cur?cur+' ':'')+wd});if(cur)lines.push(cur)});
 var perPage=Math.floor((PH-2*MY)/LH),pages=[];for(var i=0;i<lines.length;i+=perPage)pages.push(lines.slice(i,i+perPage));if(!pages.length)pages=[['(documento vacío)']];
 var enc=new TextEncoder(),parts=[],len=0,offs=[];
 function put(x){var u=typeof x==='string'?enc.encode(x):x;parts.push(u);len+=u.length}
 function obj(n,b){offs[n]=len;put(n+' 0 obj\n');put(b);put('\nendobj\n')}
 function lat1(s){var u=new Uint8Array(s.length);for(var q=0;q<s.length;q++){var c=s.charCodeAt(q);u[q]=c<256?c:63}return u}
 function esc(s){return s.replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)')}
 put('%PDF-1.4\n');var kids=[];for(var p=0;p<pages.length;p++)kids.push((4+p*2)+' 0 R');
 obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,'<</Type/Pages/Count '+pages.length+'/Kids['+kids.join(' ')+']>>');
 obj(3,'<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>');
 for(var g=0;g<pages.length;g++){var n=4+g*2,cs='BT /F1 '+FS+' Tf '+LH+' TL '+MX+' '+(PH-MY)+' Td ';
  pages[g].forEach(function(l){cs+='('+esc(l)+') Tj T* '});cs+='ET';var cb=lat1(cs);
  obj(n,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+PW+' '+PH+']/Resources<</Font<</F1 3 0 R>>>>/Contents '+(n+1)+' 0 R>>');
  offs[n+1]=len;put((n+1)+' 0 obj\n<</Length '+cb.length+'>>\nstream\n');put(cb);put('\nendstream\nendobj\n')}
 var total=3+pages.length*2,xr=len;put('xref\n0 '+(total+1)+'\n0000000000 65535 f \n');
 for(var z=1;z<=total;z++)put(('0000000000'+offs[z]).slice(-10)+' 00000 n \n');
 put('trailer\n<</Size '+(total+1)+'/Root 1 0 R>>\nstartxref\n'+xr+'\n%%EOF');
 var out=new Uint8Array(len),o=0;parts.forEach(function(u){out.set(u,o);o+=u.length});return out}
function paginaBlanca(cv){try{if(window.NBForceBlank)return true;var s=document.createElement('canvas');s.width=80;s.height=Math.max(8,Math.round(80*cv.height/cv.width));var x=s.getContext('2d');x.drawImage(cv,0,0,s.width,s.height);var d=x.getImageData(0,0,s.width,s.height).data,n=0;for(var i=0;i<d.length;i+=4)if(d[i]<235||d[i+1]<235||d[i+2]<235)n++;return n<3}catch(e){return false}}
function htmlAPdf(html){return new Promise(function(res,rej){
 var W=794,M=40,CW=W-2*M,CH=1123-2*M,S=2,f=document.createElement('iframe');
 f.setAttribute('sandbox','allow-same-origin');f.style.cssText='position:fixed;left:-20000px;top:0;width:'+CW+'px;height:800px;border:0;visibility:hidden';
 var fin=false;function limp(){try{f.remove()}catch(e){}}
 f.onload=function(){if(fin)return;fin=true;setTimeout(function(){try{
  var doc=f.contentDocument;
  imgsADatos(doc).then(function(){
   var css=cssDe(doc),bd=doc.body,attrs='',ha=doc.documentElement.attributes,ba=bd.attributes,i2,bcls=bd.className||'',bsty=bd.getAttribute('style')||'';
   for(i2=0;i2<ha.length;i2++)if(!/^(class|style|lang)$/.test(ha[i2].name))attrs+=' '+ha[i2].name+'="'+String(ha[i2].value).replace(/"/g,'&quot;')+'"';
   for(i2=0;i2<ba.length;i2++)if(!/^(class|style)$/.test(ba[i2].name))attrs+=' '+ba[i2].name+'="'+String(ba[i2].value).replace(/"/g,'&quot;')+'"';
   var innerHtml=bd.innerHTML;
   /* se mide con el MISMO css (modo impresión) que se va a dibujar */
   var olds=doc.querySelectorAll('style,link[rel=stylesheet]');for(i2=0;i2<olds.length;i2++)olds[i2].remove();
   var st=doc.createElement('style');st.textContent=css;doc.head.appendChild(st);
   bd.removeAttribute('class');bd.removeAttribute('style');bd.style.cssText='margin:0;padding:0;background:#fff';
   bd.innerHTML='<div class="__nb '+bcls+'"'+attrs+' style="display:block;margin:8px;background:#fff;'+bsty.replace(/"/g,'&quot;')+'">'+innerHtml+'</div>';
   var wr=bd.firstChild,h=Math.max(bd.scrollHeight,wr.scrollHeight+16),cand=[],els=wr.getElementsByTagName('*');
   for(var i=0;i<els.length;i++){var r=els[i].getBoundingClientRect();if(r.height>0)cand.push(Math.round(r.bottom))}
   cand.sort(function(a,b){return a-b});
   if(cand.length&&cand[cand.length-1]>h)h=cand[cand.length-1]+8;
   var txt=extractText(wr),cuts=[],st0=0;while(st0<h-2){var lim=st0+CH,en;if(h<=lim)en=h;else{en=0;for(var c=0;c<cand.length;c++){if(cand[c]>lim)break;if(cand[c]>st0+CH*0.45)en=cand[c]}if(!en)en=lim}cuts.push([st0,en]);st0=en}
   var w=doc.createElement('div');w.innerHTML=innerHtml;var inner=new XMLSerializer().serializeToString(w).replace(/^<div[^>]*>/,'').replace(/<\/div>$/,'');
   var res2=[],idx=0,blancas=0;
   (function next(){if(idx>=cuts.length){limp();if(blancas===cuts.length&&txt.replace(/\s/g,'').length>20){nbMsg('Se generó el PDF en modo texto.',false);res(armarPdfTexto(txt))}else res(armarPdf(res2,W,M));return}
    var a=cuts[idx][0],b=cuts[idx][1],H=Math.max(1,b-a);
    var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+CW+'" height="'+H+'"><rect width="100%" height="100%" fill="#fff"/><foreignObject x="0" y="0" width="'+CW+'" height="'+H+'"><div xmlns="http://www.w3.org/1999/xhtml" style="width:'+CW+'px;height:'+H+'px;overflow:hidden;background:#fff"><div class="__nb '+(bd.className||'')+'"'+attrs+' style="display:block;margin:8px;background:#fff;'+(bd.getAttribute('style')||'').replace(/"/g,'&quot;')+';transform:translateY(-'+(a)+'px)"><style>'+css.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</style>'+inner+'</div></div></foreignObject></svg>';
    var im=new Image();im.onload=function(){try{
      var cv=document.createElement('canvas');cv.width=CW*S;cv.height=H*S;var cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);cx.drawImage(im,0,0,cv.width,cv.height);
      if(paginaBlanca(cv))blancas++;var d=cv.toDataURL('image/jpeg',0.88),bin=atob(d.slice(d.indexOf(',')+1)),u=new Uint8Array(bin.length);for(var q=0;q<bin.length;q++)u[q]=bin.charCodeAt(q);
      res2.push({jpg:u,w:CW,h:H,pw:cv.width,ph:cv.height});idx++;setTimeout(next,0)}catch(e){limp();if(txt.replace(/\s/g,'').length>20){res(armarPdfTexto(txt))}else rej(e)}};
    im.onerror=function(){limp();if(txt.replace(/\s/g,'').length>20){nbMsg('Se generó el PDF en modo texto.',false);res(armarPdfTexto(txt))}else rej(new Error('No se pudo dibujar la página '+(idx+1)))};
    im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)})()
  }).catch(function(e){limp();rej(e)})}catch(e){limp();rej(e)}},350)};
 document.body.appendChild(f);f.srcdoc=String(html)})}
function nombrePdf(t){var d=new Date(),p=function(n){return('0'+n).slice(-2)};
 return(String(t||document.title||'Documento').replace(/[^\w\- áéíóúñÁÉÍÓÚÑ]/g,'').trim().replace(/\s+/g,'_').slice(0,60)||'Documento')+'_'+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'_'+p(d.getHours())+p(d.getMinutes())+'.pdf'}
window.NBPdf=htmlAPdf;
NBPrint.html=function(h,t){
 nbMsg('⏳ Generando PDF…');
 htmlAPdf(h).then(function(u8){nbMsg('');call('saveFile',nombrePdf(t),'application/pdf',b64a(u8))})
 .catch(function(e){nbMsg('No se pudo armar el PDF ('+(e&&e.message||e)+'). Abriendo impresión de Android…',true);try{NB.printHtml(String(h),String(t||document.title||'Documento'))}catch(x){}});
 return true};
function call(m){try{if(typeof NB[m]==='function')return NB[m].apply(NB,[].slice.call(arguments,1))}catch(e){}return undefined}
call('requestAllPermissions');
function openExt(u){u=String(u||'');if(!u)return;if(NB.openExternal)call('openExternal',u);else location.href=u}
window.NBOpenExt=openExt;

/* ---- imprimir la página actual (con los valores cargados y las firmas) ---- */
function cleanDoc(){
 var c=document.documentElement.cloneNode(true);
 var s=document.querySelectorAll('input,textarea,select'),d=c.querySelectorAll('input,textarea,select');
 for(var i=0;i<s.length&&i<d.length;i++){var a=s[i],b=d[i];
  if(a.tagName==='TEXTAREA')b.textContent=a.value;
  else if(a.tagName==='SELECT'){for(var k=0;k<b.options.length;k++){if(k===a.selectedIndex)b.options[k].setAttribute('selected','');else b.options[k].removeAttribute('selected')}}
  else if(a.type==='checkbox'||a.type==='radio'){if(a.checked)b.setAttribute('checked','');else b.removeAttribute('checked')}
  else if(a.type!=='file'&&a.type!=='password')b.setAttribute('value',a.value)}
 var cs=document.querySelectorAll('canvas'),cd=c.querySelectorAll('canvas');
 for(var j=0;j<cs.length&&j<cd.length;j++){try{var im=document.createElement('img');im.src=cs[j].toDataURL();im.style.maxWidth='100%';cd[j].parentNode.replaceChild(im,cd[j])}catch(e){}}
 var sc=c.querySelectorAll('script');for(var x=0;x<sc.length;x++)sc[x].parentNode.removeChild(sc[x]);
 return '<!DOCTYPE html>'+c.outerHTML}
window.print=function(){NBPrint.html(cleanDoc(),document.title)};

/* ---- ventanas nuevas: informes para imprimir y enlaces externos ---- */
var _open=window.open;
window.open=function(u){
 u=u==null?'':String(u);
 if(!u||u==='about:blank'){
  var buf='',doc={title:'',write:function(){buf+=[].join.call(arguments,'')},writeln:function(){buf+=[].join.call(arguments,'')+'\n'},open:function(){buf='';return doc},close:function(){}};
  var fw={closed:false,opener:window,document:doc,focus:function(){},blur:function(){},close:function(){fw.closed=true},print:function(){NBPrint.html(buf,doc.title||document.title)}};
  var loc={assign:openExt,replace:openExt};Object.defineProperty(loc,'href',{set:openExt,get:function(){return 'about:blank'}});
  Object.defineProperty(fw,'location',{get:function(){return loc},set:function(x){openExt(x)}});
  return fw}
 var abs;try{abs=new URL(u,location.href)}catch(e){abs=null}
 if(abs&&abs.origin!==location.origin){openExt(abs.href);return {closed:false,close:function(){},focus:function(){}}}
 return _open.apply(window,arguments)};

/* ---- descargas (Excel, Word, PDF, CSV, respaldos) ---- */
var _rev=URL.revokeObjectURL;URL.revokeObjectURL=function(u){setTimeout(function(){try{_rev.call(URL,u)}catch(e){}},120000)};
function save(href,name){
 fetch(href).then(function(r){return r.blob()}).then(function(b){var fr=new FileReader();fr.onload=function(){var s=String(fr.result),i=s.indexOf(',');call('saveFile',name||'archivo',b.type||'application/octet-stream',s.slice(i+1))};fr.readAsDataURL(b)})
 .catch(function(e){alert('No se pudo guardar el archivo: '+e.message)})}
window.NBSave=save;
var _click=HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click=function(){if(this.hasAttribute('download')&&/^(blob:|data:)/.test(this.href)){save(this.href,this.getAttribute('download')||'archivo');return}return _click.apply(this,arguments)};
document.addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('a');if(!a||!a.href)return;
 if(a.hasAttribute('download')&&/^(blob:|data:)/.test(a.href)){e.preventDefault();save(a.href,a.getAttribute('download')||'archivo');return}
 if(a.target==='_blank'||/^(mailto:|tel:|whatsapp:|geo:)/i.test(a.href)){var abs;try{abs=new URL(a.href)}catch(x){abs=null}if(abs&&abs.origin!==location.origin){e.preventDefault();openExt(abs.href)}}},true);

/* ---- GPS forzado: permisos + GPS nativo + GPS del navegador, el primero que responda ---- */
if(navigator.geolocation){
 var G=navigator.geolocation,_gcp=G.getCurrentPosition.bind(G);
 var nat=function(){var r=String(call('getNativeLocation')||'');if(r.indexOf(',')<0)return null;var p=r.split(',');return{coords:{latitude:+p[0],longitude:+p[1],accuracy:+p[2]||20,altitude:null,altitudeAccuracy:null,heading:null,speed:null},timestamp:+p[3]||Date.now()}};
 G.getCurrentPosition=function(ok,err,opt){
  call('requestAllPermissions');call('startLocation');
  var done=false,t0=Date.now(),lim=Math.max(8000,(opt&&opt.timeout)||15000);
  function fin(p){if(done)return;done=true;try{ok(p)}catch(e){}}
  try{_gcp(fin,function(){},{enableHighAccuracy:true,timeout:lim,maximumAge:0})}catch(e){}
  (function poll(){if(done)return;var p=nat();
   if(p&&Date.now()-p.timestamp<120000){fin(p);return}
   if(Date.now()-t0>lim){if(p){fin(p);return}done=true;
    if(call('isLocationEnabled')===false&&confirm('La ubicación del celular está apagada. ¿Abrir la configuración para activarla?'))call('openLocationSettings');
    if(err)try{err({code:3,message:'Sin señal GPS'})}catch(e){}return}
   setTimeout(poll,500)})()};
}

/* ---- giroscopio / inclinómetro: si el navegador no entrega datos, los manda el sensor nativo ---- */
var lastReal=0,_ael=window.addEventListener;
_ael.call(window,'deviceorientation',function(e){if(e.isTrusted&&e.beta!=null)lastReal=Date.now()},true);
window.__nbOri=function(a,b,g){if(Date.now()-lastReal<1500)return;var ev;
 try{ev=new DeviceOrientationEvent('deviceorientation',{alpha:a,beta:b,gamma:g,absolute:false})}catch(x){ev=document.createEvent('Event');ev.initEvent('deviceorientation',true,true);ev.alpha=a;ev.beta=b;ev.gamma=g}
 window.dispatchEvent(ev)};
try{[window.DeviceOrientationEvent,window.DeviceMotionEvent].forEach(function(E){if(E){try{Object.defineProperty(E,'requestPermission',{configurable:true,writable:true,value:function(){call('startSensors');return Promise.resolve('granted')}})}catch(x){E.requestPermission=function(){call('startSensors');return Promise.resolve('granted')}}}})}catch(e){}
window.addEventListener=function(t){if(t==='deviceorientation'||t==='deviceorientationabsolute'||t==='devicemotion')call('startSensors');return _ael.apply(this,arguments)};
})();
