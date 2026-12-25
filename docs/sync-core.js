/* Field-level study-state replication. No network, DOM, credentials, or SDK dependency. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.StudySyncCore=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
  'use strict';
  const schemas={
    'sf1688-kompass-v1':{id:'sf1688-compass',scalars:['goal','exam','planStart'],maps:['tasks','modules','notes','p2'],arrays:['attempts'],defaults:{exam:'',planStart:'',goal:'E',tasks:{},modules:{},notes:{},p2:{},attempts:[],theme:'system'}},
    'sf1688-v1':{id:'sf1688-workshop',scalars:['diagnosticUnlocked'],maps:['checks','quiz','notes','cards','plan','mockScores','mockAnswers'],arrays:[],defaults:{checks:{},quiz:{},notes:{},cards:{},plan:{},mockScores:{},mockAnswers:{},diagnosticUnlocked:false}},
    'sk1115-fields-waves-v1':{id:'sk1115',scalars:['goal','examDate'],maps:['tasks','sessions','checks','drills'],arrays:['notes','mocks'],defaults:{schema:1,goal:'C',examDate:'2027-01-07',tasks:{},sessions:{},checks:{},drills:{},notes:[],mocks:[],timer:null}}
  };
  const forbidden=new Set(['__proto__','prototype','constructor']);
  const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
  function canonical(v){if(Array.isArray(v))return v.map(canonical);if(record(v)){const out=Object.create(null);Object.keys(v).sort().forEach(k=>out[k]=canonical(v[k]));return out;}return v;}
  const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
  const lexical=(a,b)=>a===b?0:a<b?-1:1;
  const compare=(a,b)=>!a?-1:!b?1:(a.n-b.n)||lexical(String(a.d),String(b.d));
  const token=p=>JSON.stringify(p);
  function validPath(key,p){const s=schemas[key];return s&&Array.isArray(p)&&p.every(x=>typeof x==='string'&&x.length<300&&!forbidden.has(x))&&((p.length===1&&s.scalars.includes(p[0]))||(p.length===2&&(s.maps.includes(p[0])||s.arrays.includes(p[0]))));}
  function validOp(key,id,op){return record(op)&&validPath(key,op.p)&&id===token(op.p)&&record(op.c)&&Number.isSafeInteger(op.c.n)&&op.c.n>=0&&typeof op.c.d==='string'&&op.c.d.length<80&&typeof op.deleted==='boolean'&&(op.deleted||Object.hasOwn(op,'value'))&&(!op.value||JSON.stringify(op.value).length<=250000);}
  function flatten(key,state){const s=schemas[key],out=Object.create(null);if(!s||!record(state))return out;
    for(const field of s.scalars)if(Object.hasOwn(state,field))out[token([field])]=clone(state[field]);
    for(const field of s.maps)if(record(state[field]))for(const [id,v] of Object.entries(state[field]))if(validPath(key,[field,id]))out[token([field,id])]=clone(v);
    for(const field of s.arrays)if(Array.isArray(state[field]))for(const v of state[field])if(record(v)&&v.id!==undefined&&validPath(key,[field,String(v.id)]))out[token([field,String(v.id)])]=clone(v);
    return out;
  }
  function merge(key,...documents){const out=Object.create(null);for(const doc of documents)for(const [id,op] of Object.entries(doc||{})){if(!validOp(key,id,op))continue;if(!out[id]||compare(op.c,out[id].c)>0)out[id]=clone(op);}return out;}
  function maxClock(...documents){let n=0;for(const doc of documents)for(const op of Object.values(doc||{}))if(Number.isSafeInteger(op?.c?.n))n=Math.max(n,op.c.n);return n;}
  function changes(key,before,after,ledger,device,counter=0){const a=flatten(key,before),b=flatten(key,after),patch=Object.create(null);let n=Math.max(counter,maxClock(ledger));
    for(const id of new Set([...Object.keys(a),...Object.keys(b)])){if(equal(a[id],b[id]))continue;const p=JSON.parse(id);const deleted=!Object.hasOwn(b,id);if(p[0]==='diagnosticUnlocked'&&a[id]===true)continue;const c={n:++n,d:device};const op={p,c,base:ledger?.[id]?.c||null,deleted,at:Date.now(),born:ledger?.[id]?.born||c};if(!deleted)op.value=clone(b[id]);patch[id]=op;}
    return {patch,counter:n};
  }
  function bootstrap(key,local,cloud,device,counter=0,preferLocal=false){const values=flatten(key,local),patch=Object.create(null);let n=Math.max(counter,maxClock(cloud));let conflicts=0;
    for(const [id,value] of Object.entries(values)){const existing=cloud?.[id];if(existing){if(!existing.deleted&&equal(existing.value,value))continue;conflicts++;if(!preferLocal)continue;}const c={n:++n,d:device};patch[id]={p:JSON.parse(id),c,deleted:false,value:clone(value),at:Date.now(),born:existing?.born||c};}
    return {patch,counter:n,conflicts};
  }
  function materialize(key,ops,current={}){const s=schemas[key];if(!s)throw Error('Unknown study store');const out={...clone(s.defaults),...clone(current||{})};for(const f of s.scalars)out[f]=clone(s.defaults[f]);for(const f of s.maps)out[f]={};for(const f of s.arrays)out[f]=[];
    const arrays=Object.fromEntries(s.arrays.map(f=>[f,[]]));
    for(const [id,op] of Object.entries(ops||{})){if(!validOp(key,id,op)||op.deleted)continue;const [field,entity]=op.p;if(s.scalars.includes(field))out[field]=clone(op.value);else if(s.arrays.includes(field))arrays[field].push(op);else out[field][entity]=clone(op.value);}
    for(const field of s.arrays)out[field]=arrays[field].sort((a,b)=>compare(a.born||a.c,b.born||b.c)||lexical(token(a.p),token(b.p))).map(op=>clone(op.value));
    return out;
  }
  function overlay(key,current,remote){const s=schemas[key];if(remote===null)return clone(s.defaults);const out={...clone(current||{})};for(const f of [...s.scalars,...s.maps,...s.arrays])out[f]=clone(Object.hasOwn(remote,f)?remote[f]:s.defaults[f]);if(key==='sk1115-fields-waves-v1')out.schema=1;return out;}
  function acknowledge(pending,cloud){const out=Object.create(null);for(const [id,op] of Object.entries(pending||{}))if(!cloud[id]||compare(cloud[id].c,op.c)<0)out[id]=op;return out;}
  // Keep a second version when two devices edited a field without seeing each other.
  function reconcile(key,cloud,pending,recovery={}){const rescued=clone(recovery),ops=merge(key,cloud,pending);
    for(const [id,op] of Object.entries(pending||{})){if(!validOp(key,id,op))continue;const previous=cloud?.[id];if(!previous||equal(previous.c,op.c)||equal(previous.c,op.base)||previous.c.d===op.c.d||equal([previous.deleted,previous.value],[op.deleted,op.value]))continue;
      const loser=compare(previous.c,op.c)>0?op:previous;rescued[loser.c.d+'-'+loser.c.n]={path:clone(loser.p),deleted:loser.deleted,clock:clone(loser.c),at:loser.at||0,...(!loser.deleted?{value:clone(loser.value)}:{})};
    }return {ops,recovery:rescued};
  }
  return {schemas,record,clone,equal,compare,token,validOp,flatten,merge,maxClock,changes,bootstrap,materialize,overlay,acknowledge,reconcile};
});
