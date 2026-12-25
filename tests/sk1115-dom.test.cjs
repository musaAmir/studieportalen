'use strict';
/* "Formelval & fällor" in the real SK1115 page. STUDY_TEST_RUNTIME is a folder with jsdom installed. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('node:module').createRequire(process.env.STUDY_TEST_RUNTIME+'/package.json')('jsdom');
const D=require('../docs/kurser/sk1115/drills.js'),dir=path.join(__dirname,'../docs/kurser/sk1115'),KEY='sk1115-fields-waves-v1';

async function open(hash='#drills',state){
  const dom=new JSDOM(fs.readFileSync(path.join(dir,'index.html'),'utf8'),{url:'https://example.test/kurser/sk1115/'+hash,runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
  w.HTMLElement.prototype.scrollIntoView=()=>{};w.scrollTo=()=>{};w.matchMedia=()=>({matches:false,addEventListener(){}});w.setInterval=()=>0;
  w.fetch=async f=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'))});
  if(state)w.localStorage.setItem(KEY,JSON.stringify(state));
  const src=[...w.document.querySelectorAll('script[src]')].map(s=>s.getAttribute('src').split('?')[0]).filter(s=>!/vendor|portal-bridge|sync\.js/.test(s));
  w.eval(src.map(s=>fs.readFileSync(path.join(dir,s),'utf8')).join('\n;'));await new Promise(r=>setTimeout(r,30));
  const $=s=>w.document.querySelector(s);
  return {w,$,$$:s=>[...w.document.querySelectorAll(s)],saved:()=>JSON.parse(w.localStorage.getItem(KEY)),
    question:()=>D.create($('#drill').dataset.type,Number($('#drill').dataset.seed)),
    set(name,value){const radio=$(`#drill input[type=radio][name="${name}"][value="${value}"]`),el=radio||$(`#drill input[name="${name}"]`);if(radio)radio.checked=true;else el.value=value;el.dispatchEvent(new w.Event('input',{bubbles:true}));},
    fill(q){q.fields.forEach(f=>this.set(f.id,D.format(f)));},
    grade(){$('#drill').dispatchEvent(new w.Event('submit',{cancelable:true,bubbles:true}));},
    choose(v){$('#drill-type').value=v;$('#drill-type').dispatchEvent(new w.Event('change'));},
    sync(next,paint=true){const [key,adapter]=w.StudySyncQueue[0];assert.equal(key,KEY);adapter.apply(next,paint);}};
}

test('the page is in the menu, and every type can be answered and marked right',async()=>{
  const p=await open();assert.ok(p.$('#nav a[href="#drills"][aria-current=page]'));
  for(const {id} of D.types){p.choose(id);const q=p.question();assert.equal(q.type,id);
    for(const f of q.fields)assert.ok(f.kind==='choice'?p.$(`#drill-${f.id} legend`):p.$(`label[for="drill-${f.id}"]`),`${id} ${f.id} saknar etikett`);
    p.fill(q);p.grade();assert.match(p.$('#drill-result').textContent,/^(Allt rätt|$)/);assert.equal(p.$$('#drill .drill-mark.right').length,q.fields.length,id);
    assert.deepEqual(p.saved().drills[id],{forsok:1,ratt:1});}
  assert.match(p.$('#drill-total').textContent,/^22 av 22$/);
});

test('mixed practice hides the method until the answer is marked',async()=>{
  const p=await open(),q=p.question();
  assert.equal(p.$('#drill-title').textContent,'Vilken metod passar?');assert.doesNotMatch(p.$('#drill').textContent,/Slå upp:|Vanligt fel:/);
  p.fill(q);p.grade();assert.equal(p.$('#drill-title').textContent,q.title);
  assert.ok(p.$(`#drill a[href="#map/${q.method}"]`));const sheet=p.$('#drill a[href^="tentaparm.html#"]').getAttribute('href').split('#')[1];
  assert.match(fs.readFileSync(path.join(dir,'tentaparm.html'),'utf8'),new RegExp(`id="${sheet}"`));
});

test('a wrong formula and a known wrong number are explained without giving the answer away',async()=>{
  const p=await open('#drills/dielektrikum'),q=p.question();p.fill(q);
  const model=q.fields[0],wrong=model.options.find(o=>o.value!==model.answer),energy=q.fields.find(f=>f.id==='U');
  p.set('modell',wrong.value);p.set('U',String(energy.traps[0][0]));p.grade();
  assert.equal(p.$('#drill-modell-why').textContent,wrong.why.replace(/<[^>]+>/g,''));assert.equal(p.$('#drill-U-why').textContent,energy.traps[0][1]);
  assert.equal(p.$('#drill-U').getAttribute('aria-invalid'),'true');assert.equal(p.$('#drill-V').getAttribute('aria-invalid'),'false');
  assert.equal(p.$('#drill-solution').open,false);assert.equal(p.w.document.activeElement.id,'drill-modell');
  p.fill(q);p.grade();assert.deepEqual(p.saved().drills.dielektrikum,{forsok:1,ratt:0});
});

test('unanswered questions are not counted, and opening the solution counts as a miss',async()=>{
  const p=await open('#drills/malus');p.choose('polarisatorer');p.grade();assert.match(p.$('#drill-result').textContent,/Svara på allt/);assert.deepEqual(p.saved()?.drills??{},{});
  p.$('#drill-solution').open=true;p.$('#drill-solution').dispatchEvent(new p.w.Event('toggle'));assert.deepEqual(p.saved().drills.polarisatorer,{forsok:1,ratt:0});
  const seed=p.$('#drill').dataset.seed;p.$('#drill-new').click();assert.notEqual(p.$('#drill').dataset.seed,seed);assert.equal(p.$('#drill').dataset.type,'polarisatorer');assert.equal(p.$('#drill-solution').open,false);
});

test('links with a method or a type open the right drill, and unknown ones fall back to mixed',async()=>{
  assert.equal((await open('#drills/tunnfilm')).$('#drill').dataset.type,'tunnfilm');
  const p=await open('#drills/oscillations');for(let i=0;i<6;i++){assert.equal(p.question().method,'oscillations');p.$('#drill-new').click();}
  assert.equal((await open('#drills/finns-inte')).$('#drill-type').value,'blandat');
  const map=await open('#map');for(const {method} of D.types)assert.ok(map.$(`#method-${method} a[href="#drills/${method}"]`),method);
});

test('typed answers survive when synced progress repaints the page',async()=>{
  const p=await open('#drills/lcsvangning'),seed=p.$('#drill').dataset.seed;p.set('modell','energi');p.set('f','123');
  p.sync({goal:'A',examDate:'2027-01-07',tasks:{},sessions:{},checks:{},drills:{lcsvangning:{forsok:7,ratt:5}},notes:[],mocks:[]});
  assert.equal(p.$('#drill').dataset.seed,seed);assert.equal(p.$('#drill-f').value,'123');assert.equal(p.$('#drill input[value=energi]').checked,true);
  assert.match(p.$('#drill-list').textContent,/LC-krets: 5 av 7/);
});

test('earlier saved state without drills, and broken values, still work',async()=>{
  const old={schema:1,goal:'A',examDate:'2027-01-07',tasks:{x:{status:'review'}},sessions:{},checks:{rules:true},notes:[],mocks:[],timer:null};
  for(const extra of [{},{drills:null},{drills:{doppler:null}},{drills:{doppler:{forsok:'x',ratt:9}}}]){const p=await open('#drills/doppler',{...old,...extra});p.fill(p.question());p.grade();
    const s=p.saved();assert.deepEqual(s.drills.doppler,{forsok:1,ratt:1});assert.equal(s.goal,'A');assert.deepEqual(s.tasks,old.tasks);assert.equal(s.checks.rules,true);}
});

test('importing a backup keeps the longest practice history and drops impossible values',async()=>{
  const p=await open('#progress',{schema:1,goal:'C',examDate:'2027-01-07',tasks:{},sessions:{},checks:{},drills:{doppler:{forsok:9,ratt:4}},notes:[],mocks:[]});
  const file={size:9,text:async()=>JSON.stringify({schema:1,goal:'C',examDate:'2027-01-07',tasks:{},notes:[],mocks:[],drills:{doppler:{forsok:3,ratt:3},tunnfilm:{forsok:2,ratt:1},gitterordning:{forsok:1,ratt:5},okand:{forsok:1,ratt:1}}})};
  await p.$('#importFile').onchange({target:{files:[file],value:''}});assert.deepEqual(p.saved().drills,{doppler:{forsok:9,ratt:4},tunnfilm:{forsok:2,ratt:1}});
});

test('phone keyboard does not depend on the answer',async()=>{
  const p=await open('#drills/tvalinser'),modes=new Map();
  for(let i=0;i<40;i++){for(const el of p.$$('#drill input:not([type=radio])')){const m=el.getAttribute('inputmode');assert.equal(modes.get(el.name)??m,m);modes.set(el.name,m);}p.$('#drill-new').click();}
  assert.equal(modes.get('M'),'text');assert.equal(modes.get('b2'),'text');
  for(const {id} of D.types)for(let s=1;s<400;s++)for(const f of D.create(id,s*97).fields)if(f.kind!=='choice'&&f.answer<0)assert.match(f.label,/tecken/,`${id} ${f.id} kan bli negativt`);
});

test('the overview covers every type, and its links work twice in a row',async()=>{
  const p=await open('#drills/tunnfilm'),links=p.$$('[data-drill]');assert.deepEqual(links.map(a=>a.dataset.drill).sort(),D.types.map(t=>t.id).sort());
  const again=links.find(a=>a.dataset.drill==='tunnfilm');for(let i=0;i<2;i++){const seed=p.$('#drill').dataset.seed;again.click();assert.notEqual(p.$('#drill').dataset.seed,seed);p.fill(p.question());p.grade();assert.equal(p.saved().drills.tunnfilm.ratt,i+1);}
  links[0].click();assert.equal(p.$('#drill').dataset.type,links[0].dataset.drill);assert.equal(p.$('#drill-type').value,links[0].dataset.drill);
});
