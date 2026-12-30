// Always asks the network first, so updates show up right away. The saved copy is only for when there's no signal.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!='GET'||!r.url.startsWith(self.registration.scope))return;
 e.respondWith(fetch(r,r.mode=='navigate'?{}:{cache:'no-cache'}).then(a=>{if(a.ok){const c=a.clone();e.waitUntil(caches.open('app').then(k=>k.put(r.url.split(/[?#]/)[0],c)))}return a}).catch(async x=>{const a=await caches.match(r.url.split(/[?#]/)[0]);if(a)return a;throw x}))});
