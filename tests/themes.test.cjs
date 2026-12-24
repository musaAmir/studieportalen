'use strict';
/* Colour themes: every theme is complete, readable and used by every page. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const docs=path.join(__dirname,'../docs'),read=f=>fs.readFileSync(path.join(docs,f),'utf8');
const css=read('themes.css'),{SKINS}=require('../docs/theme.js');
const PAGES=['index.html','kurser/sf1688/index.html','kurser/sf1688/verkstad/index.html','kurser/sk1115/index.html','kurser/sk1115/tentaparm.html','kurser/is1500/index.html'];
const STYLES=['portal.css','portal-bridge.css','sync.css','kurser/is1500/course.css','kurser/sk1115/style.css','kurser/sf1688/style.css','kurser/sf1688/verkstad/style.css'];
const DRAWN=['portal.js','kurser/sf1688/app.js','kurser/sk1115/app.js','kurser/sf1688/verkstad/app.js'];

const tokens=id=>Object.fromEntries([...css.match(new RegExp(`\\[data-skin=${id}\\]\\s*\\{([^}]*)\\}`))[1].matchAll(/--t-([\w-]+)\s*:\s*([^;}]+)/g)].map(m=>[m[1],m[2].trim()]));
const lum=hex=>{assert.match(hex,/^#[0-9a-f]{6}$/);const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
const ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05);};
const themed=SKINS.filter(s=>s.id!=='original');

test('there are several dark and light themes with unique names',()=>{
  assert.ok(themed.filter(s=>s.dark).length>=4);assert.ok(themed.filter(s=>!s.dark).length>=3);
  assert.equal(new Set(SKINS.map(s=>s.id)).size,SKINS.length);assert.equal(new Set(SKINS.map(s=>s.name)).size,SKINS.length);
});

test('text is readable in every theme (WCAG AA)',()=>{
  const TEXT=[['ink','bg surface sunk soft'],['muted','bg surface sunk soft'],['accent','bg surface sunk soft'],['onbtn','btn'],['bg','ink'],
    ['railink','rail railhi'],['railon','rail railhi'],['heroink','hero hero2'],['heromuted','hero hero2'],['heroaccent','hero hero2'],['onhero','heroaccent'],
    ['ok','okbg surface'],['warn','warnbg surface bg'],['bad','badbg surface'],
    ...['purple','green','amber'].flatMap(t=>[[t,`${t}-bg ${t}-soft surface`],['ontone',t]])];
  for(const s of themed){const t=tokens(s.id);
    for(const [fg,bgs] of TEXT)for(const bg of bgs.split(' '))assert.ok(ratio(t[fg],t[bg])>=4.5,`${s.name}: ${fg} on ${bg} is ${ratio(t[fg],t[bg]).toFixed(2)}`);
    for(const [fg,bg] of [['edge','surface'],['edge','bg'],['focus','bg'],['focus','surface'],['focus','rail']])assert.ok(ratio(t[fg],t[bg])>=3,`${s.name}: ${fg} on ${bg} is ${ratio(t[fg],t[bg]).toFixed(2)}`);
  }
});

test('dark themes are dark, light ones light, and the browser is told',()=>{
  for(const s of themed){const t=tokens(s.id);assert.equal(lum(t.bg)<.05,s.dark,s.name);assert.equal(t.bg,s.bar,s.name+' browser bar');
    assert.match(css.match(new RegExp(`\\[data-skin=${s.id}\\]\\s*\\{([^}]*)\\}`))[1],new RegExp('color-scheme:'+(s.dark?'dark':'light')));}
});

const withoutPrint=text=>{let out='',i=0;for(;;){const at=text.indexOf('@media print',i);if(at<0)return out+text.slice(i);out+=text.slice(i,at);let depth=0,j=text.indexOf('{',at);do{if(text[j]==='{')depth++;if(text[j]==='}')depth--;j++;}while(depth);i=j;}};
const stripTokens=text=>{for(let old;old!==text;){old=text;text=text.replace(/var\(--t-[\w-]+(?:,[^()]*(?:\([^()]*\)[^()]*)*)?\)/g,'T');}return text;};
const COLOUR=/#[0-9a-f]{3,8}\b(?=[\s;,}"'!)]|$)|\b(?:rgba?|hsla?)\(|(?<!-)\b(?:white|black)\b(?!-)/gi;

test('no stylesheet has a colour that themes cannot change',()=>{
  for(const f of STYLES)assert.deepEqual(stripTokens(withoutPrint(read(f))).match(COLOUR)||[],[],f);
  const inline=read('kurser/sk1115/tentaparm.html').match(/<style>(.*?)<\/style>/s)[1];
  assert.deepEqual(stripTokens(withoutPrint(inline)).match(COLOUR)||[],[],'tentaparm.html');
});

test('drawings follow the theme too',()=>{
  for(const f of DRAWN){const hits=[...stripTokens(read(f)).matchAll(/(?:fill|stroke|stop-color)[=:]"?(#[0-9a-f]{3,8}|white)/gi)].map(m=>m[1]);
    /* The red and blue nodes in one exam question are part of the question. */
    assert.deepEqual(hits.filter(h=>h!=='white'),[],f);}
});

test('every colour a page asks for exists in every theme',()=>{
  const used=new Set();for(const f of [...STYLES,...DRAWN,'themes.css','kurser/sk1115/tentaparm.html'])for(const m of read(f).matchAll(/var\(--t-([\w-]+)/g))used.add(m[1]);
  const shared=new Set([...css.matchAll(/--t-([\w-]+)\s*:/g)].map(m=>m[1]));
  assert.ok(used.size>20);
  for(const s of themed){const t=tokens(s.id),common=css.match(/:not\(\[data-skin=original\]\)\s*\{([^}]*)\}/)[1];
    for(const u of used)assert.ok(shared.has(u)&&(u in t||common.includes(`--t-${u}:`)),`${s.name} lacks ${u}`);}
});

test('themes never reach the printer',()=>{
  assert.match(css,/^\s*(?:\/\*.*?\*\/\s*)*@media screen\s*\{/s);
  const outside=css.slice(css.indexOf('\n}')+2);assert.doesNotMatch(outside,/--t-[\w-]+\s*:/);
});

test('every page sets the theme before its styles load',()=>{
  for(const p of PAGES){const html=read(p),script=html.search(/<script src="[./]*theme\.js(\?[^"]*)?"><\/script>/);
    assert.ok(script>0,p+' lacks theme.js');assert.ok(script<html.search(/<link rel="stylesheet"|<style>/),p+' loads styles first');
    assert.match(html,/<link rel="stylesheet" href="[./]*themes\.css/,p);
    const file=html.match(/src="([./]*theme\.js)/)[1];assert.ok(fs.existsSync(path.join(docs,path.dirname(p),file)),p);}
});
