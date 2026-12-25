'use strict';
/* Sidan "Formelval & fällor". Uppgifterna finns i drills.js. app.js anropar drillPage och bindDrill när sidan ritas,
   även när synkningen ritar om den, så allt som hör till en pågående uppgift ligger i drill. */
const DRILLS=window.SK1115Drills;
const drill={choice:'blandat',exercise:null,answers:{},marks:null,counted:false,opened:false,started:0,seconds:0};

const drillStats=()=>DRILLS.results(state.drills);
function drillTotals(){return Object.values(drillStats()).reduce((sum,d)=>({forsok:sum.forsok+d.forsok,ratt:sum.ratt+d.ratt}),{forsok:0,ratt:0});}
/* I blandat läge är det en del av övningen att komma på metoden, så den visas först efter rättning. */
const drillHidden=()=>drill.choice==='blandat'&&!drill.marks&&!drill.opened;
function newDrill(){
  const seed=crypto.getRandomValues(new Uint32Array(1))[0],last=drill.exercise?.type;
  /* Valet är en uppgiftstyp, ett metodblad eller blandat. */
  const pool=DRILLS.types.filter(t=>drill.choice===t.id||drill.choice===t.method).map(t=>t.id),fresh=pool.filter(id=>id!==last);
  const type=!pool.length?DRILLS.pickMixed(drillStats(),seed,last):fresh.length?fresh[seed%fresh.length]:pool[0];
  Object.assign(drill,{exercise:DRILLS.create(type,seed),answers:{},marks:null,counted:false,opened:false,started:Date.now(),seconds:0});
}
/* Räkna bara första försöket på varje uppgift. */
function countDrill(right){if(drill.counted)return;drill.counted=true;drill.seconds=Math.round((Date.now()-drill.started)/1000);
  const {type}=drill.exercise,{forsok,ratt}=drillStats()[type];state.drills={...state.drills,[type]:{forsok:forsok+1,ratt:ratt+(right?1:0)}};save();}

/* Telefonens siffertangentbord saknar minus. Etiketten avgör, så att tangentbordet inte avslöjar svarets tecken. */
function drillField(f){const id='drill-'+f.id,value=drill.answers[f.id]??'',mark=drill.marks?.[f.id],why=mark===false?DRILLS.diagnose(f,value):null;
  const note=mark===undefined?'':`<span class="drill-mark ${mark?'right':''}" id="${id}-mark">${mark?'Rätt':'Inte rätt än'}</span>`,reason=why?`<p class="drill-why" id="${id}-why">${why}</p>`:'';
  const about=mark===undefined?'':` aria-describedby="${id}-mark${why?` ${id}-why`:''}"`;
  if(f.kind==='choice')return `<fieldset class="drill-field" id="${id}" tabindex="-1"${about}><legend>${f.label} ${note}</legend>${f.options.map(o=>`<label class="drill-option"><input type="radio" name="${f.id}" value="${o.value}" ${value===o.value?'checked':''}><span>${o.label}</span></label>`).join('')}${reason}</fieldset>`;
  return `<div class="drill-field"><label for="${id}">${f.label}</label><input id="${id}" name="${f.id}" value="${esc(value)}" inputmode="${/tecken/.test(f.label)?'text':'decimal'}" autocomplete="off" autocapitalize="off" spellcheck="false"${about}${mark===undefined?'':` aria-invalid="${!mark}"`}> ${note}${reason}</div>`;}
function drillResult(){if(!drill.marks)return '';const all=drill.exercise.fields,right=all.filter(f=>drill.marks[f.id]).length,clock=`${Math.floor(drill.seconds/60)}:${String(drill.seconds%60).padStart(2,'0')}`;
  return right===all.length?`Allt rätt. Första försöket tog ${clock} min.`:`${right} av ${all.length} rätt. Ändra de markerade svaren och rätta igen, eller öppna lösningen.`;}
function drillCard(){const x=drill.exercise,secret=drillHidden();
  return `<form id="drill" data-type="${x.type}" data-seed="${x.seed}" novalidate><h2 id="drill-title" tabindex="-1">${secret?'Vilken metod passar?':x.title}</h2><div class="drill-prompt">${x.prompt}</div>${x.fields.map(drillField).join('')}<p class="micro muted">Decimaler får ha komma eller punkt. Stora tal kan skrivas 3,2e5 eller 3,2·10^5. Räkna med minst tre gällande siffror.</p><div class="buttons"><button class="btn primary" type="submit">Rätta</button><button class="btn" type="button" id="drill-new">Ny uppgift</button></div><p id="drill-result" role="status">${drillResult()}</p><details id="drill-solution" ${drill.opened?'open':''}><summary>Visa lösningen steg för steg</summary><ol>${x.steps.map(s=>`<li><div>${s}</div></li>`).join('')}</ol></details>${secret?'':`<div class="notice info"><strong>Vanligt fel:</strong> ${x.trap}<br><strong>Slå upp:</strong> <a href="#map/${x.method}">metodbladet ${esc(METHODS.find(m=>m.id===x.method)?.title||'')}</a> eller <a href="tentaparm.html#${x.method}">samma blad i tentapärmen</a>.</div>`}</form>`;}
function drillPage(arg){const wanted=arg&&(DRILLS.types.some(t=>t.id===arg)||DRILLS.types.some(t=>t.method===arg))?arg:null;
  if(wanted&&wanted!==drill.choice){drill.choice=wanted;drill.exercise=null;}if(!drill.exercise)newDrill();
  const stats=drillStats(),total=drillTotals(),option=(value,text)=>`<option value="${value}" ${drill.choice===value?'selected':''}>${esc(text)}</option>`;
  return `${head('FORMELVAL & FÄLLOR','Välj samband först. Räkna sedan.','Egna övningar, inte KTH:s frågor, med nya siffror varje gång. Alla typer behöver inte komma på tentan. Ett fel du gör får en förklaring när vi känner igen det. Ha pärmen bredvid och räkna på papper.')}<div class="card" id="drill-card"><label class="field drill-choice">Vad vill du öva på?<select id="drill-type">${option('blandat','Blandat: metoden är dold')}<optgroup label="Efter metodblad">${METHODS.map(m=>option(m.id,m.title)).join('')}</optgroup><optgroup label="En viss uppgiftstyp">${DRILLS.types.map(t=>option(t.id,t.title)).join('')}</optgroup></select></label><div id="drill-slot">${drillCard()}</div></div><details class="card section"><summary>Konstanter som används i rättningen</summary><div>${DRILLS.constants} Svar inom 1,5 % godkänns. Doppler och ljudnivå rättas snävare.</div></details><details class="card section"><summary>Mina resultat: <span id="drill-total">${total.ratt} av ${total.forsok}</span> rätt på första försöket</summary><ul id="drill-list" class="small">${DRILLS.types.map(t=>`<li>${t.title}: ${stats[t.id].ratt} av ${stats[t.id].forsok}</li>`).join('')}</ul></details><p class="small muted" data-offline hidden></p><div class="section-head section"><h2>Signal, samband, fälla</h2></div><p class="small muted">Läs signalen, försök säga sambandet högt och öppna sedan raden.</p><div class="stack">${METHODS.map(m=>`<section class="card"><h3>${esc(m.title)}</h3>${DRILLS.types.filter(t=>t.method===m.id).map(t=>`<details class="drill-signal"><summary>${t.signal}</summary><div><p><strong>Samband:</strong> ${t.relation}</p><p><strong>Fälla:</strong> ${t.trap}</p><a href="#drills/${t.id}" data-drill="${t.id}">Öva: ${t.title} →</a></div></details>`).join('')}</section>`).join('')}</div><div class="notice info">Uppgifterna är egna och hör till metodbladen, inte till KTH. De visar inte vad som kommer på tentan. Originaltentorna finns i <a href="#tasks">uppgiftsbanken</a>.</div>`;}

function paintDrill(focus){$('#drill-slot').innerHTML=drillCard();math($('#drill-slot'));bindDrillForm();const total=drillTotals(),stats=drillStats();$('#drill-total').textContent=`${total.ratt} av ${total.forsok}`;$('#drill-list').innerHTML=DRILLS.types.map(t=>`<li>${t.title}: ${stats[t.id].ratt} av ${stats[t.id].forsok}</li>`).join('');if(focus)$(focus)?.focus();}
function gradeDrill(){const empty=drill.exercise.fields.find(f=>!String(drill.answers[f.id]??'').trim());
  if(empty){$('#drill-result').textContent='Svara på allt först. Kör du fast finns lösningen här nedanför.';(empty.kind==='choice'?$(`#drill [name="${empty.id}"]`):$('#drill-'+empty.id)).focus();return;}
  drill.marks=Object.fromEntries(drill.exercise.fields.map(f=>[f.id,DRILLS.check(f,drill.answers[f.id])]));const all=Object.values(drill.marks).every(Boolean);countDrill(all);
  const wrong=drill.exercise.fields.find(f=>!drill.marks[f.id]);paintDrill(all?'#drill-new':'#drill-'+wrong.id);
  /* Ytan byttes ut, så skriv texten igen för att skärmläsare ska läsa upp den. */
  const text=drillResult();$('#drill-result').textContent='';requestAnimationFrame(()=>{if($('#drill-result'))$('#drill-result').textContent=text;});}
function bindDrillForm(){const form=$('#drill');form.oninput=e=>{if(e.target.name)drill.answers[e.target.name]=e.target.value;};form.onsubmit=e=>{e.preventDefault();gradeDrill();};
  $('#drill-new').onclick=()=>{newDrill();paintDrill('#drill-title');};
  $('#drill-solution').ontoggle=()=>{if(!$('#drill-solution').open||drill.opened)return;const secret=drillHidden();drill.opened=true;countDrill(false);if(secret)paintDrill('#drill-solution summary');};}
function chooseDrill(choice,focus){drill.choice=choice;newDrill();$('#drill-type').value=choice;history.replaceState(null,'','#drills'+(choice==='blandat'?'':'/'+choice));paintDrill(focus);}
function bindDrill(){bindDrillForm();$('#drill-type').onchange=()=>chooseDrill($('#drill-type').value);
  /* Länken kan peka på adressen som redan är öppen. Då kommer inget hashchange, så byt uppgift här. */
  $$('[data-drill]').forEach(a=>a.onclick=e=>{e.preventDefault();chooseDrill(a.dataset.drill,'#drill-title');$('#drill-card').scrollIntoView();});}
