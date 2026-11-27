/* Optional private cloud saving. Public course content never requires an account. */
(()=>{
  'use strict';
  const C=window.StudySyncCore;
  if(!C)return;
  const base=new URL('.',document.currentScript.src),keys=Object.keys(C.schemas);
  const OWNER='studieportalen-sync-owner-v1',GUEST='studieportalen-sync-guest-v1';
  const rawSet=Storage.prototype.setItem,rawRemove=Storage.prototype.removeItem;
  const device=crypto.randomUUID(),adapters=new Map(),stores={};
  let config,auth,db,F,A,user=null,epoch=0,counter=0,ready=false,busy=false,applying=false;
  function ownerId(){const raw=localStorage.getItem(OWNER);try{const value=JSON.parse(raw);return typeof value==='string'?value:raw}catch{return raw}}
  let viewOwner=ownerId();
  let phase='loading',message='',timer,lastSaved=null,pendingView=false,localError=false;
  let unsubscribers=[],panel,button;
  const parse=(s,fallback)=>{try{return JSON.parse(s)||fallback}catch{return fallback}};
  const read=key=>parse(localStorage.getItem(key),C.clone(C.schemas[key]?.defaults||{}));
  const cacheKey=uid=>'studieportalen-sync-cache-v1:'+uid;
  const outboxPrefix=uid=>'studieportalen-sync-outbox-v1:'+uid+':';
  const count=ops=>Object.keys(ops||{}).length;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function persist(key,value){try{rawSet.call(localStorage,key,JSON.stringify(value));return true}catch{localError=true;phase='error';message='Webbläsaren kunde inte spara kön. Ladda ned en säkerhetskopia innan du stänger sidan.';paint();return false}}
  function snapshot(){return Object.fromEntries(keys.map(k=>[k,C.clone(adapters.get(k)?.read?.()||read(k))]))}
  function cache(){if(!user)return;persist(cacheKey(user.uid),{stores:Object.fromEntries(keys.map(k=>[k,{ops:stores[k].ops,recovery:stores[k].recovery,mirror:stores[k].mirror,initialized:stores[k].initialized}])),counter})}
  function allPending(uid,key){let combined={};const prefix=outboxPrefix(uid);for(let i=0;i<localStorage.length;i++){const name=localStorage.key(i);if(name?.startsWith(prefix)){const box=parse(localStorage.getItem(name),{});combined=C.merge(key,combined,box[key])}}return combined}
  function pendingTotal(){return user?keys.reduce((n,k)=>n+count(allPending(user.uid,k)),0):0}
  function queue(key,patch){if(!count(patch)||!user)return true;const name=outboxPrefix(user.uid)+device,box=parse(localStorage.getItem(name),{});box[key]=C.merge(key,box[key],patch);return persist(name,box)}
  function acknowledge(key,cloud){const prefix=outboxPrefix(user.uid),names=[];for(let i=0;i<localStorage.length;i++){const name=localStorage.key(i);if(name?.startsWith(prefix))names.push(name)}for(const name of names){const box=parse(localStorage.getItem(name),{});box[key]=C.acknowledge(box[key],cloud);if(Object.values(box).some(count))persist(name,box);else rawRemove.call(localStorage,name)}}
  function dirtyForm(){const active=document.activeElement;if(active?.matches('input,textarea,select,[contenteditable="true"]')&&!active.closest('#study-sync-dialog'))return true;
    return [...document.querySelectorAll('main input,main textarea')].some(el=>!el.matches('[type="checkbox"],[type="radio"],[type="file"],[type="hidden"],[type="search"],[data-note],[data-mock-answer]')&&el.value!==el.defaultValue);
  }
  function saveDraft(uid){const fields=[...document.querySelectorAll('main input,main textarea,main select')].filter(el=>el.value&&el.value!==el.defaultValue).map(el=>({id:el.id,name:el.name,value:el.value}));if(fields.length)persist('studieportalen-sync-draft-v1:'+(uid||'guest'),{url:location.href,at:new Date().toISOString(),fields})}
  function deliver(key,value,force=false){const old=read(key),next=C.overlay(key,old,value);if(C.equal(C.flatten(key,old),C.flatten(key,next))&&!force)return;
    applying=true;try{rawSet.call(localStorage,key,JSON.stringify(next));const paintNow=force||!dirtyForm();adapters.get(key)?.apply(C.clone(next),paintNow);if(!paintNow)pendingView=true;window.dispatchEvent(new CustomEvent('study-sync:update',{detail:{key,paint:paintNow}}))}catch{localError=true;message='Den lokala kopian kunde inte uppdateras. Dina molndata finns kvar.'}finally{applying=false}
    if(stores[key])stores[key].mirror=C.clone(next);paint();
  }
  function applyMerged(key){const s=stores[key],merged=C.merge(key,s.ops,allPending(user.uid,key));counter=Math.max(counter,C.maxClock(merged));deliver(key,C.materialize(key,merged,s.mirror));s.mirror=read(key);cache()}
  function observe(key,value){if(applying||!keys.includes(key)||!user||!ready||ownerId()!==user.uid)return;
    const s=stores[key];if(!s)return;const before=s.mirror,ledger=C.merge(key,s.ops,allPending(user.uid,key));const diff=C.changes(key,before,value,ledger,device,Math.max(counter,C.maxClock(ledger)));counter=diff.counter;
    if(!queue(key,diff.patch))return;s.mirror=C.clone(value);cache();schedule();paint();
  }
  // Captures the existing save functions and the shared backup importer alike.
  Storage.prototype.setItem=function(key,value){rawSet.call(this,key,value);if(this===localStorage&&keys.includes(key))observe(key,parse(value,{}))};
  Storage.prototype.removeItem=function(key){rawRemove.call(this,key);if(this===localStorage&&keys.includes(key))observe(key,C.clone(C.schemas[key].defaults))};
  function register(key,adapter){adapters.set(key,adapter);if(user&&stores[key]?.initialized)adapter.apply(C.clone(read(key)),!dirtyForm())}
  window.StudySync={register,open:()=>openPanel(),status:()=>({phase,pending:pendingTotal(),signedIn:!!user})};
  for(const args of window.StudySyncQueue||[])register(...args);window.StudySyncQueue=[];
  function schedule(){clearTimeout(timer);if(user&&ready&&navigator.onLine&&!localError)timer=setTimeout(flush,850)}
  async function flush(){if(busy||!user||!ready||!navigator.onLine||localError)return;const mine=epoch,uid=user.uid;busy=true;phase='saving';paint();
    try{for(const key of keys){const patch=allPending(uid,key);if(!count(patch))continue;const ref=F.doc(db,'users',uid,'study',C.schemas[key].id);
      const committed=await F.runTransaction(db,async tx=>{const snap=await tx.get(ref),previous=snap.exists()?snap.data():{};const merged=C.reconcile(key,previous.ops||{},patch,previous.recovery||{});if(JSON.stringify(merged).length>850000)throw Object.assign(Error('Din kurskopia är stor. Ladda ned en säkerhetskopia och korta längre anteckningar.'),{code:'study/too-large'});tx.set(ref,{schema:1,...merged,updatedAt:F.serverTimestamp()});return merged});
      if(mine!==epoch||user?.uid!==uid)return;stores[key].ops=C.merge(key,stores[key].ops,committed.ops);stores[key].recovery=committed.recovery;acknowledge(key,committed.ops);applyMerged(key);
    }if(mine===epoch){lastSaved=new Date();phase=pendingTotal()?'saving':'saved';message=''}}catch(error){if(mine===epoch){phase=navigator.onLine?'error':'offline';message=friendly(error)}}finally{if(mine===epoch){busy=false;paint();if(pendingTotal()&&phase!=='error')schedule()}}
  }
  function friendly(error){const code=error?.code||'';if(code.includes('popup-closed')||code.includes('cancelled-popup'))return 'Inloggningsfönstret stängdes. Försök igen när du vill.';if(code.includes('popup-blocked'))return 'Tillåt inloggningsfönstret i webbläsaren och försök igen.';if(code.includes('unauthorized-domain'))return 'Den här webbadressen behöver aktiveras för Google-inloggning.';if(code.includes('permission-denied'))return 'Molnlagringen nekade åtkomst. Inget har skrivits till ett annat konto. Dina lokala ändringar ligger kvar i kön.';if(code.includes('network')||code.includes('unavailable'))return 'Kontakt saknas. Dina ändringar sparas på enheten och skickas när anslutningen fungerar.';if(code==='study/too-large')return error.message;return 'Sparningen kunde inte slutföras. Dina lokala ändringar ligger kvar. Försök igen.'}
  async function accountChanged(next){const mine=++epoch;ready=false;busy=false;unsubscribers.forEach(off=>off());unsubscribers=[];clearTimeout(timer);const previous=user;user=next;localError=false;
    const owner=viewOwner,firstGuest=!owner;const before=snapshot();
    if(!next){if(owner){saveDraft(owner);const guest=parse(localStorage.getItem(GUEST),{});keys.forEach(key=>deliver(key,guest[key]||C.schemas[key].defaults,true));rawRemove.call(localStorage,OWNER);viewOwner=null;if(previous){location.reload();return}}phase='signed-out';paint();return}
    if(firstGuest)persist(GUEST,before);
    if(owner&&owner!==next.uid)saveDraft(owner);
    const cached=parse(localStorage.getItem(cacheKey(next.uid)),{stores:{}});counter=cached.counter||0;
    for(const key of keys){const old=cached.stores?.[key]||{};stores[key]={ops:old.ops||{},recovery:old.recovery||{},mirror:(owner===next.uid||firstGuest)?before[key]:(old.mirror||C.clone(C.schemas[key].defaults)),initialized:!!old.initialized,seed:(owner===next.uid||firstGuest)?before[key]:null};if(owner!==next.uid&&!firstGuest)deliver(key,stores[key].mirror,true)}
    try{rawSet.call(localStorage,OWNER,next.uid)}catch{localError=true;phase='error';message='Kontots lokala kopia kunde inte sparas. Tillåt lagring i webbläsaren och ladda om sidan.';paint();return}viewOwner=next.uid;
    if(owner&&owner!==next.uid){location.reload();return}
    ready=true;phase='connecting';paint();
    for(const key of keys){const s=stores[key],ref=F.doc(db,'users',next.uid,'study',C.schemas[key].id);let first=true;
      unsubscribers.push(F.onSnapshot(ref,{includeMetadataChanges:true},snap=>{if(mine!==epoch)return;const data=snap.exists()?snap.data():{};
        // A local SDK cache is not proof that a new account has no cloud data.
        if(first&&snap.metadata.fromCache){phase='offline';paint();return}
        if(first){first=false;const pending=allPending(next.uid,key);if(!s.initialized){const boot=C.bootstrap(key,s.seed||s.mirror,data.ops||{},device,counter);counter=boot.counter;if(!queue(key,boot.patch))return;if(boot.conflicts){persist('studieportalen-sync-migration-v1:'+next.uid,{format:'studieportalen-backup-v1',version:1,exportedAt:new Date().toISOString(),entries:before});message='Molnkopian används vid skillnader. Din tidigare lokala kopia finns kvar under Säkerhetskopior.'}}else{const diff=C.changes(key,C.materialize(key,C.merge(key,s.ops,pending),s.mirror),s.mirror,C.merge(key,s.ops,pending),device,counter);counter=diff.counter;if(!queue(key,diff.patch))return}s.initialized=true}
        s.ops=C.merge(key,s.ops,data.ops||{});s.recovery={...s.recovery,...data.recovery};counter=Math.max(counter,C.maxClock(s.ops));if(!snap.metadata.hasPendingWrites&&!snap.metadata.fromCache)acknowledge(key,data.ops||{});applyMerged(key);
        const connected=keys.every(k=>stores[k].initialized);phase=!navigator.onLine?'offline':pendingTotal()?'saving':connected?'saved':'connecting';if(connected&&!snap.metadata.fromCache)lastSaved=new Date();paint();schedule();
      },error=>{if(mine===epoch){phase='error';message=friendly(error);paint()}}));
    }
  }
  function label(){if(phase==='disabled')return 'Sparas på enheten';if(phase==='loading')return 'Sparning…';if(phase==='error')return 'Sparning behöver hjälp';if(phase==='connecting'&&!user)return 'Loggar in…';if(!user)return 'Spara mellan enheter';if(phase==='offline')return 'Sparat på enheten · offline';if(phase==='connecting')return 'Hämtar din sparning…';if(pendingTotal()||phase==='saving')return 'Sparar…';return pendingView?'Sparat · nya ändringar':'Sparat i molnet'}
  function paint(){if(button){button.textContent=label();button.dataset.state=phase;button.setAttribute('aria-label',label()+'. Öppna sparinställningar')}if(!panel?.open)return;const body=panel.querySelector('[data-sync-body]');if(!body)return;
    const recovery=Object.entries(stores).flatMap(([key,s])=>Object.entries(s.recovery||{}).map(([id,v])=>({key,id,...v})));
    body.innerHTML=`<p>${phase==='disabled'?'Automatisk sparning mellan enheter förbereds. Dina framsteg fortsätter att sparas i den här webbläsaren.':user?'Dina framsteg hör till <strong>'+esc(user.email||'ditt Google-konto')+'</strong>. Använd samma konto på mobilen och andra datorer.':'Logga in med ditt Google-konto för att spara avbockningar, anteckningar och provresultat mellan dator och telefon.'}</p><p class="study-sync-status" role="status">${esc(label())}${lastSaved?' · '+lastSaved.toLocaleTimeString('sv-SE',{hour:'2-digit',minute:'2-digit'}):''}</p>${message?'<p class="study-sync-notice">'+esc(message)+'</p>':''}${pendingView?'<p>Ändringar från en annan enhet har kommit in. De visas nästa gång du byter vy, så att pågående inmatning kan fortsätta.</p>':''}<div class="study-sync-actions">${config?.enabled?(user?'<button type="button" data-sync-action="retry">Synkronisera nu</button><button type="button" data-sync-action="logout">Logga ut</button>':'<button type="button" class="study-sync-primary" data-sync-action="login">Fortsätt med Google</button>'):''}<button type="button" data-sync-action="backup">Ladda ned säkerhetskopia</button></div><p class="study-sync-small">Kursmaterialet är öppet utan inloggning. Personliga framsteg kan bara läsas av det konto som sparat dem. Tema, timer och aktuell vy stannar på varje enhet.</p>${recovery.length?'<details><summary>Samtidiga ändringar · '+recovery.length+' sparade versioner</summary><p>Båda versionerna bevaras om två enheter ändrar samma fält samtidigt. Den aktuella versionen används i kursen.</p><button type="button" data-sync-action="recovery">Ladda ned alternativa versioner</button></details>':''}${user&&localStorage.getItem('studieportalen-sync-migration-v1:'+user.uid)?'<button type="button" data-sync-action="migration">Hämta tidigare lokal kopia</button>':''}${user&&localStorage.getItem('studieportalen-sync-draft-v1:'+user.uid)?'<button type="button" data-sync-action="draft">Hämta tidigare formulärutkast</button>':''}`;
  }
  function download(value,name){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
  function backup(){
    const entries=snapshot();
    const is1500Key='is1500-study-v1',is1500=parse(localStorage.getItem(is1500Key),null);
    if(is1500)entries[is1500Key]=is1500;
    download({format:'studieportalen-backup-v1',version:1,exportedAt:new Date().toISOString(),entries},'studieportalen-'+new Date().toISOString().slice(0,10)+'.json');
  }
  async function action(name){if(name==='backup'){backup();return}if(name==='recovery'){download(Object.fromEntries(keys.map(k=>[k,stores[k].recovery])),'studieportalen-alternativa-versioner.json');return}if(name==='migration'||name==='draft'){const value=parse(localStorage.getItem('studieportalen-sync-'+name+'-v1:'+user.uid),{});download(value,'studieportalen-'+name+'.json');return}
    try{if(name==='login'){message='';phase='connecting';paint();const provider=new A.GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});await A.signInWithPopup(auth,provider)}if(name==='retry'){message='';phase='saving';schedule();paint()}if(name==='logout'){saveDraft(user.uid);await flush();if(pendingTotal()){message='Det finns ändringar som ännu inte har nått molnet. Anslut till internet och synkronisera innan du loggar ut.';paint();return}await A.signOut(auth)}}catch(error){phase='error';message=friendly(error);paint()}
  }
  function openPanel(){if(!panel){panel=document.createElement('dialog');panel.id='study-sync-dialog';panel.innerHTML='<form method="dialog"><button class="study-sync-close" aria-label="Stäng">×</button></form><span class="study-sync-eyebrow">DINA STUDIER, MED DIG</span><h2>Spara mellan enheter</h2><div data-sync-body></div>';panel.addEventListener('click',e=>{const target=e.target.closest('[data-sync-action]');if(target)action(target.dataset.syncAction)});document.body.appendChild(panel)}panel.showModal();paint()}
  function mount(){const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('sync.css',base);document.head.appendChild(css);button=document.createElement('button');button.type='button';button.className='study-sync-button';button.onclick=openPanel;const slot=document.querySelector('#portal-bar .portal-back,.local-status');if(slot)slot.replaceWith(button);else{button.classList.add('study-sync-floating');document.body.appendChild(button)}paint();window.addEventListener('hashchange',()=>{pendingView=false;paint()});
    window.addEventListener('online',()=>{if(user){phase='connecting';schedule();paint()}});window.addEventListener('offline',()=>{if(user){phase='offline';paint()}});window.addEventListener('storage',e=>{if(user&&e.key?.startsWith(outboxPrefix(user.uid)))schedule()});
  }
  async function init(){try{config=await fetch(new URL('sync-config.json',base),{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('config');return r.json()});if(!config.enabled){phase='disabled';paint();return}
      if(!config.firebase?.projectId||!/^\d+\.\d+\.\d+$/.test(config.sdkVersion))throw Error('config');
      const sdk='https://www.gstatic.com/firebasejs/'+config.sdkVersion+'/';const [app,a,f]=await Promise.all([import(sdk+'firebase-app.js'),import(sdk+'firebase-auth.js'),import(sdk+'firebase-firestore.js')]);A=a;F=f;const instance=app.initializeApp(config.firebase);auth=A.getAuth(instance);db=F.getFirestore(instance);await A.setPersistence(auth,A.browserLocalPersistence);A.onAuthStateChanged(auth,accountChanged,error=>{phase='error';message=friendly(error);paint()});
    }catch(error){phase='error';message='Molnsparningen kunde inte startas. Framstegen sparas fortfarande på den här enheten. Prova att ladda om sidan.';paint()}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{mount();init()},{once:true});else{mount();init()}
})();
