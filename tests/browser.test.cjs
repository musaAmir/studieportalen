'use strict';
/* Real Chromium, phone size, served under a project path like GitHub Pages. STUDY_PLAYWRIGHT is a playwright-core folder.
   All other hosts are blocked, so the test never reaches Google or the live database. STUDY_SHOTS saves screenshots. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.STUDY_PLAYWRIGHT),docs=path.join(__dirname,'../docs'),shots=process.env.STUDY_SHOTS;
const IS=require('../docs/kurser/is1500/drills.js'),SK=require('../docs/kurser/sk1115/drills.js');
const TYPES={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',woff2:'font/woff2',pdf:'application/pdf'};
function serve(){return new Promise(done=>{const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(!p.startsWith('/studieportalen/'))return r.writeHead(404).end();p=path.join(docs,p.slice(16));if(p.endsWith(path.sep)||p===docs)p=path.join(p,'index.html');
  fs.readFile(p,(e,b)=>e?r.writeHead(404).end():r.writeHead(200,{'content-type':TYPES[p.split('.').pop()]||'application/octet-stream'}).end(b));}).listen(0,'127.0.0.1',()=>done(s));});}
let browser,server,base;
test.before(async()=>{server=await serve();base=`http://127.0.0.1:${server.address().port}/studieportalen/`;browser=await chromium.launch();});
test.after(async()=>{await browser?.close();server?.closeAllConnections();server?.close();});
async function phone(options={}){const context=await browser.newContext({viewport:{width:360,height:740},hasTouch:true,isMobile:true,...options}),errors=[];
  await context.route(u=>!u.href.startsWith(base),r=>r.abort());const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED|ERR_CONNECTION_REFUSED|ERR_INTERNET|Failed to load resource/.test(m.text()))errors.push(m.text());});return {context,page,errors};}
const wide=page=>page.evaluate(()=>{const w=document.documentElement.clientWidth;return document.documentElement.scrollWidth<=w?[]:[...document.querySelectorAll('main *')].filter(e=>e.getBoundingClientRect().right>w+1).slice(0,4).map(e=>e.tagName+'.'+e.className+' '+e.textContent.slice(0,50));});
const shot=(page,name)=>shots&&page.screenshot({path:path.join(shots,name+'.png'),fullPage:false});
async function answer(page,D,wrong){const {type,seed}=await page.$eval('#drill',f=>({...f.dataset})),q=D.create(type,Number(seed));
  for(const f of q.fields){const bad=wrong===f.id,value=bad?(f.kind==='choice'?f.options.find(o=>o.value!==f.answer).value:String(f.traps[0][0])):D.format(f);
    if(await page.$(`#drill select[name="${f.id}"]`))await page.selectOption(`#drill [name="${f.id}"]`,value);else if(f.kind==='choice')await page.check(`#drill [name="${f.id}"][value="${value}"]`);else await page.fill(`#drill [name="${f.id}"]`,value);}
  await page.click('#drill [type=submit]');return q;}

test('IS1500: every type fits a 360 px phone and can be solved there',async()=>{
  const {context,page,errors}=await phone();await page.goto(base+'kurser/is1500/#ova');
  for(const {id} of IS.types){await page.selectOption('#drill-type',id);await page.$eval('#drill-solution',d=>d.open=true);assert.deepEqual(await wide(page),[],id);
    await answer(page,IS);assert.match(await page.textContent('#drill-result'),/^Allt rätt/,id);}
  await page.selectOption('#drill-type','hoppformat');await answer(page,IS,'offset');assert.match(await page.textContent('#drill-offset-why'),/nästa instruktion/);
  await page.$eval('#drill',e=>e.scrollIntoView());await shot(page,'is1500-drill');await page.click('.trap-group summary');await page.$eval('#fallor',e=>e.scrollIntoView());await shot(page,'is1500-fallor');
  const small=await page.$$eval('#drill button,#drill input,#drill select,#drill-type',es=>es.filter(e=>e.getBoundingClientRect().height<43.5).map(e=>e.id));assert.deepEqual(small,[]);
  assert.deepEqual(errors,[]);await context.close();
});

test('SK1115: every type fits a 360 px phone, formulas are typeset, and it can be solved there',async()=>{
  const {context,page,errors}=await phone();await page.goto(base+'kurser/sk1115/#drills');await page.waitForSelector('#drill');await shot(page,'sk1115-drill');
  for(const {id} of SK.types){await page.selectOption('#drill-type',id);await page.$eval('#drill-solution',d=>d.open=true);assert.deepEqual(await wide(page),[],id);
    assert.equal(await page.$$eval('#drill .katex-error',e=>e.length),0,id);assert.doesNotMatch(await page.$eval('#drill',e=>e.innerText),/\$/,id);
    await answer(page,SK);await page.waitForFunction(()=>/^Allt rätt/.test(document.querySelector('#drill-result').textContent));}
  await page.selectOption('#drill-type','dielektrikum');await answer(page,SK,'modell');await page.$eval('#drill',e=>e.scrollIntoView());await shot(page,'sk1115-fel');
  await page.$$eval('.drill-signal',ds=>ds.forEach(d=>d.open=true));assert.deepEqual(await wide(page),[]);await page.$eval('.drill-signal',e=>e.scrollIntoView());await shot(page,'sk1115-signal');
  const small=await page.$$eval('#drill button,#drill-type,#drill input:not([type=radio]),.drill-option',es=>es.filter(e=>e.getBoundingClientRect().height<43.5).map(e=>e.id||e.textContent));assert.deepEqual(small,[]);
  assert.deepEqual(errors,[]);await context.close();
});

test('menu, start page, search and method sheets lead to the drills',async()=>{
  const {context,page,errors}=await phone();await page.goto(base);await page.click('.bookmarks a[href="kurser/sk1115/#drills"]');await page.waitForSelector('#drill');
  await page.click('#menu');await page.click('#nav a[href="#map"]');await page.click('#method-gauss a[href="#drills/gauss"]');await page.waitForSelector('#drill[data-type=laddadklot]');
  await page.click('#drill-solution summary');await page.click('#drill a[href="#map/gauss"]');await page.waitForSelector('#method-gauss');
  await page.goto(base+'#sok?q=tunnaste');await page.click('.search-results a');await page.waitForSelector('#drill[data-type=tunnfilm]');
  await page.goto(base+'kurser/is1500/');await page.click('a.button[href="#fallor"]');await page.click('.trap-group:nth-child(5) summary');await page.click('[data-drill-type=amat]');await page.waitForSelector('#drill[data-type=amat]');
  assert.deepEqual(errors,[]);await context.close();
});

test('dark theme and desktop width hold together',async()=>{
  const {context,page,errors}=await phone({viewport:{width:1280,height:850},isMobile:false,hasTouch:false,colorScheme:'dark'});
  await page.goto(base+'kurser/sk1115/#drills/spaltval');await page.waitForSelector('#drill');assert.deepEqual(await wide(page),[]);await answer(page,SK,'y');await shot(page,'sk1115-mork');
  await page.goto(base+'kurser/is1500/#ova');await page.selectOption('#drill-type','avkodning');await answer(page,IS,'rs1');await page.$eval('#ova',e=>e.scrollIntoView());await shot(page,'is1500-mork');
  assert.deepEqual(errors,[]);await context.close();
});

/* Sist, eftersom servern stängs. */
test('after one visit both courses work with the server gone, and progress is kept',async()=>{
  const {context,page,errors}=await phone();await page.goto(base+'kurser/is1500/#ova');await page.waitForSelector('[data-offline]:not([hidden])',{state:'attached'});
  await page.selectOption('#drill-type','timer');await answer(page,IS);
  server.closeAllConnections();await new Promise(r=>server.close(r));
  await page.reload();assert.match(await page.textContent('#drill-total'),/1 av 1/);await page.selectOption('#drill-type','cacheloop');await answer(page,IS);assert.match(await page.textContent('#drill-result'),/^Allt rätt/);
  await page.goto(base+'kurser/sk1115/#drills/doppler');await page.waitForSelector('#drill');assert.ok(await page.$('#drill .katex'));assert.ok(await page.evaluate(async()=>{await document.fonts.ready;return document.fonts.check('16px KaTeX_Math');}));
  await answer(page,SK);await page.reload();await page.waitForSelector('#drill');assert.match(await page.textContent('#drill-total'),/1 av 1/);await shot(page,'sk1115-offline');
  await page.goto(base+'kurser/sk1115/tentaparm.html#sound');assert.match(await page.title(),/Tentapärm/);
  await page.goto(base);await page.waitForSelector('.course-card');assert.equal(await page.$$eval('.course-card',c=>c.length),3);
  assert.deepEqual(errors,[]);await context.close();
});
