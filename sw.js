const cache='mindup-4'
self.onactivate=e=>e.waitUntil(Promise.all([caches.delete('mindup-1'),caches.delete('mindup-2'),caches.delete('mindup-3'),self.clients.claim()]))
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(['./','index.html','app.js','style.css','manifest.webmanifest','180.png','192.png','512.png'])).then(()=>self.skipWaiting()))
self.onfetch=e=>{if(e.request.method==='GET')e.respondWith(caches.open(cache).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))}
