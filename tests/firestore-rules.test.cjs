const {test,after}=require('node:test');
const {readFileSync}=require('node:fs');
const {createRequire}=require('node:module');
const runtime=createRequire(process.env.STUDY_TEST_RUNTIME+'/package.json');
const {initializeTestEnvironment,assertSucceeds,assertFails}=runtime('@firebase/rules-unit-testing');
const {doc,setDoc,getDoc,updateDoc,deleteDoc,serverTimestamp}=runtime('firebase/firestore');
let env;
const setup=async()=>env??=await initializeTestEnvironment({projectId:'demo-studieportalen',firestore:{rules:readFileSync('firebase/firestore.rules','utf8')}});
const payload=()=>({schema:1,ops:{},recovery:{},updatedAt:serverTimestamp()});
const ref=(db,uid='alice',store='sk1115')=>doc(db,'users',uid,'study',store);
after(async()=>{if(env)await env.cleanup()});
test('owner can create, read, update and delete their own study ledger',async()=>{
 const e=await setup(),db=e.authenticatedContext('alice').firestore();
 await assertSucceeds(setDoc(ref(db),payload()));await assertSucceeds(getDoc(ref(db)));
 await assertSucceeds(updateDoc(ref(db),{ops:{one:{value:true}},updatedAt:serverTimestamp()}));
 await assertSucceeds(deleteDoc(ref(db)));
});
test('a different user and an unauthenticated visitor cannot read or write private progress',async()=>{
 const e=await setup();for(const db of [e.authenticatedContext('bob').firestore(),e.unauthenticatedContext().firestore()]){
  await assertFails(getDoc(ref(db)));await assertFails(setDoc(ref(db),payload()));await assertFails(deleteDoc(ref(db)));
 }
});
test('create and update both enforce schema, required fields, types, server timestamps and no extra roles',async()=>{
 const e=await setup(),db=e.authenticatedContext('alice').firestore();
 for(const patch of [{schema:2},{ops:'wrong'},{recovery:[]},{updatedAt:new Date(0)},{role:'admin'}]){
  await assertFails(setDoc(ref(db),{...payload(),...patch}));
  await assertSucceeds(setDoc(ref(db),payload()));
  await assertFails(updateDoc(ref(db),{...patch,updatedAt:patch.updatedAt||serverTimestamp()}));
 }
 const missing=payload();delete missing.recovery;await assertFails(setDoc(ref(db),missing));
 await assertFails(setDoc(ref(db,'alice','unknown-store'),payload()));
 await assertFails(setDoc(doc(db,'users','alice'),{role:'admin'}));
});
