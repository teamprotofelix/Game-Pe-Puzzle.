// Claim Match v3.0: versioned, self-contained GitHub Pages/subpath offline cache.
const CACHE='claim-match-v3.0.0';
const BASE=new URL('./',self.registration.scope);
const CORE=['./','./index.html','./manifest.webmanifest','./css/main.css','./css/game.css','./css/responsive.css','./css/v2.css','./js/app.bundle.js?v=3.0.0','./assets/asset-manifest.json'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(CORE.map(f=>new URL(f,BASE).href));
 const manifest=await cache.match(new URL('./assets/asset-manifest.json',BASE));
 if(!manifest)throw new Error('asset manifest unavailable');
 const files=await manifest.json();
 for(let i=0;i<files.length;i+=10){const batch=files.slice(i,i+10);
  await Promise.all(batch.map(path=>cache.add(new URL(path,BASE).href)));
 }
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('claim-match-')&&name!==CACHE)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin||!url.pathname.startsWith(BASE.pathname))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  // HTML is network-first to avoid stale v1 game shells after an update.
  if(req.mode==='navigate'||url.pathname.endsWith('/index.html')){
   try{const live=await fetch(req);if(live.ok){await cache.put(req,live.clone());return live}}catch(e){}
   return await cache.match(req)||await cache.match(new URL('./index.html',BASE))||new Response('Offline install not ready',{status:503});
  }
  const cached=await cache.match(req);if(cached)return cached;
  try{const live=await fetch(req);if(live.ok)await cache.put(req,live.clone());return live}
  catch(e){return new Response('Offline asset unavailable',{status:503})}
 })());
});
