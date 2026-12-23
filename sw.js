// Calicatas V2: permite abrir la app sin señal.
// Cambiar VERSION en cada publicación: así el teléfono baja el conjunto completo de archivos y ofrece actualizar.
const VERSION='calv2-prueba-10';
const ARCHIVOS=['./','./geoc_comun.js','./porchet.js','./guia.js','./mapa.js','./leaflet.js','./leaflet.css','./geoc_logo.png','./manifest.webmanifest','./icono-180.png','./icono-192.png','./icono-512.png'];
self.addEventListener('install',e=>e.waitUntil(
  caches.open(VERSION).then(c=>c.addAll(ARCHIVOS.map(a=>new Request(a,{cache:'reload'}))))
));
self.addEventListener('activate',e=>e.waitUntil(
  // Solo borra versiones anteriores de esta app: el dominio se comparte con otras
  caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('calv2-')&&x!==VERSION).map(x=>caches.delete(x)))).then(()=>self.clients.claim())
));
self.addEventListener('message',e=>{if(e.data==='activar')self.skipWaiting();});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;   // el Sheet va siempre directo
  e.respondWith(caches.open(VERSION).then(async c=>{
    const g=await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true});
    return g||fetch(e.request);
  }));
});
