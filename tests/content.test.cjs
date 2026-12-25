'use strict';
/* Regression checks for printed arithmetic and text in the course data. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const docs=path.join(__dirname,'../docs'),read=f=>fs.readFileSync(path.join(docs,f),'utf8');
const exams=()=>{const box={};box.window=box;vm.runInNewContext(read('kurser/sf1688/verkstad/exams.js'),box);return box.EXAMS;};

test('December 2024 RSA solution: every printed Euclid equality holds',()=>{
  const q=exams().find(q=>q.id==='dec24-8');let n=0;
  for(const step of q.steps)for(const [,tex] of step.body.matchAll(/\$([^$]+)\$/g)){
    const js=tex.replaceAll('\\cdot','*');if(!/^[\d+\-*= ]+$/.test(js))continue;
    const values=js.split('=').map(x=>vm.runInNewContext(x));n+=values.length-1;
    for(const v of values)assert.equal(v,values[0],tex);
  }
  assert.ok(n>=14,`bara ${n} likheter hittades`);
});

test('exam solutions have a space between words and numbers',()=>{
  const plain=JSON.stringify(exams().map(q=>[q.title,q.question,q.hint,q.answer,q.steps])).replace(/\$\$?[^$]*\$\$?/g,' ');
  assert.deepEqual(plain.match(/(?:[Kk]vot|rest|ordning|grad|[Rr]ang|längd|kolonn|positionerna|bit|korrigerat|dimension)\d[^ ]*/g)??[],[]);
});

test('search entries point to files, and IS1500 anchors exist',()=>{
  const index=JSON.parse(read('search-index.json')),html=read('kurser/is1500/index.html');
  for(const {url,course} of index){
    const [file,hash]=url.split('#'),p=path.join(docs,file.split('?')[0]);
    assert.ok(fs.existsSync(p.endsWith('/')?p+'index.html':p),url);
    if(course==='is1500'&&hash)assert.ok(html.includes(`id="${hash}"`),url);
  }
  assert.ok(index.some(e=>e.url==='kurser/is1500/#ova'));
});

test('the course card states the real number of exercise types',()=>{
  const {types}=require('../docs/kurser/is1500/drills.js');
  const card=JSON.parse(read('courses.json')).courses.find(c=>c.id==='is1500');
  assert.ok(card.tags.includes(`${types.length} sorters nya tal`),card.tags.join(', '));
  const physics=JSON.parse(read('courses.json')).courses.find(c=>c.id==='sk1115'),drills=require('../docs/kurser/sk1115/drills.js').types;
  assert.ok(physics.tags.includes(`${drills.length} sorters nya tal`),physics.tags.join(', '));
});

test('every SK1115 drill can be found in the search, and the links name real drills',()=>{
  const ids=require('../docs/kurser/sk1115/drills.js').types.map(t=>t.id),prefix='kurser/sk1115/#drills/';
  const found=JSON.parse(read('search-index.json')).filter(e=>e.url.startsWith(prefix)).map(e=>e.url.slice(prefix.length));
  assert.deepEqual(found.sort(),ids.sort());
});

test('every page that syncs loads the same version of the sync schema',()=>{
  const versions=['index.html','kurser/sf1688/index.html','kurser/sf1688/verkstad/index.html','kurser/sk1115/index.html'].map(f=>read(f).match(/sync-core\.js([^"]*)"/)[1]);
  assert.equal(new Set(versions).size,1,versions.join(' '));
});
