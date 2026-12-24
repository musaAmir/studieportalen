/* Färgteman för hela webbplatsen. Laddas i <head> före stilmallarna så att sidan aldrig blinkar till i fel färg.
   Färgerna står i themes.css. "original" är sidornas egna färger utan tema. */
(()=>{'use strict';
const KEY='study-theme';
/* bar är webbläsarens färg runt sidan och ska vara samma som temats --t-bg. */
const SKINS=[
  {id:'midnatt',name:'Midnatt',hint:'mörkblått',dark:true,bar:'#0d1424'},
  {id:'grafit',name:'Grafit',hint:'svart och turkos',dark:true,bar:'#0f0f10'},
  {id:'skogsnatt',name:'Skogsnatt',hint:'mörkgrönt',dark:true,bar:'#0f1a15'},
  {id:'plommon',name:'Plommon',hint:'mörklila och rosa',dark:true,bar:'#190f1e'},
  {id:'glod',name:'Glöd',hint:'mörkbrunt och orange',dark:true,bar:'#1a120d'},
  {id:'himmel',name:'Himmel',hint:'vitt och blått',dark:false,bar:'#f5f7fb'},
  {id:'sand',name:'Sand',hint:'varmt beige och rost',dark:false,bar:'#faf3e9'},
  {id:'lavendel',name:'Lavendel',hint:'ljuslila',dark:false,bar:'#f7f4fd'},
  {id:'original',name:'Original',hint:'sidans första färger',dark:false}
];
if(typeof document==='undefined'){module.exports={KEY,SKINS};return;}
const root=document.documentElement,media=matchMedia('(prefers-color-scheme: dark)');
const valid=v=>v==='system'||SKINS.some(s=>s.id===v);
const parsed=key=>{try{const raw=localStorage.getItem(key);if(raw===null)return null;try{return JSON.parse(raw);}catch{return raw;}}catch{return null;}};
/* SF1688 hade ett eget val mellan ljust och mörkt. Det gäller tills ett tema väljs här. */
const EARLIER={dark:'midnatt',light:'original'};
function saved(){const v=parsed(KEY);return valid(v)?v:EARLIER[parsed('sf1688-theme')]||EARLIER[parsed('sf1688-kompass-v1')?.theme]||'system';}
let choice=saved(),pageBar;
const active=()=>choice==='system'?(media.matches?'midnatt':'original'):choice;
function paint(){
  const id=active(),bar=document.querySelector('meta[name="theme-color"]');root.dataset.skin=id;
  if(bar){pageBar??=bar.content;bar.content=SKINS.find(s=>s.id===id).bar||pageBar;}
  const input=document.querySelector(`#theme-dialog input[value="${choice}"]`);if(input)input.checked=true;
}
function apply(){choice=saved();paint();}
function choose(v){if(!valid(v))return;choice=v;try{localStorage.setItem(KEY,JSON.stringify(v));}catch{}paint();}
media.addEventListener('change',paint);
window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null)apply();});

const option=(id,name,hint,swatches)=>`<label class="theme-option"><input type="radio" name="study-theme" value="${id}"><span class="theme-swatches" aria-hidden="true">${swatches.map(s=>`<span class="theme-swatch" data-skin="${s}"><i></i><b></b></span>`).join('')}</span><span class="theme-name">${name}<small>${hint}</small></span></label>`;
const group=(title,list)=>`<fieldset><legend>${title}</legend>${list.map(s=>option(s.id,s.name,s.hint,[s.id])).join('')}</fieldset>`;
function build(){
  if(document.getElementById('theme-dialog'))return;
  const dialog=document.createElement('dialog');dialog.id='theme-dialog';dialog.setAttribute('aria-labelledby','theme-title');
  dialog.innerHTML=`<form method="dialog"><h2 id="theme-title">Välj tema</h2><p>Temat gäller alla kurser på den här enheten.</p><fieldset><legend>Automatiskt</legend>${option('system','Följ enheten','Midnatt när enheten är i mörkt läge, annars Original',['original','midnatt'])}</fieldset>${group('Mörka',SKINS.filter(s=>s.dark))}${group('Ljusa',SKINS.filter(s=>!s.dark))}<button class="theme-done">Klar</button></form>`;
  dialog.addEventListener('change',e=>choose(e.target.value));
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  document.body.appendChild(dialog);
  const button=document.createElement('button');button.type='button';button.className='theme-button';button.setAttribute('aria-label','Välj tema');button.setAttribute('aria-haspopup','dialog');
  button.innerHTML='<span class="theme-icon" aria-hidden="true"></span><span class="theme-button-text">Tema</span>';
  button.onclick=()=>{paint();dialog.showModal();dialog.querySelector('input:checked')?.focus();};
  const bar=document.getElementById('portal-bar'),header=document.querySelector('.site-header');
  if(bar)bar.querySelector('nav').after(button);else if(header)header.appendChild(button);else document.body.appendChild(button);
  paint();
}
window.StudyTheme={KEY,SKINS,valid,apply,choose,name:v=>v==='system'?'Följ enheten':SKINS.find(s=>s.id===v)?.name||''};
paint();document.addEventListener('DOMContentLoaded',build);
})();
