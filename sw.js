/* Generated from this template; cache contains public static files only. */
const REVISION = "3f95db37c21ca4eb7cd41800";
const FILES = ["icons/icon-192.png","icons/icon-512.png","index.html","manifest.webmanifest"];
const scope = self.registration.scope;
const prefix = "english-it-static:" + scope + ":";
const cacheName = prefix + REVISION;
const urls = FILES.map(name=>new URL(name,scope).href);
const indexURL = new URL("index.html",scope).href;
self.addEventListener("install",event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    // Reload from network: never pre-cache stale HTTP responses from an earlier deployment.
    await cache.addAll(urls.map(url=>new Request(url,{cache:"reload",credentials:"same-origin"})));
  })());
});
self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener("message",event=>{
  if(event.data?.type==="ACTIVATE_UPDATE")event.waitUntil(self.skipWaiting());
});
self.addEventListener("fetch",event=>{
  const request=event.request;
  if(request.method!=="GET")return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;
  // Limit navigation fallback to this exact app entry, never another project or path.
  const navigation=request.mode==="navigate"&&(url.pathname===new URL(scope).pathname||url.pathname===new URL(indexURL).pathname);
  if(navigation){
    event.respondWith((async()=>{
      const cache=await caches.open(cacheName);
      return (await cache.match(indexURL))||fetch(request);
    })());
    return;
  }
  if(!urls.includes(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    return (await cache.match(url.href))||fetch(request);
  })());
});
