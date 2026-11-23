const V='hcl-v24',SHELL=['./','index.html','optima-salud.html','ser-salud-empresas.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','optima.webmanifest','optima-icon-180.png','optima-icon-192.png','optima-icon-512.png','logo.png','firma.png','pericias.html'],
XL='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(V);
  await Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})));try{await c.add(XL)}catch(_){}await self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==V)await caches.delete(k);await self.clients.claim()})())});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.href===XL){e.respondWith(caches.match(XL).then(m=>m||fetch(r).then(x=>{const c=x.clone();caches.open(V).then(ca=>ca.put(XL,c));return x})));return}
  if(u.origin!==location.origin)return;
  e.respondWith((async()=>{const c=await caches.open(V);
    const net=fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x});
    const to=new Promise((_,rej)=>setTimeout(rej,3500));
    try{return await Promise.race([net,to])}
    catch(_){const m=(await c.match(r,{ignoreSearch:true}))||(r.mode==='navigate'?await c.match('index.html'):null);return m||net}})())});
