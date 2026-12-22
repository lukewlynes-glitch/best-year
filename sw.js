// Network first (so updates arrive), cache when there is no signal. Only touches its own caches:
// other sites on this github.io address share the same storage.
const CACHE='by27-shell-20261222135918',DATA='by27-data';
const FILES=['./','app.enc.json','manifest.webmanifest','icon-180.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('by27-shell-')&&k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('.ics'))return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE),hit=await c.match(e.request,{ignoreSearch:true});
    const net=fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok)e.waitUntil(c.put(e.request,r.clone()));return r});
    if(!hit)return net;
    net.catch(()=>{});
    return Promise.race([net.catch(()=>hit),new Promise(r=>setTimeout(()=>r(hit),4000))]);
  })());
});
self.addEventListener('push',e=>e.waitUntil((async()=>{
  let d={};try{d=e.data.json()}catch(x){}
  try{if(d.z){
    const raw=Uint8Array.from(atob(d.z),c=>c.charCodeAt(0));
    const txt=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'))).text();
    await (await caches.open(DATA)).put('snapshot',new Response(txt,{headers:{'Content-Type':'application/json'}}));
  }}catch(x){}
  await self.registration.showNotification(d.t||'Best Year',{body:d.b||'Time for a check-in',tag:d.tag||'best-year',icon:'icon-512.png'});
})()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{
  const w=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).find(c=>c.url.startsWith(self.registration.scope));
  if(w){await w.focus();w.postMessage('alerts')}else await self.clients.openWindow('./#alerts');
})())});
