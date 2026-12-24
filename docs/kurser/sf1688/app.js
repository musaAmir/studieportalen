'use strict';
const main=document.getElementById('main');
const sections=[['start','Översikt','home'],['prioritering','Tentaprioritering','priority'],['plan','Studieplan','calendar'],['kurs','Kurskarta','book'],['p2','P2-labb','lab'],['tenta','Tentapass','check'],['material','Material','folder']];
const svgPaths={priority:'M5 20V11 M12 20V4 M19 20v-6 M3 20h18',home:'M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',calendar:'M3 6h18v15H3z M7 3v6 M17 3v6 M3 11h18 M7 15h3 M14 15h3',book:'M3 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-3H3z M21 4h-6a3 3 0 0 0-3 3v14a4 4 0 0 1 4-3h5z',lab:'M9 3h6 M10 3v7L4 19a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-9V3 M7 15h10',check:'M5 4h14v17H5z M8 12l3 3 5-6 M9 4V2h6v2',folder:'M3 6h7l2 2h9v12H3z',work:'M5 19 19 5 M10 5h9v9',theme:'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z'};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${svgPaths[k]}"/></svg>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url='https://canvas.kth.se/courses/65008/files/';
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Stockholm',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const dateNumber=s=>{const d=Date.parse(s+'T00:00:00Z');return Number.isFinite(d)?Math.floor(d/86400000):null};
const dateLabel=n=>new Intl.DateTimeFormat('sv-SE',{timeZone:'UTC',day:'numeric',month:'short'}).format(new Date(n*86400000)).replace('.','');
const defaults={exam:'',planStart:'',goal:'E',tasks:{},modules:{},notes:{},p2:{},attempts:[],theme:'system'};
let data;
try{data={...structuredClone(defaults),...JSON.parse(localStorage.getItem('sf1688-kompass-v1')||'{}')}}catch{data={...structuredClone(defaults)}}
function save(){try{localStorage.setItem('sf1688-kompass-v1',JSON.stringify(data))}catch{toast('Webbläsaren kunde inte spara ändringen.')}}
let toastTimer;
function toast(msg){const el=document.getElementById('toast');el.textContent=msg;el.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.style.display='none'},2300)}
const themeQuery=matchMedia('(prefers-color-scheme: dark)');
function theme(){document.documentElement.dataset.theme=data.theme==='system'?(themeQuery.matches?'dark':'light'):data.theme;const b=document.getElementById('theme');const labels={system:'Systemtema',light:'Ljust tema',dark:'Mörkt tema'};b.innerHTML=icon('theme');b.title=labels[data.theme]+' · klicka för att växla';b.setAttribute('aria-label',b.title)}
themeQuery.addEventListener('change',theme);
document.getElementById('theme').onclick=()=>{data.theme={system:'dark',dark:'light',light:'system'}[data.theme];save();theme();toast({system:'Systemtema',light:'Ljust tema',dark:'Mörkt tema'}[data.theme])};
const a=(href,label,cls='btn')=>`<a class="${cls}" href="${esc(href)}">${label}</a>`;
const external=(href,label,cls='')=>`<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const title=(tag,name,desc)=>`<header class="page-head"><span class="label">${tag}</span><h1>${name}</h1><p>${desc}</p></header>`;
const badge=(label,kind='')=>`<span class="badge ${kind}">${label}</span>`;
const opts=(items,value)=>items.map(([v,t])=>`<option value="${esc(v)}"${v===value?' selected':''}>${esc(t)}</option>`).join('');
const getModule=id=>MODULES.find(m=>m.id===id);
const getPaper=id=>PAPERS.find(p=>p[0]===id);
const paperLink=(p,solution=false)=>p[solution?5:4]?'verkstad/assets/'+p[solution?5:4]:url+p[solution?3:2]+'/download';
const workshop=(view,id='')=>'verkstad/index.html?view='+view+(id?'&module='+id:'');
const totalTasks=WEEKS.reduce((s,w)=>s+w.tasks.length,0);
function route(){const [name,sub]=location.hash.slice(1).split(/\/(.*)/s);return [sections.some(v=>v[0]===name)?name:'start',sub||'']}
function nav(page){document.getElementById('nav').innerHTML='';for(const [start,end,label] of [[0,4,'STUDERA'],[4,7,'TRÄNA & REPETERA']]){document.getElementById('nav').insertAdjacentHTML('beforeend',`<div class="nav-label">${label}</div>`+sections.slice(start,end).map(([id,label,ic])=>`<a href="#${id}" class="nav-link ${page===id?'active':''}" ${page===id?'aria-current="page"':''}>${icon(ic)}${label}</a>`).join(''))}document.getElementById('nav').insertAdjacentHTML('beforeend',`<a href="${workshop('home')}" class="nav-link">${icon('work')}Tentaverkstaden<span class="external" aria-hidden="true">↗</span></a>`)}
const graph=`<svg class="hero-graph" viewBox="0 0 390 290" aria-hidden="true">
 <defs><pattern id="hero-dots" width="15" height="15" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1" fill="#dad1ff" opacity=".21"/></pattern><radialGradient id="hero-node"><stop stop-color="#e3dbff"/><stop offset="1" stop-color="#ba9cff"/></radialGradient></defs>
 <rect width="390" height="290" rx="24" fill="url(#hero-dots)"/><g fill="none" stroke="#ccbcff" opacity=".29"><circle cx="204" cy="145" r="95"/><circle cx="204" cy="145" r="121"/><path d="M12 145h366M204 12v266" stroke-dasharray="3 7"/></g>
 <g stroke="#dacbff" stroke-width="1.9" fill="none"><path d="M69 158L129 68 233 47 306 102 325 204 221 245 119 218Z"/><path d="M69 158L192 145 129 68M192 145L233 47M192 145L306 102M192 145L325 204M192 145L221 245M192 145L119 218" opacity=".68"/><path d="M129 68L325 204M233 47L221 245M306 102L119 218" opacity=".25" stroke-dasharray="6 7"/></g>
 <g fill="url(#hero-node)" stroke="#594289" stroke-width="2"><circle cx="69" cy="158" r="8"/><circle cx="129" cy="68" r="9"/><circle cx="233" cy="47" r="7"/><circle cx="306" cy="102" r="10"/><circle cx="325" cy="204" r="7"/><circle cx="221" cy="245" r="9"/><circle cx="119" cy="218" r="8"/><circle cx="192" cy="145" r="12"/></g>
 <text x="18" y="30" fill="#d7cbfb" font-family="monospace" font-size="10" letter-spacing="2">SF1688 / GRAFTEORI</text><text x="273" y="263" fill="#d7cbfb" font-family="monospace" font-size="11">Σ deg = 2m</text>
 </svg>`;
function plannedTask(block, index) {
  const key = block + '-' + index;
  if (data.goal === 'E' && FOUNDATION_TASKS[key]) return FOUNDATION_TASKS[key];
  return WEEKS[block].tasks[index];
}

function taskHref(href) {
  return href.startsWith('verkstad/') ? href : '#' + href;
}

function nextTask() {
  for (let block = 0; block < WEEKS.length; block++) {
    for (let index = 0; index < WEEKS[block].tasks.length; index++) {
      if (!data.tasks[block + '-' + index]) return plannedTask(block, index);
    }
  }
  return null;
}

function planTask(block, index) {
  const [time, description, href, checkpoint] = plannedTask(block, index);
  const id = block + '-' + index;
  return `<div class="task">
    <input type="checkbox" id="task-${id}" data-task="${id}" ${data.tasks[id] ? 'checked' : ''}>
    <label for="task-${id}">${esc(description)}<small>${esc(time)}</small>
      <span class="task-checkpoint"><strong>Klart när</strong> ${esc(checkpoint)}</span>
    </label>
    ${a(taskHref(href), 'Öppna övningen →', 'task-link')}
  </div>`;
}
function siteRoles() {
  return `<div class="two sect site-roles">
    <article class="card"><span class="label">Här planerar du</span><h3>Studiekompassen</h3><p>Välj betygsmål, se tentaprioriteringen, träna P2 och följ dina tentapoäng.</p>${a('#prioritering', 'Öppna tentaprioriteringen', 'btn primary')}</article>
    <article class="card"><span class="label">Här övar du T och P1</span><h3>Tentaverkstaden</h3><p>Öppna teorikort, lösta exempel och övningsprov. Tentaverkstaden ingår i portalen. Använd genvägarna för att öppna teorikort och träning.</p>${a(workshop('home'), 'Öppna Tentaverkstaden →')} ${external('verkstad/index.html', 'Tentaverkstaden ↗', 'small')}</article>
  </div>`;
}
function gradeCards(){return `<div class="two">
 <article class="card"><span class="label">Huvudmål</span><h3>C · Säkra trösklarna</h3><p><strong>T ≥ 9, P1 ≥ 9, P2 ≥ 7.</strong> Träningsmål: 10 + 10 + 9. Öva P2 i flera områden, och prioritera alltid den svagare av T och P1.</p></article>
 <article class="card"><span class="label">Ambition</span><h3>B · Bygg marginal</h3><p><strong>T ≥ 9, P1 ≥ 9, P2 ≥ 10 och totalt ≥ 31.</strong> Exempel: 10 + 10 + 11. Med 9 + 9 behöver du 13 på P2.</p></article></div>`}
const EXAM={date:'2026-12-15',label:'15 december 2026',time:'kl. 08–13'};
const examPassed=()=>today()>EXAM.date;
const nextResit=()=>`KTH:s nästa omtentaperiod är 30 mars–2 april 2027 med ${external(SRC.registration,'anmälan')} 25 februari–11 mars. Om SF1688 ges då är inte bekräftat här, så kontrollera ${external(SRC.schedule,'TimeEdit')}.`;
function start(){const task=nextTask(),done=totalTasks-WEEKS.reduce((s,w,i)=>s+w.tasks.filter((_,j)=>!data.tasks[i+'-'+j]).length,0);return `<section class="hero"><div><span class="label">KTH · SF1688 · DISKRET MATEMATIK</span><h1>Säkra E.<br><em>Bygg vidare mot C.</em></h1><p>Se vad som återkommer på tentan. Börja med T och P1 och välj sedan P2-uppgifter för ditt mål.</p><div class="buttons">${a('#prioritering','Se tentaprioriteringen →','btn primary')}${a('#plan','Min studieplan','btn secondary')}</div></div>${graph}</section>
 <div class="metrics"><div class="card metric"><span class="marker">01</span><div><strong>2–3 h</strong><small>per grundvecka</small></div></div><div class="card metric"><span class="marker">02</span><div><strong>${Object.keys(data.modules).filter(k=>data.modules[k]).length} / ${MODULES.length}</strong><small>områden markerade</small></div></div><div class="card metric"><span class="marker">03</span><div><strong>${P2.length} P2</strong><small>uppgifter från originaltentor</small></div></div></div>
 <div class="two"><article class="card"><span class="label">Nästa steg</span><h2>${task?'Ditt nästa studiepass':'Dags att genrepsträna'}</h2><p>${task?esc(task[1]):'Alla grundpass är avbockade. Testa vad du kan under tid och laga den största luckan.'}</p>${task ? a(taskHref(task[2]), 'Öppna nästa övning →', 'btn primary next-exercise') : ''}<div class="track" role="progressbar" aria-label="Avklarade pass" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="${totalTasks}"><i style="width:${100*done/totalTasks}%"></i></div><p class="small" style="margin-top:7px">${done} av ${totalTasks} pass avklarade</p></article>
 <article class="card"><span class="label">Så studerar du här</span><h2>Räkna först. Läs sedan.</h2><ol class="roadmap">${PREP.map(([n,h,p])=>`<li><span class="num">${n}</span><div><strong>${h}</strong><small>${p}</small></div></li>`).join('')}</ol></article></div>
 ${siteRoles()}
 <section class="sect"><div class="sect-head"><h2>Vad kräver tentan?</h2>${external(SRC.criteria,'KTH:s kriterier ↗','small')}</div>${gradeCards()}</section>
 <div class="notice">${examPassed()?`<strong>Omtentan ${EXAM.label} har varit.</strong> ${nextResit()} Ska du skriva igen kan du`:`<strong>KTH:s verifierade omtentamen:</strong> ${EXAM.label} ${EXAM.time}. Ingen SF1688-tenta i början av 2027 kunde verifieras.`} ${a('#plan',examPassed()?'ange ditt datum i planen':'Ange ditt datum i planen','')}.</div>`}
function plan(){const now=dateNumber(today()),start=dateNumber(data.planStart)??now,exam=dateNumber(data.exam),days=exam===null?null:exam-now,slow=exam===null?0:Math.max(0,exam-start-14),scale=slow?Math.min(7,Math.max(1,Math.floor(slow/4))):0;
const windowLabel=i=>{if(days===null||days<=0)return i<4?'Grundperiod':'Sista två veckorna';if(i===4&&days<8)return 'Låt genrepet styra';if(i===4)return `${dateLabel(Math.max(start,exam-14))}–${dateLabel(Math.max(start,exam-8))}`;if(i===5)return `${dateLabel(Math.max(start,exam-7))}–${dateLabel(exam-1)}`;if(!scale||i*scale>=slow)return 'Prioritera efter diagnos';if(start+(i+1)*scale-1<now)return 'Repetera vid behov';return `${dateLabel(start+i*scale)}–${dateLabel(Math.min(start+(i+1)*scale-1,exam-15))}`};
return `${title('Ditt upplägg','Studieplan','Fyra grundblock med konkreta tentauppgifter, sedan två veckor med blandad träning. Välj E för T/P1-repetition eller C och högre för P2-passen.')}
 <div class="two"><div class="card"><h3>Ställ in din plan</h3><div class="form-grid" style="margin:13px 0"><label class="field">Tentadatum (ditt val)<input id="exam-date" type="date" value="${esc(data.exam)}"></label><label class="field">Mål<select id="goal">${opts(GOALS,data.goal)}</select></label></div>${examPassed()?'':`<button type="button" class="btn secondary" id="use-date">Använd ${EXAM.label}</button>`}</div>
 <div class="card"><span class="label">Tid kvar</span><h3>${days===null?'Planen går att följa utan datum':days>0?days+' dagar till ditt valda datum':days===0?'Tentadagen är här':'Ditt valda datum har passerat'}</h3><p>${days!==null&&days>0&&days<28?'Börja med en diagnos. Välj de grundpass där du tappar poäng och låt genrep ersätta omläsning.':'För grundblocken: boka två pass på 50–60 minuter och ett kort återkallningspass. Sista veckan kräver mer tid för ett helt genrep.'}</p></div></div>
 <p class="notice">${examPassed()?`<strong>Omtentan ${EXAM.label} har varit.</strong> ${nextResit()}`:`<strong>Dubbelkolla i ${external(SRC.ladok,'Ladok')}.</strong> KTH visar 15 december ${EXAM.time} i ${external(SRC.schedule,'TimeEdit')}. ${external(SRC.registration,'Anmälningsperiod')}: 12–26 november, till 23.59. Inget datum i början av 2027 är verifierat.`}</p>
 ${['B','A'].includes(data.goal)?'<p class="notice info"><strong>Fördjupning:</strong> lägg ett extra P2-pass på 45–60 min i veckan. Rotera ämnen, lös också kombinationsproblem och följ både P2-poäng och totalen.</p>':''}
 <p class="notice info"><strong>Räkna före omläsning.</strong> ${data.goal==='E'?'Använd fördjupningspassen till T och P1 tills du klarar båda gränserna i ett blandat prov.':'Börja varje vecka med T och P1. Använd uppgiftsurvalet för ditt mål när båda gränserna håller.'} ${a('#prioritering','Se vad du ska öva först →','')}</p>
 <div class="stack">${WEEKS.map((w,i)=>`<article class="card week"><div><span class="label">Block ${i+1} · ${w.label}</span><p class="caption">${windowLabel(i)}</p></div><div><h3>${w.title}</h3><p class="small">${w.why}</p>${w.tasks.map((_,j)=>planTask(i,j)).join('')}</div></article>`).join('')}</div>`}
function course(sub){return `${title('Kursens kärna','Kurskarta','Använd detta som en aktiv sammanfattning. Formulera varje sats med hypoteser och visa sedan att du kan använda den utan exempel framför dig.')}
 <p class="notice info"><strong>Avgränsning HT26:</strong> kursplanen listar rekursion och mästarsatsen, men det sparade kursrummet anger att rekursion inte ingår i den här omgången. Kontrollera vad som gäller för ditt examinationstillfälle. ${external(SRC.seminars,'Kursrummets avgränsning ↗')}</p>
 <div class="course-grid">${MODULES.map(m=>`<article class="card module" id="module-${m.id}"><div class="row"><span class="num">${m.n}</span><div class="meta-line">${levelBadge(priorityLevel(PRIORITIES.find(area=>area.id===m.id)))}${badge(m.lecture)}</div></div><h2>${m.title}</h2><p>${m.why}</p><div class="mathblock">${m.formula}</div>
 <details ${sub===m.id?'open':''}><summary>Vad du behöver kunna</summary><div class="details-text"><ul>${m.core.map(t=>`<li>${t}</li>`).join('')}</ul><p><strong>Läs:</strong> ${m.reading}.</p></div></details>
 <details><summary>Mini­exempel och P2-tänk</summary><div class="details-text"><p><strong>Exempel:</strong> ${m.example}</p><p><strong>P2:</strong> ${m.p2}</p></div></details>
 <div class="buttons module-actions">${a(workshop('module',m.id),'Fördjupa & träna ↗')}${a('#prioritering/'+m.id,'Prioritering','btn secondary')}${m.id==='sprak'?'':a('#p2/'+m.id,'P2','btn secondary')}<label class="check"><input type="checkbox" data-module="${m.id}" ${data.modules[m.id]?'checked':''}> Kan på egen hand</label></div></article>`).join('')}</div>`}
const extras=[
 {paper:'egen',question:1,topic:'rsa',title:'Varför fungerar RSA även för icke-enheter?',prompt:'Låt n = pq med olika primtal och ed ≡ 1 (mod (p−1)(q−1)). Visa att mᵉᵈ ≡ m (mod n) för alla heltal m, även när gcd(m,n) > 1.',method:'Dela upp i två fall modulo p: p delar m, eller p delar inte m. Upprepa modulo q.',checks:['Om p delar m är båda led 0 modulo p; annars gäller mᵖ⁻¹ ≡ 1 modulo p.','Eftersom ed−1 är en multipel av p−1 får du mᵉᵈ ≡ m modulo p även i det andra fallet.','Gör samma argument modulo q och kombinera med CRT eftersom p och q är relativt prima.']},
 {paper:'egen',question:2,topic:'koder',title:'Enfelskorrigering sätter en gräns',prompt:'En binär linjär kod av längd 8 ska kunna rätta ett fel. Visa att den har högst 16 kodord. Konstruera en kod som når gränsen.',method:'Avståndskraven ger disjunkta Hammingbollar. Använd sedan en kontrollmatris med fyra oberoende rader.',checks:['Varje radie-1-boll har 1+8=9 ord, så antalet kodord är högst ⌊256/9⌋=28. Eftersom koden är linjär är storleken en tvåpotens och högst 16.','Välj åtta olika nollskilda kolonner i F₂⁴, inklusive de fyra standardbasvektorerna. Då har H rang 4.','Kärnan har dimension 8−4=4 och 16 kodord. Olika nollskilda kolonner ger distans minst 3.']}
];
function p2Card(q){const id=q.paper+'-'+q.question,p=getPaper(q.paper),mod=getModule(q.topic);return `<article class="card p2-entry" id="p2-${id}"><div class="meta-line">${badge(p?p[1]+' · P2:'+q.question+' · 4p':'Egen fördjupningsuppgift')}${badge(mod.title,'green')}</div><h2>${esc(q.title)}</h2><p>${esc(q.prompt)}</p>
 <label class="field notes">Din lösningsidé eller felorsak<textarea data-note="${id}" placeholder="Vilken metod provade du?">${esc(data.notes[id]||'')}</textarea></label>
 <details><summary>Visa ledtråd</summary><p>${esc(q.method)}</p></details><details><summary>Visa kontrollpunkter</summary><ol>${q.checks.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><p class="small muted">Kontrollpunkter för självrättning; de är ingen officiell poängmall.</p></details>
 <div class="buttons module-actions">${p?external(paperLink(p),'Original ↗','btn')+external(paperLink(p,true),'KTH:s facit ↗','btn'):''}<label class="check"><input type="checkbox" data-p2="${id}" ${data.p2[id]?'checked':''}> Löst utan stöd</label></div></article>`}
function p2(sub){const category=getModule(sub)&&sub!=='sprak'?sub:'all';return `${title('Problemlösning · högre betyg','P2-labb','Välj ett område. Ge uppgiften ett eget försök, öppna ledtråden först när du fastnar, och använd kontrollpunkterna för att rätta ditt resonemang.')}
 <div class="notice info"><strong>För C:</strong> bli säker på flera områden och öva på att få delpoäng genom tydliga delresultat. <strong>För B:</strong> bredda sedan metoderna och träna på problem som kombinerar flera idéer.</div>
 <div class="filters"><label class="field">Ämne<select id="p2-topic">${opts([['all','Alla områden'],...MODULES.slice(1).map(m=>[m.id,m.title])],category)}</select></label><label class="field">Tenta<select id="p2-paper">${opts([['all','Alla tentor'],...PAPERS.slice(0,6).map(p=>[p[0],p[1]]),['egen','Egna uppgifter']],'all')}</select></label><label class="check"><input type="checkbox" id="p2-unseen"> Dölj lösta</label><label class="check"><input type="checkbox" id="p2-reveal"> Visa oktober 2025</label></div>
 <p id="p2-count" class="small muted" aria-live="polite"></p><div id="p2-list" class="stack"></div>`}
function filterP2(){const e=document.getElementById('p2-topic');if(!e)return;const p=document.getElementById('p2-paper').value,unseen=document.getElementById('p2-unseen').checked,reveal=document.getElementById('p2-reveal').checked;const list=[...P2,...extras].filter(q=>(e.value==='all'||q.topic===e.value)&&(p==='all'||q.paper===p)&&(reveal||q.paper!=='okt25')&&(!unseen||!data.p2[q.paper+'-'+q.question]));document.getElementById('p2-count').textContent=list.length+' uppgifter'+(reveal?'':' · oktober 2025 är dolt för genrep');document.getElementById('p2-list').innerHTML=list.length?list.map(p2Card).join(''):'<div class="card empty">Inga uppgifter matchar filtret. Byt område eller tenta.</div>';math(document.getElementById('p2-list'))}
function score(t, p, x) {
  const sum = t + p + x;
  if (t < 9 || p < 9) {
    const nearPass = (t === 8 && p >= 9) || (p === 8 && t >= 9);
    return {sum, grade: nearPass ? 'Fx' : 'F'};
  }
  if (sum >= 36) return {sum, grade: 'A'};
  if (sum >= 31 && x >= 10) return {sum, grade: 'B'};
  if (x >= 7) return {sum, grade: 'C'};
  if (sum >= 22) return {sum, grade: 'D'};
  return {sum, grade: 'E'};
}

function scoreMsg(t, p, x) {
  const {sum, grade} = score(Number(t), Number(p), Number(x));
  const heading = `${sum}/44 · ${grade}`;
  if (grade === 'F' || grade === 'Fx') {
    const gaps = [['T', Number(t)], ['P1', Number(p)]]
      .filter(([, points]) => points < 9)
      .map(([part, points]) => `${part} saknar ${9 - points} p`);
    return heading + ' · ' + gaps.join(', ') + ' för E.';
  }
  if (grade === 'E' || grade === 'D') return heading + ` · Till C saknas ${7 - x} p på P2.`;
  if (grade === 'C') return heading + ` · Till B saknas ${Math.max(0, 10 - x)} p på P2 och ${Math.max(0, 31 - sum)} p till totalgränsen.`;
  if (grade === 'B') return heading + ` · Till A saknas ${36 - sum} p totalt.`;
  return heading + ' · Poängkravet för A är uppfyllt.';
}
function attemptRows(){return data.attempts.length?`<div class="table-wrap"><table class="table"><thead><tr><th>Pass</th><th>T</th><th>P1</th><th>P2</th><th>Resultat</th><th>Att göra</th><th></th></tr></thead><tbody>${data.attempts.map(x=>`<tr><td><strong>${esc(getPaper(x.paper)?.[1]||'Eget pass')}</strong><br>${esc(x.date)}</td><td>${Number(x.t)}/12</td><td>${Number(x.p)}/12</td><td>${Number(x.x)}/20</td><td>${esc(scoreMsg(x.t,x.p,x.x))}</td><td>${esc(x.note||'—')}</td><td><button type="button" class="btn" data-remove="${esc(x.id)}" aria-label="Ta bort tentapass">Ta bort</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="small muted">Inga pass sparade än. Skriv in dina poäng efter ett försök.</p>'}
function exam(){return `${title('Gamla tentor · självrättning','Tentapass','Spara ett prov orört till genrep. Skriv under tid och för in poäng först efter att du rättat T, P1 och P2 separat.')}
 ${gradeCards()}
 <div class="two sect"><article class="card"><span class="label">Poängräknare & logg</span><h3>Bedöm ett tentapass</h3><form id="attempt" class="stack" style="margin-top:12px"><label class="field">Tenta<select name="paper">${opts([['','Eget pass'],...PAPERS.slice(0,6).map(p=>[p[0],p[1]])],'')}</select></label><div class="score-grid"><label class="field">T / 12<input name="t" type="number" required min="0" max="12" step="1" value="0"></label><label class="field">P1 / 12<input name="p" type="number" required min="0" max="12" step="1" value="0"></label><label class="field">P2 / 20<input name="x" type="number" required min="0" max="20" step="1" value="0"></label></div><output id="score-out" class="score-out" aria-live="polite">${scoreMsg(0,0,0)}</output><label class="field">Vad behöver du göra om?<input name="note" maxlength="200" placeholder="Exempel: motivera CRT:s unikhet"></label><div><button type="submit" class="btn primary">Spara tentapass</button></div></form><p class="small" style="margin-top:12px">Räkna utan seminariebonus här. Självbedömningen använder HT26:s poänggränser från F till A.</p></article>
 <article class="card"><span class="label">Fem timmar</span><h3>En enkel strategi för genrep</h3><ol><li><strong>10 min:</strong> läs igenom provet och markera trygga uppgifter.</li><li><strong>45 + 65 min:</strong> skriv T och P1. Lämna luckor att komma tillbaka till.</li><li><strong>145 min:</strong> börja med P2 där du ser en metod. Skriv delresultat även om du fastnar.</li><li><strong>35 min:</strong> återvänd till luckorna och kontrollera hypoteser, tecken och rimlighet.</li></ol><p>Tiderna är ett förslag. Välj ett prov du inte läst facit till, gärna oktober 2025 om det fortfarande är orört.</p>${a(workshop('mock'),'Kortare övningsprov T + P1 ↗')}</article></div>
 <article class="card sect"><h3>Dina försök</h3><div id="attempts" style="margin-top:10px">${attemptRows()}</div></article>
 <article class="card sect"><h3>Originalprov och lösningar</h3><p>Öppna facit först efter ditt försök. De sex proven 2023–2025 följer upplägget i poängräknaren. Proven 2020–2022 passar som extra ämnesträning.</p><div class="table-wrap"><table class="table"><thead><tr><th>Tillfälle</th><th>Frågor</th><th>Lösningar</th><th>Träning</th></tr></thead><tbody>${PAPERS.map((p,i)=>`<tr><td>${esc(p[1])} ${i>=6?badge('Äldre format','amber'):''}</td><td>${external(paperLink(p),'Original ↗')}</td><td>${external(paperLink(p,true),'Facit ↗')}</td><td>${i<6?`<a href="#p2" data-paperjump="${p[0]}">P2-labb →</a>`:'—'}</td></tr>`).join('')}</tbody></table></div></article>`}
function material(){return `${title('Källor & resurser','Material','En sökbar genväg till kursmaterialet som redan fanns i din SF1688-mapp. Sök efter moment, rekap, seminarier och gamla tentor.')}
 <div class="three"><article class="card"><span class="label">Läs först</span><h3>Rekap före slides</h3><p>Använd kurskartan för att hitta rätt nummer. Läs sammanfattningen, skriv satsen ur minnet och testa en uppgift.</p></article><article class="card"><span class="label">Räkna aktivt</span><h3>Övningar & seminarier</h3><p>Välj en uppgift på samma metod direkt efter läsningen. Använd seminarierna som extra variation.</p></article><article class="card"><span class="label">Verifiera</span><h3>KTH:s original</h3><p>${external(SRC.course,'Kursplan ↗')} · ${external(SRC.criteria,'Betygskriterier ↗')} · ${external(SRC.lectures,'Föreläsningar ↗')} · ${external(SRC.old,'Gamla tentor ↗')}</p><a class="btn" href="SF1688-KTH-original.zip" download>Ladda ner 27 KTH-PDF:er</a></article></div>
 <div class="sect filters"><label class="field">Sök i kursmaterialet<input id="material-search" type="search" placeholder="T.ex. rekap 13, kod, december"></label><label class="field">Kategori<select id="material-cat">${opts([['all','Alla kategorier'],...Array.from(new Set(MATERIAL.map(m=>m.category))).map(k=>[k,k])],'all')}</select></label></div>
 <p id="material-count" class="small muted" aria-live="polite"></p><div id="material-list" class="card"></div>
 <article class="card sect"><h3>Spara dina framsteg</h3><p>Öppna Studieportalen på den andra enheten. Plan, markeringar, anteckningar och poäng sparas i den webbläsare där du gör dem. Exportera här och importera på den andra enheten. Tentaverkstaden har en egen export i sitt bibliotek.</p><div class="buttons"><button type="button" id="export" class="btn">Exportera framsteg</button><label class="field">Importera tidigare export<input id="import" type="file" accept=".json,application/json"></label></div></article>`}
function filterMaterial(){const q=document.getElementById('material-search');if(!q)return;const normalize=s=>s.normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase(),query=normalize(q.value).trim().split(/\s+/).filter(Boolean),cat=document.getElementById('material-cat').value,list=MATERIAL.filter(m=>(cat==='all'||m.category===cat)&&query.every(term=>normalize(m.name+' '+m.label+' '+m.category).includes(term)));document.getElementById('material-count').textContent=list.length+(list.length===1?' fil':' filer')+' · länkar till KTH:s original';document.getElementById('material-list').innerHTML=list.length?`<div class="table-wrap"><table class="table"><thead><tr><th>Material</th><th>Typ</th><th>Original</th></tr></thead><tbody>${list.map(m=>`<tr><td><strong style="white-space:normal">${esc(m.label)}</strong><br><small>${esc(m.name)}</small></td><td>${esc(m.category)}</td><td>${external(m.link,'Öppna PDF ↗')}</td></tr>`).join('')}</tbody></table></div>`:'<p class="empty">Inga filer matchar sökningen.</p>'}
function math(el=main){if(window.renderMathInElement)renderMathInElement(el,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],throwOnError:false,strict:'ignore'})}
let queuedPaper='';
function render(focus = false) {
  const [page, sub] = route();
  nav(page);
  document.getElementById('crumb').textContent = sections.find(section => section[0] === page)[1];
  const views = {start, prioritering: priorities, plan, kurs: course, p2, tenta: exam, material};
  main.innerHTML = views[page](sub);
  math();

  let destination;
  if (page === 'p2') {
    const [paper, question] = sub.split('/');
    const direct = [...P2, ...extras].find(item => item.paper === paper && String(item.question) === question);
    if (queuedPaper || direct) {
      const selectedPaper = direct?.paper || queuedPaper;
      document.getElementById('p2-paper').value = selectedPaper;
      if (selectedPaper === 'okt25') document.getElementById('p2-reveal').checked = true;
      queuedPaper = '';
    }
    filterP2();
    if (direct) destination = 'p2-' + direct.paper + '-' + direct.question;
  }
  if (page === 'material') filterMaterial();
  if (page === 'prioritering') {
    renderEvidence();
    if (sub.startsWith('underlag')) destination = 'priority-evidence';
    else if (sub) destination = 'priority-' + sub;
  }
  if (page === 'kurs' && getModule(sub)) destination = 'module-' + sub;
  if (focus) {
    window.scrollTo(0, 0);
    main.focus({preventScroll: true});
    if (destination) document.getElementById(destination)?.scrollIntoView({block: 'start'});
  }
}
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();main.focus();main.scrollIntoView({block:'start'})});
function closeMenu(){document.getElementById('sidebar').classList.remove('open');document.getElementById('menu').setAttribute('aria-expanded','false')}
document.getElementById('menu').onclick=()=>{const b=document.getElementById('menu'),open=document.getElementById('sidebar').classList.toggle('open');b.setAttribute('aria-expanded',String(open));if(open)document.querySelector('.nav-link.active')?.focus()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('sidebar').classList.contains('open')){closeMenu();document.getElementById('menu').focus()}});
document.addEventListener('click',e=>{if(document.getElementById('sidebar').classList.contains('open')&&!e.target.closest('#sidebar,#menu'))closeMenu()});
window.addEventListener('hashchange',()=>{closeMenu();render(true)});
main.addEventListener('input',e=>{const el=e.target;if(el.dataset.note){data.notes[el.dataset.note]=el.value;save()}if(el.id==='material-search')filterMaterial();if(el.closest('#attempt')&&el.type==='number'){const f=el.form;const values=['t','p','x'].map(k=>f.elements[k].valueAsNumber);document.getElementById('score-out').textContent=values.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=[12,12,20][i])?scoreMsg(...values):'Ange hela poäng inom varje dels intervall.'}});
main.addEventListener('change',async e=>{const el=e.target;if(el.dataset.task){data.tasks[el.dataset.task]=el.checked;save()}if(el.dataset.module){data.modules[el.dataset.module]=el.checked;save()}if(el.dataset.p2){data.p2[el.dataset.p2]=el.checked;save();if(document.getElementById('p2-unseen').checked)filterP2()}if(el.id==='goal'){data.goal=el.value;save();render();document.getElementById('goal').focus()}if(el.id==='exam-date'){data.exam=el.value;data.planStart=today();save();render();document.getElementById('exam-date').focus()}if(el.id.startsWith('p2-'))filterP2();if(el.id==='material-cat')filterMaterial();if(el.id.startsWith('evidence-'))renderEvidence();if(el.id==='import'&&el.files[0]){try{const imported=JSON.parse(await el.files[0].text());if(imported.format!=='sf1688-kompass-v1'||!imported.data||!Array.isArray(imported.data.attempts)||!GOALS.some(([grade])=>grade===imported.data.goal)||!['system','dark','light'].includes(imported.data.theme))throw Error();if(confirm('Ersätta de sparade framstegen med filens innehåll?')){data={...structuredClone(defaults),...imported.data};save();theme();render();toast('Framsteg importerade.')}}catch{toast('Kunde inte läsa den här exportfilen.')}}});
main.addEventListener('click',e=>{const el=e.target.closest('button,a');if(!el)return;if(el.dataset.priorityGoal){data.goal=el.dataset.priorityGoal;save();render();document.querySelector('[data-priority-goal="'+data.goal+'"]').focus()}if(el.id==='use-date'){data.exam=EXAM.date;data.planStart=today();save();render();document.getElementById('exam-date').focus()}if(el.dataset.paperjump)queuedPaper=el.dataset.paperjump;if(el.dataset.remove){data.attempts=data.attempts.filter(a=>a.id!==el.dataset.remove);save();document.getElementById('attempts').innerHTML=attemptRows();toast('Pass borttaget.')}if(el.id==='export'){const link=document.createElement('a'),href=URL.createObjectURL(new Blob([JSON.stringify({format:'sf1688-kompass-v1',data},null,2)],{type:'application/json'}));link.href=href;link.download='sf1688-studiekompassen-framsteg.json';link.click();setTimeout(()=>URL.revokeObjectURL(href),1000)}});
main.addEventListener('submit',e=>{if(e.target.id!=='attempt')return;e.preventDefault();const f=new FormData(e.target),[t,p,x]=['t','p','x'].map(k=>Number(f.get(k)));if(![t,p,x].every((v,i)=>Number.isInteger(v)&&v>=0&&v<=[12,12,20][i]))return;data.attempts.unshift({id:crypto.randomUUID(),date:today(),paper:f.get('paper'),note:f.get('note'),t,p,x});save();document.getElementById('attempts').innerHTML=attemptRows();toast('Tentapass sparat.')});
theme();render(Boolean(location.hash));

;{const adapter={read:()=>data,apply:(next,paint)=>{data=window.StudySyncCore.overlay("sf1688-kompass-v1",data,next);if(paint)render();}};if(window.StudySync)window.StudySync.register("sf1688-kompass-v1",adapter);else(window.StudySyncQueue??=[]).push(["sf1688-kompass-v1",adapter]);}
