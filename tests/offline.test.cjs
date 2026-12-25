'use strict';
/* The service worker, run in a small imitation of the browser's cache and network. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const docs=path.join(__dirname,'../docs'),SCOPE='https://example.test/studieportalen/',source=fs.readFileSync(path.join(docs,'sw.js'),'utf8');

function worker({oldCaches=[]}={}){
  const stores=new Map(oldCaches.map(n=>[n,new Map()])),on={},net={online:true,delay:0,status:200,calls:[]};
  const caches={open:async n=>{if(!stores.has(n))stores.set(n,new Map());const m=stores.get(n);return {put:async(k,r)=>void m.set(k,r),match:async k=>m.get(k)?.clone()};},keys:async()=>[...stores.keys()],delete:async n=>stores.delete(n)};
  const fetch=async r=>{const url=typeof r==='string'?r:r.url;net.calls.push(url);if(net.delay)await new Promise(f=>setTimeout(f,net.delay));if(!net.online)throw TypeError('offline');
    if(net.status!==200)return new Response('fel',{status:net.status});const f=docs+'/'+new URL(url).pathname.replace('/studieportalen/',''),file=f.endsWith('/')?f+'index.html':f;return fs.existsSync(file)?new Response(fs.readFileSync(file)):new Response('',{status:404});};
  vm.runInNewContext(source,{self:{registration:{scope:SCOPE},addEventListener:(t,f)=>on[t]=f,skipWaiting:async()=>{},clients:{claim:async()=>{}}},caches,fetch,URL,Promise,Error,setTimeout:(f,ms,...a)=>setTimeout(f,ms/40,...a)});
  const fire=async type=>{const waits=[];on[type]({waitUntil:p=>waits.push(p)});await Promise.all(waits);};
  const get=async(p,{method='GET',headers={},origin}={})=>{let answer;const waits=[];on.fetch({request:{url:origin?origin+p:SCOPE+p,method,headers:new Headers(headers)},respondWith:x=>answer=x,waitUntil:x=>waits.push(x)});if(!answer)return null;const r=await answer;await Promise.all(waits);return r;};
  return {stores,net,fire,get,keys:()=>[...stores.get('studieportalen-offline-v1').keys()].map(k=>k.replace(SCOPE,''))};
}

test('every saved file exists, and the pages find all their scripts, styles and data without a network',async()=>{
  const w=worker();await w.fire('install');const keys=new Set(w.keys());assert.ok(keys.size>40);
  for(const page of ['','kurser/is1500/','kurser/sk1115/','kurser/sk1115/tentaparm.html']){assert.ok(keys.has(page),page);
    const html=fs.readFileSync(path.join(docs,page.endsWith('.html')?page:page+'index.html'),'utf8');
    for(const [,url] of html.matchAll(/<(?:script[^>]*\ssrc|link[^>]*rel="(?:stylesheet|icon)"[^>]*href)="([^"]+)"/g)){const file=new URL(url,SCOPE+page);assert.ok(keys.has(file.pathname.replace('/studieportalen/','')),`${page||'start'}: ${url}`);}}
  const css=fs.readFileSync(path.join(docs,'kurser/sk1115/vendor/katex/katex.min.css'),'utf8');
  for(const [,font] of css.matchAll(/url\((fonts\/[^)]+\.woff2)\)/g))assert.ok(keys.has('kurser/sk1115/vendor/katex/'+font),font);
  for(const json of ['courses.json','search-index.json','sync-config.json','kurser/sk1115/methods.json','kurser/sk1115/exam-audit.json','kurser/sk1115/current-sources.json'])assert.ok(keys.has(json),json);
});

test('without a network the saved copy is used, whatever version tag or view the address has',async()=>{
  const w=worker();await w.fire('install');w.net.online=false;
  assert.match(await (await w.get('kurser/is1500/')).text(),/Datorteknik/);assert.match(await (await w.get('kurser/is1500/index.html')).text(),/Datorteknik/);
  assert.match(await (await w.get('kurser/sk1115/drills.js?v=nagot-nytt')).text(),/faltsumma/);await assert.rejects(w.get('kurser/sk1115/problemlista.pdf'));
});

test('with a network the newest version is always used and saved',async()=>{
  const w=worker();await w.fire('install');const store=w.stores.get('studieportalen-offline-v1');store.set(SCOPE+'theme.js',new Response('gammal'));
  assert.doesNotMatch(await (await w.get('theme.js?v=2')).text(),/^gammal$/);w.net.online=false;assert.doesNotMatch(await (await w.get('theme.js')).text(),/^gammal$/);
});

test('a slow or failing server falls back to the saved copy, and errors are never saved',async()=>{
  const w=worker();await w.fire('install');w.net.delay=400;const start=Date.now();assert.equal((await w.get('theme.js')).status,200);assert.ok(Date.now()-start<1500);
  w.net.delay=0;w.net.status=503;assert.equal((await w.get('theme.js')).status,200);w.net.status=404;assert.equal((await w.get('saknas.js')).status,404);
  assert.ok(!w.keys().includes('saknas.js'));w.net.online=false;assert.match(await (await w.get('theme.js')).text(),/SKINS/);
});

test('sign-in, cloud saving, uploads and partial downloads are left alone',async()=>{
  const w=worker();await w.fire('install');
  for(const origin of ['https://firestore.googleapis.com/','https://www.gstatic.com/','https://studieportalen-amir-2026.firebaseapp.com/__/auth/','https://example.test/annat-projekt/'])assert.equal(await w.get('x',{origin}),null,origin);
  assert.equal(await w.get('theme.js',{method:'POST'}),null);assert.equal(await w.get('kurser/sk1115/problemlista.pdf',{headers:{range:'bytes=0-9'}}),null);
});

test('a new version removes only the portal\'s own earlier copies',async()=>{
  const w=worker({oldCaches:['studieportalen-offline-v0','annat-projekt-v1']});await w.fire('install');await w.fire('activate');
  assert.deepEqual([...w.stores.keys()].sort(),['annat-projekt-v1','studieportalen-offline-v1']);
});
