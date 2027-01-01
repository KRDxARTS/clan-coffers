// Opens the site without internet. Online, the newest files are always fetched first.
const CACHE='clan-v1';
const SITE=['./','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
const SDK=['app','auth','firestore'].map(n=>'https://www.gstatic.com/firebasejs/13.5.0/firebase-'+n+'.js');

self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE)
  .then(c=>Promise.allSettled([...SITE,...SDK].map(u=>c.add(u)))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys()
  .then(k=>Promise.all(k.filter(n=>n.startsWith('clan-')&&n!==CACHE).map(n=>caches.delete(n))))
  .then(()=>self.clients.claim())));

const keep=(req,res)=>{if(res.ok||res.type==='opaque'){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy))}return res};

self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=='GET')return;
  // these files never change at the same address, so the saved copy is used first
  if(url.href.startsWith('https://www.gstatic.com/firebasejs/')||url.hostname.startsWith('fonts.'))
    return e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(r=>keep(req,r))));
  if(url.origin!==location.origin)return;
  // the site itself: internet first, saved copy if there is none or it is very slow
  const saved=()=>caches.match(req,{ignoreSearch:true}).then(hit=>hit||(req.mode==='navigate'?caches.match('./'):undefined));
  const net=fetch(req,{cache:'no-cache'}).then(r=>keep(req,r));
  e.respondWith(Promise.race([net,new Promise((_,no)=>setTimeout(no,4000))]).catch(()=>saved().then(hit=>hit||net)));
});
