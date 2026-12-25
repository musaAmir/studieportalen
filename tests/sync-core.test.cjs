const test=require('node:test'),assert=require('node:assert/strict'),C=require('../docs/sync-core.js');
const SK='sk1115-fields-waves-v1',SF='sf1688-kompass-v1';
const change=(key,a,b,ops,device,n=0)=>C.changes(key,a,b,ops,device,n).patch;
test('independent changes from two offline devices survive in either arrival order',()=>{
 const base={sessions:{},tasks:{},notes:[],mocks:[]};
 const a=change(SK,base,{...base,sessions:{diagnostic:true}}, {},'desktop');
 const b=change(SK,base,{...base,tasks:{'2026-1':{status:'independent',updatedAt:'2026-11-06'}}},{},'phone');
 const ab=C.merge(SK,a,b),ba=C.merge(SK,b,a);assert.deepEqual(ab,ba);const v=C.materialize(SK,ab);assert.equal(v.sessions.diagnostic,true);assert.equal(v.tasks['2026-1'].status,'independent');
});
test('simultaneous same-field edits converge and a later observed edit wins',()=>{
 const a=change(SF,{goal:'E'},{goal:'C'},{},'a'),b=change(SF,{goal:'E'},{goal:'A'},{},'b');
 const merged=C.merge(SF,a,b);assert.equal(C.materialize(SF,merged).goal,'A');
 const next=change(SF,{goal:'A'},{goal:'B'},merged,'a');assert.equal(C.materialize(SF,C.merge(SF,merged,next)).goal,'B');
});
test('note deletion remains deleted when an old offline copy returns',()=>{
 const note={id:'n1',text:'unit check',date:'2026-11-06'};
 const add=change(SK,{notes:[]},{notes:[note]}, {},'a');
 const del=change(SK,{notes:[note]},{notes:[]},add,'b');
 assert.deepEqual(C.materialize(SK,C.merge(SK,del,add)).notes,[]);
});
test('concurrent array additions are keyed by ID and never replace the other record',()=>{
 const a=change(SF,{attempts:[]},{attempts:[{id:'uuid-a',t:9}]},{},'a');
 const b=change(SF,{attempts:[]},{attempts:[{id:'uuid-b',t:10}]},{},'b');
 assert.equal(C.materialize(SF,C.merge(SF,a,b)).attempts.length,2);
});
test('first connection preserves cloud conflicts while adding previously unknown local progress',()=>{
 const cloud=change(SK,{},{goal:'A',sessions:{first:true}}, {},'existing');
 const boot=C.bootstrap(SK,{goal:'C',sessions:{other:true}},cloud,'new');
 const v=C.materialize(SK,C.merge(SK,cloud,boot.patch));assert.equal(v.goal,'A');assert.deepEqual(v.sessions,{first:true,other:true});assert.equal(boot.conflicts,1);
});
test('a first connection never silently resurrects a cloud-deleted note',()=>{
 const n={id:'x',text:'old'};const a=change(SK,{notes:[]},{notes:[n]}, {},'a'),d=change(SK,{notes:[n]},{notes:[]},a,'a');
 const ledger=C.merge(SK,a,d),boot=C.bootstrap(SK,{notes:[n]},ledger,'phone');assert.equal(Object.keys(boot.patch).length,0);
});
test('UI, filters, clock and color theme stay local',()=>{
 assert.equal(Object.keys(C.flatten(SK,{timer:{remaining:5},mockExam:'2026-01-09',updatedAt:'today'})).length,0);
 const v=C.materialize(SF,{}, {theme:'dark'});assert.equal(v.theme,'dark');
 const w='sf1688-v1';assert.equal(Object.keys(C.flatten(w,{view:'mock',module:'grafer',cardIndex:7,mockRevealed:{x:true}})).length,0);
});
test('a later local edit is not cleared when an earlier write is acknowledged',()=>{
 const one=change(SF,{goal:'E'},{goal:'C'},{},'a'),two=change(SF,{goal:'C'},{goal:'A'},one,'a');assert.equal(Object.keys(C.acknowledge(two,one)).length,1);assert.equal(Object.keys(C.acknowledge(two,two)).length,0);
});
test('app adapter updates stable state without changing the current view or draft metadata',()=>{
 const key='sf1688-v1',memory={view:'module',module:'grafer',checks:{a:false},notes:{},cardIndex:4};const updated=C.overlay(key,memory,{checks:{a:true},notes:{n:'remote'}});assert.equal(updated.view,'module');assert.equal(updated.cardIndex,4);assert.equal(updated.checks.a,true);
});
test('fresh defaults never share mutable maps across resets or accounts',()=>{
 const a=C.materialize(SK,{}),b=C.materialize(SK,{});a.sessions.x=true;assert.equal(b.sessions.x,undefined);assert.equal(C.schemas[SK].defaults.sessions.x,undefined);
});
test('malformed and prototype-related remote paths are rejected',()=>{
 const op={p:['tasks','__proto__'],c:{n:1,d:'a'},deleted:false,value:{polluted:true}};assert.equal(Object.keys(C.merge(SK,{[C.token(op.p)]:op})).length,0);assert.equal({}.polluted,undefined);
});
test('simultaneous edits preserve the losing text as a recoverable version',()=>{
 const key='sf1688-v1',before={notes:{a:'start'}};
 const baseline=C.bootstrap(key,before,{},'seed').patch;
 const left=C.changes(key,before,{notes:{a:'dator'}},baseline,'a').patch;
 const right=C.changes(key,before,{notes:{a:'mobil'}},baseline,'b').patch;
 const merged=C.reconcile(key,C.merge(key,baseline,left),right);
 assert.equal(C.materialize(key,merged.ops).notes.a,'mobil');
 assert.equal(Object.values(merged.recovery)[0].value,'dator');
});
test('an observed later edit needs no conflict copy and retries are idempotent',()=>{
 const baseline=C.bootstrap(SK,{goal:'C'}, {},'a').patch;
 const next=C.changes(SK,{goal:'C'},{goal:'A'},baseline,'b').patch;
 const once=C.reconcile(SK,baseline,next);
 assert.equal(Object.keys(once.recovery).length,0);
 assert.deepEqual(C.reconcile(SK,once.ops,next),once);
});
test('SK1115 drill results travel between devices in the existing document, type by type',()=>{
 const base={goal:'C',drills:{}};
 const desktop=change(SK,base,{...base,drills:{doppler:{forsok:3,ratt:2}}},{},'desktop'),phone=change(SK,base,{...base,drills:{tunnfilm:{forsok:1,ratt:1}}},{},'phone');
 const v=C.materialize(SK,C.merge(SK,desktop,phone));assert.deepEqual(v.drills,{doppler:{forsok:3,ratt:2},tunnfilm:{forsok:1,ratt:1}});
 assert.equal(C.schemas[SK].id,'sk1115');assert.deepEqual(Object.values(C.schemas).map(s=>s.id),['sf1688-compass','sf1688-workshop','sk1115']);
});
test('cloud data from before the drills keeps everything and gets an empty result list',()=>{
 const old=change(SK,{},{goal:'A',tasks:{t:{status:'review'}},checks:{rules:true}},{},'old'),v=C.overlay(SK,{schema:1,timer:{remaining:5}},C.materialize(SK,old));
 assert.deepEqual(v.drills,{});assert.equal(v.goal,'A');assert.equal(v.checks.rules,true);assert.deepEqual(v.timer,{remaining:5});
});
