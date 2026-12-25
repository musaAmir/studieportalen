'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../docs/kurser/is1500/drills.js');

const SEEDS=Array.from({length:400},(_,i)=>i*7919+1);
const each=(id,fn)=>{for(const seed of SEEDS){const q=D.create(id,seed);fn(q.given,Object.fromEntries(q.fields.map(f=>[f.id,f.answer])),q);}};

test('every module has at least one exercise type',()=>{
  assert.deepEqual([...new Set(D.types.map(t=>t.module))],['c-asm','io','logik','processor','minne','parallell']);
});

test('the same seed gives the same exercise and different seeds vary it',()=>{
  for(const {id} of D.types){
    assert.deepEqual(D.create(id,42),D.create(id,42));
    const prompts=new Set(SEEDS.map(s=>{const q=D.create(id,s);return q.prompt+q.fields.map(f=>f.label);}));
    assert.ok(prompts.size>=20,`${id}: ${prompts.size} varianter`);
  }
});

test('every generated answer is accepted by the marker and a wrong one is not',()=>{
  for(const {id} of D.types)for(const seed of SEEDS){
    const q=D.create(id,seed);
    assert.ok(q.fields.length>0&&q.steps.length>0&&q.idea&&q.prompt);
    assert.doesNotMatch(q.prompt+q.idea+q.steps.join(),/undefined|NaN|\[object/,`${id} ${seed}`);
    for(const f of q.fields){
      assert.ok(D.check(f,D.format(f)),`${id} ${seed} ${f.id}: ${D.format(f)}`);
      const wrong=f.kind==='choice'?f.options.find(o=>o.value!==f.answer).value:D.format({...f,answer:f.kind==='num'?f.answer*1.1:f.answer+1});
      assert.equal(D.check(f,wrong),false,`${id} ${seed} ${f.id}: ${wrong}`);
      assert.equal(D.check(f,''),false);
    }
  }
});

test('marker reads the ways a student writes numbers',()=>{
  const ok=(kind,answer,...raw)=>raw.forEach(r=>assert.equal(D.check({kind,answer},r),true,`${kind} ${answer} ${r}`));
  const no=(kind,answer,...raw)=>raw.forEach(r=>assert.equal(D.check({kind,answer},r),false,`${kind} ${answer} ${r}`));
  ok('int',-3,'-3','−3',' -3 ');ok('int',30000,'30 000','30\u00a0000','0x7530');no('int',10,'0x','abc','1e1','10,5');
  ok('hex',0xfd,'0xFD','fd','0x000000fd','00 FD');no('hex',0xfd,'253','0xFFFFFFFD','FG');
  ok('bin',5,'00000101','0b101','0000 0101');no('bin',5,'5','0x5','102');
  ok('num',5300,'5300','5,3e3','5,3·10^3','5.3*10^3','5 260');no('num',5300,'5,3','5,3·10','5100','x10^3');ok('num',-2e-7,'−2,0·10^−7','-2e-7');ok('num',0,'0','0,0');no('num',0,'0,1','');
  ok('dec',2.5,'2,5','2.5','2,50');ok('dec',3.0769,'3,08','3.077');no('dec',3.0769,'3','3,1');
});

test("two's complement matches the typed-array conversion",()=>each('tvakomplement',(g,a)=>{
  assert.ok(g.n>=-128&&g.n<=127&&g.n!==0);
  assert.equal(a.bin,new Uint8Array([g.n])[0]);assert.equal(a.hex,a.bin);assert.equal(a.ext,new Uint32Array([g.n])[0]);
}));

test('memory loads are little-endian with the right extension',()=>each('minneslasning',(g,a)=>{
  const v=new DataView(Uint8Array.from(g.bytes).buffer);
  assert.equal(a.lb,v.getInt8(g.k));assert.equal(a.lbu,v.getUint8(g.k));assert.equal(a.lw,v.getUint32(0,true));
}));

test('pointer arithmetic steps by four bytes',()=>each('pekare',(g,a)=>{
  assert.ok(g.i+g.back>=0&&g.i+g.fwd<g.values.length);
  assert.equal(a.v1,g.values[g.i+g.back]);assert.equal(a.v2,g.values[g.i+g.fwd]);assert.equal(a.adr,g.base+4*(g.i+g.fwd));
}));

test('RV32I encoder matches known machine code',()=>{
  assert.equal(D.encode({op:'addi',rd:5,rs1:6,imm:-3}),0xffd30293);
  assert.equal(D.encode({op:'add',rd:6,rs1:5,rs2:7}),0x00728333);
  assert.equal(D.encode({op:'sub',rd:6,rs1:5,rs2:7}),0x40728333);
  assert.equal(D.encode({op:'lw',rd:5,rs1:10,imm:12}),0x00c52283);
  assert.equal(D.encode({op:'sw',rs2:5,rs1:2,imm:8}),0x00512423);
  assert.equal(D.encode({op:'sw',rs2:8,rs1:2,imm:-4}),0xfe812e23);
});

test('machine code exercise decodes back to its instruction',()=>each('maskinkod',(g,a)=>{
  const w=a.word,bits=(hi,lo)=>Math.floor(w/2**lo)%2**(hi-lo+1),s12=x=>x>=2048?x-4096:x,i=g.ins;
  const op={0x13:'addi',0x33:bits(31,25)===32?'sub':'add',0x03:'lw',0x23:'sw'}[bits(6,0)];
  assert.equal(op,i.op);assert.equal(bits(19,15),i.rs1);
  if(op!=='sw')assert.equal(bits(11,7),i.rd);
  if(op==='add'||op==='sub'||op==='sw')assert.equal(bits(24,20),i.rs2);
  if(op==='addi'||op==='lw')assert.equal(s12(bits(31,20)),i.imm);
  if(op==='sw')assert.equal(s12(bits(31,25)*32+bits(11,7)),i.imm);
}));

test('timer TOP gives exactly the wanted period',()=>each('timer',(g,a)=>{
  assert.equal((a.top+1)*g.prescale*1000,g.hz*g.ms);
  assert.equal(a.high*65536+a.low,a.top);assert.ok(a.low<65536&&a.high<65536);
}));

test('bit masks match a bit-by-bit calculation',()=>each('bitmask',(g,a)=>{
  const bit=(x,i)=>Math.floor(x/2**i)%2;
  for(let i=0;i<8;i++){
    assert.equal(bit(a.set,i),i===g.on?1:bit(g.reg,i));
    assert.equal(bit(a.clear,i),i===g.off?0:bit(g.reg,i));
  }
  assert.equal(a.field,bit(g.reg,g.lo)+2*bit(g.reg,g.lo+1)+4*bit(g.reg,g.lo+2));
  assert.equal(bit(g.reg,g.on),0);assert.equal(bit(g.reg,g.off),1);
}));

test('truth table answer matches the printed expression',()=>each('sanningstabell',(g,a)=>{
  const js=g.expr.replaceAll('¬','!').replaceAll('∧','&&').replaceAll('∨','||').replaceAll('⊕','!=');
  const f=Function('A','B','C',`return ${js}`);
  let out='';for(let r=0;r<8;r++)out+=f(!!(r&4),!!(r&2),!!(r&1))?1:0;
  assert.equal(a.y,parseInt(out,2));assert.ok(a.y!==0&&a.y!==255);
}));

test('flip-flops all sample the values from before the edge',()=>each('vippor',(g,a)=>{
  const js=s=>Function('X','Q1','Q0','return Number('+s.replaceAll('¬','!').replaceAll('∧','&&').replaceAll('∨','||').replaceAll('⊕','!=')+')');
  const d1=js(g.d1),d0=js(g.d0);let [q1,q0]=g.start;
  g.input.forEach((x,i)=>{const next=[d1(x,q1,q0),d0(x,q1,q0)];[q1,q0]=next;assert.equal(a['q'+i],q1*2+q0);});
}));

test('pipeline stalls match hand-worked programs',()=>{
  const lw=(rd,rs1)=>({op:'lw',rd,src:[rs1]}),add=(rd,a,b)=>({op:'add',rd,src:[a,b]});
  assert.deepEqual(D.pipeline([lw(5,10),add(6,5,7)]),{forward:1,plain:2});
  assert.deepEqual(D.pipeline([add(5,10,11),add(6,5,7)]),{forward:0,plain:2});
  assert.deepEqual(D.pipeline([lw(5,10),add(8,9,7),add(6,5,7)]),{forward:0,plain:1});
  assert.deepEqual(D.pipeline([lw(5,10),lw(6,5),add(7,6,5)]),{forward:2,plain:4});
  assert.deepEqual(D.pipeline([add(5,1,2),add(5,3,4),add(6,5,7)]),{forward:0,plain:2});
});

test('pipeline exercise totals the cycles',()=>each('pipeline',(g,a,q)=>{
  const p=D.pipeline(g.program);
  assert.equal(a.fwd,p.forward);assert.equal(a.cycles,g.program.length+4+p.forward);assert.equal(a.plain,p.plain);
  assert.ok(p.plain>0);assert.match(q.steps[1],new RegExp(`\\b${p.forward} stall\\.$`));
}));

test('cache fields put the address back together',()=>each('cachefalt',(g,a)=>{
  const sets=g.size/g.block/g.ways;
  assert.equal(2**a.offbits,g.block);assert.equal(2**a.idxbits,sets);assert.equal(a.tagbits,32-a.offbits-a.idxbits);
  assert.equal(a.index,Math.floor(g.addr/g.block)%sets);
  assert.equal(a.tag,Math.floor(g.addr/g.block/sets));
}));

test('cache trace matches hand-worked sequences',()=>{
  const hits=o=>D.cacheTrace(o).map(x=>x.hit);
  assert.deepEqual(hits({size:64,block:16,ways:1,addrs:[0,4,0x40,0]}),[false,true,false,false]);
  assert.deepEqual(hits({size:64,block:16,ways:2,addrs:[0,4,0x40,0]}),[false,true,false,true]);
  assert.deepEqual(hits({size:64,block:16,ways:2,addrs:[0,0x40,0,0x80,0x40,0]}),[false,false,true,false,false,false]);
});

test('cache trace exercise agrees with an independent LRU model',()=>each('cachespar',(g,a)=>{
  const sets=g.size/g.block/g.ways,lru=Array.from({length:sets},()=>[]);
  let hits=0;
  g.addrs.forEach((x,i)=>{const b=Math.floor(x/g.block),s=lru[b%sets],at=s.indexOf(b);
    assert.equal(a['a'+i],at>=0?'hit':'miss');if(at>=0){s.splice(at,1);hits++;}s.push(b);if(s.length>g.ways)s.shift();});
  assert.ok(hits>0&&hits<g.addrs.length);
}));

test('virtual address translation keeps the offset',()=>each('virtuell',(g,a)=>{
  assert.equal(a.vpn*g.page+a.off,g.va);assert.ok(a.off<g.page);
  assert.equal(a.pa,g.table.find(r=>r.vpn===a.vpn).ppn*g.page+a.off);
}));

test('Amdahl numbers follow from the serial and parallel time',()=>each('amdahl',(g,a)=>{
  const serial=g.total*(100-g.percent)/100,t=serial+(g.total-serial)/g.cores;
  assert.ok(Math.abs(a.time-t)<1e-9);assert.ok(Math.abs(a.speedup-g.total/t)<1e-9);assert.ok(Math.abs(a.max-g.total/serial)<1e-9);
}));

test('mixed practice prefers types that have been solved least and avoids repeats',()=>{
  const all=D.types.map(t=>t.id),stats=Object.fromEntries(all.map(id=>[id,{forsok:5,ratt:5}]));
  stats.timer={forsok:3,ratt:0};stats.pipeline={forsok:0,ratt:0};
  for(const seed of SEEDS){
    assert.ok(['timer','pipeline'].includes(D.pickMixed(stats,seed)));
    assert.equal(D.pickMixed(stats,seed,'timer'),'pipeline');
  }
  assert.ok(new Set(SEEDS.map(s=>D.pickMixed({},s))).size===all.length);
});

/* ---------- Typerna från december 2026: format, tid och minne ---------- */
test('every known mistake is marked wrong and explained, and every type names a pitfall',()=>{
  let traps=0;
  for(const {id,trap} of D.types){assert.ok(trap?.length>20,id);
    for(const seed of SEEDS)for(const f of D.create(id,seed).fields){
      assert.equal(D.diagnose(f,D.format(f)),null);
      for(const [wrong,why] of f.traps??[]){traps++;assert.ok(Number.isFinite(wrong)&&why.length>10,`${id} ${f.id}`);
        /* Hex och binärt kan inte skriva negativa tal, så de felsvaren går inte att mata in. */
        if(wrong<0&&f.kind==='hex')assert.fail(`${id} ${f.id}: negativt felsvar`);
        const raw=f.kind==='hex'?'0x'+wrong.toString(16):String(wrong);
        assert.equal(D.check(f,raw),false,`${id} ${seed} ${f.id}: ${raw}`);assert.ok(D.diagnose(f,raw),`${id} ${seed} ${f.id}: ${raw}`);}
    }}
  assert.ok(traps>10000);
});

test('branch and jump encoder matches words assembled by LLVM',()=>{
  assert.equal(D.encode({op:'beq',rs1:5,rs2:6,imm:8}),0x00628463);
  assert.equal(D.encode({op:'bne',rs1:10,rs2:0,imm:-4}),0xfe051ee3);
  assert.equal(D.encode({op:'jal',rd:1,imm:16}),0x010000ef);
  assert.equal(D.encode({op:'jal',rd:0,imm:-8}),0xff9ff06f);
  assert.equal(D.encode({op:'sw',rs2:8,rs1:2,imm:-4}),0xfe812e23);
});

test('decoding exercise agrees with a separate bit-string decoder',()=>each('avkodning',(g,a)=>{
  const b=g.word.toString(2).padStart(32,'0'),f=(hi,lo)=>b.slice(31-hi,32-lo),s=t=>parseInt(t,2)-(t[0]==='1'?2**t.length:0);
  const op={'0010011':'addi','0000011':'lw','0100011':'sw','0110011':f(31,25)==='0100000'?'sub':'add'}[f(6,0)];
  assert.equal(a.op,op);assert.equal(a.rs1,parseInt(f(19,15),2));
  assert.equal(a.imm,op==='sw'?s(f(31,25)+f(11,7)):op==='addi'||op==='lw'?s(f(31,20)):0);
}));

test('branch exercise decodes back to its target address',()=>each('hoppformat',(g,a)=>{
  const b=a.word.toString(2).padStart(32,'0'),f=(hi,lo)=>b.slice(31-hi,32-lo),s=t=>parseInt(t,2)-(t[0]==='1'?2**t.length:0);
  const jump=f(6,0)==='1101111';assert.equal(jump,g.ins.op==='jal');if(!jump){assert.equal(f(6,0),'1100011');assert.equal(parseInt(f(19,15),2),g.ins.rs1);assert.equal(parseInt(f(24,20),2),g.ins.rs2);assert.equal(f(14,12),g.ins.op==='beq'?'000':'001');}
  const offset=jump?s(f(31,31)+f(19,12)+f(20,20)+f(30,21)+'0'):s(f(31,31)+f(7,7)+f(30,25)+f(11,8)+'0');
  assert.equal(offset,a.offset);assert.equal(g.pc+offset,g.target);assert.equal(Math.abs(offset%4),0);
}));

test('lui and addi rebuild the constant with 32-bit arithmetic',()=>{let minus=0;each('konstant',(g,a)=>{
  assert.ok(a.low>=-2048&&a.low<=2047&&a.high<2**20);assert.equal(((a.high<<12)+a.low)|0,g.value|0);if(a.low<0)minus++;
});assert.ok(minus>100&&minus<390);});

test('stack exercise matches running the prologues one by one',()=>each('stacken',(g,a)=>{
  let sp=g.start,lowest=sp;for(let i=0;i<g.depth;i++){sp-=g.frame;lowest=sp;}
  assert.equal(a.sp,lowest);assert.equal(a.ra,lowest+g.save);assert.equal(a.used,g.start-lowest);assert.equal(a.sp%16,0);assert.ok(a.ra<lowest+g.frame);
}));

test('clock period lets the slowest signal settle, and hold uses the fastest',()=>each('klockfrekvens',(g,a)=>{
  const at=p=>p.reduce((t,x)=>t+g.gate[x],g.clockToQ),slow=Math.max(at(g.long),at(g.short)),fast=Math.min(at(g.long),at(g.short));
  assert.ok(slow+g.setup<=a.period&&slow+g.setup>a.period-1);assert.ok(Math.abs(a.freq*a.period/1e6-1)<1e-12);
  assert.equal(a.hold,fast<g.hold?'nej':'ja');assert.ok(at(g.long)>at(g.short));
}));

test('CPI and time match counting every instruction',()=>each('prestanda',(g,a)=>{
  const n=g.millions*1e6,loads=n*g.loads/100,branches=n*g.branches/100,cycles=n+loads*g.used/100+branches*g.taken/100*g.flush;
  assert.ok(Math.abs(cycles/n-a.cpi)<1e-9);assert.ok(Math.abs(cycles/(g.ghz*1e9)*1e3-a.time)<1e-6);
}));

test('AMAT and CPI match counting accesses for 10 000 instructions',()=>each('amat',(g,a)=>{
  const n=1e4,data=n*g.memory/100,dataMisses=data*g.dataMiss/100,codeMisses=n*g.codeMiss/100;
  assert.ok(Math.abs((data*g.hit+dataMisses*g.penalty)/data-a.amat)<1e-9);
  assert.ok(Math.abs((n*g.base+(codeMisses+dataMisses)*g.penalty)/n-a.cpi)<1e-9);
}));

test('array loop misses match a simulated direct-mapped cache',()=>{const kinds=new Set();each('cacheloop',(g,a)=>{
  const rows=new Map(),pass=()=>{let miss=0,all=0;for(let i=0;i<g.count;i+=g.stride){const b=Math.floor(i*4/g.blockSize),row=b%(g.cache/g.blockSize);all++;if(rows.get(row)!==b){miss++;rows.set(row,b);}}return [miss,all];};
  const [first,all]=pass(),[second]=pass();
  assert.equal(a.first,first);assert.equal(a.second,second);assert.ok(Math.abs(a.rate-100*(all-first)/all)<1e-9);kinds.add(`${g.stride>1}${second>0}`);
});assert.equal(kinds.size,4);});

test('mixing up add and sub points to funct7, since their opcode and funct3 are the same',()=>{
  const seen=new Set();
  for(let seed=1;seed<200;seed++){const field=D.create('avkodning',seed).fields[0];if(!['add','sub'].includes(field.answer))continue;
    seen.add(field.answer);assert.match(field.options.find(o=>o.value===(field.answer==='add'?'sub':'add')).why,/funct7/);}
  assert.equal(seen.size,2);
});
