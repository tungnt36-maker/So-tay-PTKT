// so-tay-ptkt v10
self.addEventListener("install",e=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);if(u.origin!==location.origin)return;
 if(u.pathname.includes("/img/")){e.respondWith(caches.open("ptkt-img").then(c=>c.match(r).then(h=>h||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}))));return}
 e.respondWith(fetch(r).then(res=>{if(res.ok){const cl=res.clone();caches.open("ptkt-page").then(c=>c.put(r,cl))}return res}).catch(()=>caches.open("ptkt-page").then(c=>c.match(r,{ignoreSearch:true})).then(h=>h||caches.match("./"))));
});
