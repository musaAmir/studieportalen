'use strict';
/* The exercise generator in the real IS1500 page. STUDY_TEST_RUNTIME is a folder with jsdom installed. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('node:module').createRequire(process.env.STUDY_TEST_RUNTIME+'/package.json')('jsdom');
const D=require('../docs/kurser/is1500/drills.js'),dir=path.join(__dirname,'../docs/kurser/is1500'),KEY='is1500-study-v1';

function open(state){
  const dom=new JSDOM(fs.readFileSync(path.join(dir,'index.html'),'utf8'),{url:'https://example.test/kurser/is1500/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
  w.HTMLElement.prototype.scrollIntoView=()=>{};w.matchMedia=()=>({matches:false,addEventListener(){}});
  if(state)w.localStorage.setItem(KEY,typeof state==='string'?state:JSON.stringify(state));
  for(const s of w.document.querySelectorAll('script[src]')){const src=s.getAttribute('src');if(!src.includes('portal-bridge'))w.eval(fs.readFileSync(path.join(dir,src.split('?')[0]),'utf8'));}
  const $=s=>w.document.querySelector(s);
  return {w,$,saved:()=>JSON.parse(w.localStorage.getItem(KEY)),
    question:()=>D.create($('#drill').dataset.type,Number($('#drill').dataset.seed)),
    choose(id){$('#drill-type').value=id;$('#drill-type').dispatchEvent(new w.Event('change'));},
    fill(q,wrong){q.fields.forEach((f,i)=>{const el=$(`[name="${f.id}"]`);el.value=wrong===i?(f.kind==='choice'?f.options.find(o=>o.value!==f.answer).value:D.format({...f,answer:f.answer+1})):D.format(f);});},
    grade(){$('#drill').dispatchEvent(new w.Event('submit',{cancelable:true,bubbles:true}));}};
}

test('every type can be chosen, answered and marked right on the page',()=>{
  const p=open();
  for(const {id} of D.types){
    p.choose(id);const q=p.question();assert.equal(q.type,id);
    for(const f of q.fields)assert.ok(p.$(`label[for="${p.$(`[name="${f.id}"]`).id}"]`),`${id} ${f.id} saknar etikett`);
    p.fill(q);p.grade();
    assert.match(p.$('#drill-result').textContent,/^Allt rätt/);
    assert.deepEqual(p.saved().drills[id],{forsok:1,ratt:1});
  }
});

test('a wrong answer is pointed out without revealing it, and a later fix does not count as first try',()=>{
  const p=open();p.choose('cachefalt');const q=p.question();
  p.fill(q,3);p.grade();
  assert.match(p.$('#drill-result').textContent,/4 av 5 rätt/);
  assert.equal(p.$('[name="index"]').getAttribute('aria-invalid'),'true');
  assert.equal(p.$('[name="tag"]').getAttribute('aria-invalid'),'false');
  assert.equal(p.$('#drill-solution').open,false);
  p.fill(q);p.grade();
  assert.match(p.$('#drill-result').textContent,/^Allt rätt/);
  assert.deepEqual(p.saved().drills.cachefalt,{forsok:1,ratt:0});
});

test('empty fields ask for an answer and are not counted',()=>{
  const p=open();p.choose('amdahl');p.grade();
  assert.match(p.$('#drill-result').textContent,/Fyll i/);
  assert.equal(p.saved()?.drills,undefined);
});

test('opening the solution first counts as a try without a right answer',()=>{
  const p=open();p.choose('timer');const q=p.question();
  p.$('#drill-solution').open=true;p.$('#drill-solution').dispatchEvent(new p.w.Event('toggle'));
  assert.deepEqual(p.saved().drills.timer,{forsok:1,ratt:0});
  p.fill(q);p.grade();
  assert.deepEqual(p.saved().drills.timer,{forsok:1,ratt:0});
});

test('new exercise keeps the type, changes the numbers and clears the marking',()=>{
  const p=open();p.choose('virtuell');const seed=p.$('#drill').dataset.seed;p.fill(p.question());p.grade();
  p.$('#drill-new').click();
  assert.equal(p.$('#drill').dataset.type,'virtuell');assert.notEqual(p.$('#drill').dataset.seed,seed);
  assert.equal(p.$('#drill-result').textContent,'');assert.equal(p.$('[name="vpn"]').value,'');
});

test('module links open an exercise from that module',()=>{
  const p=open();
  for(const link of p.w.document.querySelectorAll('[data-drill-module]')){
    link.click();
    assert.equal(D.types.find(t=>t.id===p.$('#drill').dataset.type).module,link.dataset.drillModule);
  }
  assert.equal(p.w.document.querySelectorAll('[data-drill-module]').length,6);
});

test('existing passes, scores and goal survive, and broken saved data does not stop the page',()=>{
  const p=open({goal:'C',passes:{io:true},scores:{io:6}});p.choose('timer');p.fill(p.question());p.grade();
  assert.deepEqual(p.saved(),{goal:'C',passes:{io:true},scores:{io:6},drills:{timer:{forsok:1,ratt:1}}});
  for(const bad of ['{',JSON.stringify({drills:'x'}),JSON.stringify({drills:{timer:null,io:7}}),JSON.stringify({drills:{timer:{forsok:'x',ratt:9}}}),'null']){
    const q=open(bad);q.choose('timer');q.fill(q.question());q.grade();
    assert.deepEqual(q.saved().drills.timer,{forsok:1,ratt:1});
  }
});

test('portal accepts exercise results in a backup and rejects impossible ones',()=>{
  const src=fs.readFileSync(path.join(__dirname,'../docs/portal.js'),'utf8');
  const pick=name=>{const i=src.indexOf('function '+name);return src.slice(i,src.indexOf('\n}',i)+2);};
  const valid=Function("const isRecord=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);"+pick('validDrills')+pick('validIs1500')+';return validIs1500')();
  assert.equal(valid({}),true);
  assert.equal(valid({drills:{timer:{forsok:3,ratt:2}}}),true);
  for(const drills of ['x',{timer:null},{timer:{forsok:1,ratt:2}},{timer:{forsok:-1,ratt:0}},{timer:{forsok:1.5,ratt:0}}])assert.equal(valid({drills}),false,JSON.stringify(drills));
});

test('a known mistake gets its own explanation, and it disappears when the answer is right',()=>{
  const p=open();p.choose('timer');const q=p.question(),top=q.fields[0];p.fill(q);p.$('[name="top"]').value=String(top.traps[0][0]);p.grade();
  const why=p.$('#drill-top-why');assert.equal(why.hidden,false);assert.match(why.textContent,/antalet tick/);
  assert.match(p.$('[name="top"]').getAttribute('aria-describedby'),/drill-top-why/);
  p.fill(q);p.grade();assert.equal(why.hidden,true);assert.equal(why.textContent,'');
});

test('the list of common mistakes covers every type and opens that exercise',()=>{
  const p=open(),links=[...p.w.document.querySelectorAll('[data-drill-type]')];
  assert.deepEqual(links.map(a=>a.dataset.drillType).sort(),D.types.map(t=>t.id).sort());
  for(const a of links){a.click();assert.equal(p.$('#drill').dataset.type,a.dataset.drillType);assert.ok(p.$('#drill-trap').textContent.length>20);}
});
