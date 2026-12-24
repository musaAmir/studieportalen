'use strict';
/* The theme picker in the real pages. STUDY_TEST_RUNTIME is a folder with jsdom installed. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('node:module').createRequire(process.env.STUDY_TEST_RUNTIME+'/package.json')('jsdom');
const docs=path.join(__dirname,'../docs');
const PAGES=['index.html','kurser/sf1688/index.html','kurser/sf1688/verkstad/index.html','kurser/sk1115/index.html','kurser/sk1115/tentaparm.html','kurser/is1500/index.html'];

async function open(page,{dark=false,storage={}}={}){
  const file=path.join(docs,page),dir=path.dirname(file),media={matches:dark,listeners:[],addEventListener(_,f){this.listeners.push(f);}};
  const dom=new JSDOM(fs.readFileSync(file,'utf8'),{url:'https://example.test/'+page,runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
  w.matchMedia=()=>media;w.scrollTo=()=>{};w.structuredClone=structuredClone;w.setInterval=()=>0;w.HTMLElement.prototype.scrollIntoView=()=>{};w.confirm=()=>true;
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;};
  w.fetch=async f=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'))});
  for(const [k,v] of Object.entries(storage))w.localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));
  const code=s=>fs.readFileSync(path.join(dir,s),'utf8'),srcs=[...w.document.querySelectorAll('script[src]')].map(s=>s.getAttribute('src').split('?')[0]);
  w.eval(code(srcs.find(s=>/(^|\/)theme\.js$/.test(s))));
  const early=w.document.documentElement.dataset.skin;
  const bridge=srcs.find(s=>/portal-bridge/.test(s)),rest=srcs.filter(s=>!/portal-bridge|sync|vendor|^http|(^|\/)theme\.js$/.test(s));
  w.eval(rest.map(code).join('\n;'));
  if(bridge){const tag=w.document.querySelector('script[src*="portal-bridge"]');Object.defineProperty(w.document,'currentScript',{value:tag,configurable:true});w.eval(code(bridge));}
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));await new Promise(r=>setTimeout(r,30));
  return {w,media,early,skin:()=>w.document.documentElement.dataset.skin,$:s=>w.document.querySelector(s),
    pick(id){const el=w.document.querySelector(`#theme-dialog input[value="${id}"]`);el.checked=true;el.dispatchEvent(new w.Event('change',{bubbles:true}));}};
}

for(const page of PAGES)test(page+' offers every theme, applies the choice and keeps it',async()=>{
  const p=await open(page),buttons=p.w.document.querySelectorAll('.theme-button');
  assert.equal(buttons.length,1);assert.match(buttons[0].getAttribute('aria-label')||buttons[0].textContent,/tema/i);
  buttons[0].click();assert.equal(p.$('#theme-dialog').open,true);
  const ids=[...p.w.document.querySelectorAll('#theme-dialog input')].map(i=>i.value);
  assert.deepEqual(ids.slice().sort(),['system',...p.w.StudyTheme.SKINS.map(s=>s.id)].sort());
  p.pick('plommon');assert.equal(p.skin(),'plommon');assert.equal(p.w.localStorage.getItem('study-theme'),'"plommon"');
  const again=await open(page,{storage:{'study-theme':'"plommon"'}});assert.equal(again.early,'plommon');
  assert.equal(again.$('#theme-dialog input:checked').value,'plommon');
});

test('with no choice the site follows the device, also when it changes',async()=>{
  const p=await open('index.html',{dark:false});assert.equal(p.skin(),'original');
  p.media.matches=true;p.media.listeners.forEach(f=>f());assert.equal(p.skin(),'midnatt');
  p.pick('sand');p.media.matches=false;p.media.listeners.forEach(f=>f());assert.equal(p.skin(),'sand');
});

test('the earlier SF1688 choice carries over',async()=>{
  assert.equal((await open('index.html',{storage:{'sf1688-theme':'dark'}})).skin(),'midnatt');
  assert.equal((await open('index.html',{dark:true,storage:{'sf1688-theme':'light'}})).skin(),'original');
  assert.equal((await open('kurser/sf1688/index.html',{storage:{'sf1688-kompass-v1':{theme:'dark',tasks:{}}}})).skin(),'midnatt');
});

test('a broken saved value falls back to the device',async()=>{
  for(const bad of ['{','"nope"','null','{"a":1}'])assert.equal((await open('index.html',{storage:{'study-theme':bad}})).skin(),'original',bad);
});

test('another tab follows along',async()=>{
  const p=await open('index.html');p.w.localStorage.setItem('study-theme','"skogsnatt"');
  p.w.dispatchEvent(new p.w.StorageEvent('storage',{key:'study-theme'}));assert.equal(p.skin(),'skogsnatt');
});

test('SF1688 has one theme choice, not two',async()=>{
  assert.equal((await open('kurser/sf1688/index.html')).$('#theme'),null);
  assert.equal((await open('kurser/sf1688/verkstad/index.html')).$('#theme-selector'),null);
});

test('the theme follows in a backup and is applied on import',async()=>{
  const p=await open('index.html');
  const file={text:async()=>JSON.stringify({format:'studieportalen-backup-v1',version:1,entries:{'study-theme':'glod'}}),size:90};
  const input=p.$('#importFile');Object.defineProperty(input,'files',{value:[file]});
  await input.onchange({target:input});assert.match(p.$('#importPreview').textContent,/Färgtema/);
  p.$('#confirmImport').click();assert.equal(p.skin(),'glod');assert.equal(p.w.localStorage.getItem('study-theme'),'"glod"');
});

test('opening the picker puts the keyboard on the current theme',async()=>{
  const p=await open('index.html',{storage:{'study-theme':'"sand"'}});p.$('.theme-button').click();
  assert.equal(p.w.document.activeElement.value,'sand');
});

test('the button icon is drawn, so it looks the same in every font',async()=>{
  const icon=(await open('index.html')).$('.theme-button>span');
  assert.equal(icon.textContent,'');assert.ok(icon.classList.contains('theme-icon'));
  assert.match(fs.readFileSync(path.join(docs,'themes.css'),'utf8'),/\.theme-icon\{[^}]*linear-gradient/);
});
