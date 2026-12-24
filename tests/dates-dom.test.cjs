'use strict';
/* Renders the real pages in jsdom at a fixed date. STUDY_TEST_RUNTIME is a folder with jsdom installed. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('node:module').createRequire(process.env.STUDY_TEST_RUNTIME+'/package.json')('jsdom');
const docs=path.join(__dirname,'../docs');

async function open(page,{now,hash='',storage={}}){
  const file=path.join(docs,page),dir=path.dirname(file);
  const dom=new JSDOM(fs.readFileSync(file,'utf8'),{url:'https://example.test/'+page+hash,runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window,RealDate=w.Date,at=RealDate.parse(now);
  w.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[at]));}static now(){return at;}};
  w.scrollTo=()=>{};w.matchMedia=()=>({matches:false,addEventListener(){}});w.structuredClone=structuredClone;w.HTMLElement.prototype.scrollIntoView=()=>{};
  w.setInterval=()=>0;
  w.fetch=async f=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'))});
  for(const [k,v] of Object.entries(storage))w.localStorage.setItem(k,JSON.stringify(v));
  const scripts=[...w.document.querySelectorAll('script[src]')].map(s=>s.getAttribute('src').split('?')[0]).filter(s=>!/portal-bridge|sync|vendor|^http/.test(s));
  w.eval(scripts.map(s=>fs.readFileSync(path.join(dir,s),'utf8')).join('\n;'));
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  await new Promise(r=>setTimeout(r,30));
  return w;
}
const text=(w,sel='main')=>w.document.querySelector(sel).textContent.replace(/\s+/g,' ');
const DEC24='2026-12-24T10:00:00+01:00';

test('portal lists the next exam first and marks a passed one',async()=>{
  const before=await open('index.html',{now:'2026-12-01T10:00:00+01:00'});
  assert.match(before.document.querySelector('.upcoming li').textContent,/SF1688/);
  const w=await open('index.html',{now:DEC24});
  const rows=[...w.document.querySelectorAll('.upcoming li')].map(li=>li.textContent);
  assert.match(rows[0],/SK1115/);assert.match(rows[1],/IS1500/);assert.match(rows[2],/SF1688.*har varit/);
  assert.doesNotMatch(rows[0]+rows[1],/har varit/);
  assert.match(text(w,'.course-card[data-tone=purple] .course-status'),/Tenta 15 december · har varit/);
  assert.match(text(await open('index.html',{now:DEC24,hash:'#oversikt'}),'.table'),/15 december 2026\s*har varit/);
});

test('portal treats the exam day itself as upcoming',async()=>{
  const w=await open('index.html',{now:'2027-01-07T07:00:00+01:00'});
  assert.match(w.document.querySelector('.upcoming li').textContent,/SK1115/);
  assert.doesNotMatch(w.document.querySelector('.upcoming li').textContent,/har varit/);
});

test('portal opens an own planning date in the future as upcoming again',async()=>{
  const w=await open('index.html',{now:DEC24,storage:{'sf1688-kompass-v1':{goal:'C',exam:'2027-01-03',tasks:{},attempts:[]}}});
  assert.match(w.document.querySelector('.upcoming li').textContent,/SF1688.*Eget planeringsdatum/);
});

test('SF1688 stops offering the exam once it has passed',async()=>{
  for(const [now,passed] of [['2026-12-01T10:00:00+01:00',false],[DEC24,true]]){
    const start=text(await open('kurser/sf1688/index.html',{now})),plan=await open('kurser/sf1688/index.html',{now,hash:'#plan'});
    assert.equal(/15 december 2026 har varit/.test(start),passed);
    assert.equal(/15 december 2026 kl\. 08–13/.test(start),!passed);
    assert.equal(plan.document.querySelector('#use-date')===null,passed);
    assert.equal(/12–26 november/.test(text(plan)),!passed);
    assert.equal(/30 mars–2 april 2027/.test(text(plan)),passed);
  }
});

test('SK1115 plan says which phase is passed and which is current',async()=>{
  const phases=async now=>[...(await open('kurser/sk1115/index.html',{now,hash:'#plan'})).document.querySelectorAll('.phase-title + p')].map(p=>/passerad/.test(p.textContent)?'passerad':/pågår nu/.test(p.textContent)?'nu':'sedan');
  assert.deepEqual(await phases('2026-12-01T10:00:00+01:00'),['nu','sedan','sedan']);
  assert.deepEqual(await phases(DEC24),['passerad','nu','sedan']);
  assert.deepEqual(await phases('2027-01-02T10:00:00+01:00'),['passerad','passerad','nu']);
});

test('SK1115 timer shows the chosen length before it starts',async()=>{
  const w=await open('kurser/sk1115/index.html',{now:DEC24,hash:'#exam'}),d=w.document,sel=d.querySelector('#timerMinutes');
  assert.equal(d.querySelector('#timerDisplay').textContent,'05:00:00');
  sel.value='90';sel.dispatchEvent(new w.Event('change'));
  assert.equal(d.querySelector('#timerDisplay').textContent,'01:30:00');
  d.querySelector('#startTimer').click();
  sel.value='45';sel.dispatchEvent(new w.Event('change'));
  assert.equal(d.querySelector('#timerDisplay').textContent,'01:30:00');
});
