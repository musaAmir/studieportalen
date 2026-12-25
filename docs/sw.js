/* Offlinestöd. Nätet används alltid först, så en ny version syns direkt. Kopian används bara när nätet saknas
   eller är för långsamt. Inloggning och molnsparning går till andra adresser och passerar inte här. */
'use strict';
const PREFIX='studieportalen-offline-',CACHE=PREFIX+'v1',PATIENCE=4000;
const FONTS=['AMS-Regular','Caligraphic-Bold','Caligraphic-Regular','Fraktur-Bold','Fraktur-Regular','Main-Bold','Main-BoldItalic','Main-Italic','Main-Regular','Math-BoldItalic','Math-Italic','SansSerif-Bold','SansSerif-Italic','SansSerif-Regular','Script-Regular','Size1-Regular','Size2-Regular','Size3-Regular','Size4-Regular','Typewriter-Regular'];
const FILES=['./','favicon.svg','theme.js','themes.css','portal.css','portal.js','portal-bridge.js','portal-bridge.css','sync.css','sync-core.js','sync.js','sync-config.json','offline.js','drill-core.js','courses.json','search-index.json',
  ...['','course.css','course.js','drills.js'].map(f=>'kurser/is1500/'+f),
  ...['','style.css','app.js','drills.js','drills-view.js','methods.json','exam-audit.json','current-sources.json','tentaparm.html','vendor/katex/katex.min.css','vendor/katex/katex.min.js','vendor/katex/contrib/auto-render.min.js',...FONTS.map(f=>`vendor/katex/fonts/KaTeX_${f}.woff2`)].map(f=>'kurser/sk1115/'+f)];
/* Samma fil har samma nyckel oavsett ?v=, #vy och index.html. */
const key=address=>{const url=new URL(address);return url.origin+url.pathname.replace(/index\.html$/,'');};

self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await Promise.all(FILES.map(async file=>{const url=new URL(file,self.registration.scope).href,response=await fetch(url,{cache:'reload'});if(!response.ok)throw Error(url);await cache.put(key(url),response);}));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  /* Adressen delas med andra projekt, så ta bara bort portalens egna gamla kopior. */
  for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const {request}=event;
  if(request.method!=='GET'||request.headers.has('range')||!request.url.startsWith(self.registration.scope)||request.url.endsWith('.zip'))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE),saved=await cache.match(key(request.url),{ignoreVary:true});
    const network=fetch(request).then(response=>{
      if(response.status===200&&!response.redirected)event.waitUntil(cache.put(key(request.url),response.clone()).catch(()=>{}));
      return response;
    });
    if(!saved)return network;
    event.waitUntil(network.catch(()=>{}));
    const slow=new Promise(resolve=>setTimeout(resolve,PATIENCE,saved));
    return Promise.race([network,slow]).then(response=>response.status>=500?saved:response,()=>saved);
  })());
});
