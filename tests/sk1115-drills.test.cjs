'use strict';
/* SK1115 drills. Every numeric answer is recomputed another way: from vector sums, integration, simulation or
   the governing equation. The formula printed in the solution is never reused here. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const D=require('../docs/kurser/sk1115/drills.js'),katex=require('../docs/kurser/sk1115/vendor/katex/katex.js');
const SEEDS=Array.from({length:400},(_,i)=>i*7919+1);
const each=(id,fn,seeds=SEEDS)=>{for(const seed of seeds){const q=D.create(id,seed);fn(q.given,Object.fromEntries(q.fields.map(f=>[f.id,f.answer])),q);}};
const near=(a,b,tol=1e-3,note='')=>assert.ok(Math.abs(a-b)<=Math.abs(b)*tol+1e-12,`${note} ${a} ≠ ${b}`);
const texts=q=>[q.prompt,...q.steps,...q.fields.flatMap(f=>[f.label,...(f.options??[]).flatMap(o=>[o.label,o.why])])];

test('all fifteen method sheets have drills and the texts for the overview',()=>{
  const methods=JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/kurser/sk1115/methods.json'),'utf8')).map(m=>m.id);
  assert.deepEqual([...new Set(D.types.map(t=>t.method))].sort(),methods.slice().sort());
  assert.equal(new Set(D.types.map(t=>t.id)).size,D.types.length);
  for(const t of D.types)for(const k of ['title','signal','relation','trap'])assert.ok(t[k]?.length>10,`${t.id} ${k}`);
});

test('the same seed gives the same exercise and different seeds vary it',()=>{
  for(const {id} of D.types){assert.deepEqual(D.create(id,42),D.create(id,42));
    const n=new Set(SEEDS.map(s=>D.create(id,s).prompt)).size;assert.ok(n>=20,`${id}: ${n}`);}
});

test('answers are accepted, wrong ones are not, and every known mistake is explained',()=>{
  let traps=0;
  for(const {id} of D.types)for(const seed of SEEDS){const q=D.create(id,seed),where=`${id} ${seed}`;
    assert.doesNotMatch(texts(q).join(),/undefined|NaN|Infinity|\[object|1e9/,where);
    for(const f of q.fields){
      assert.ok(D.check(f,D.format(f)),`${where} ${f.id}: ${D.format(f)}`);assert.equal(D.diagnose(f,D.format(f)),null);assert.equal(D.check(f,''),false);
      if(f.kind==='choice'){assert.equal(f.options.filter(o=>o.value===f.answer).length,1);
        assert.equal(new Set(f.options.map(o=>o.label)).size,f.options.length,where);
        for(const o of f.options)if(o.value!==f.answer){assert.equal(D.check(f,o.value),false);assert.ok(D.diagnose(f,o.value)?.length>10,`${where} ${f.id} ${o.value} saknar förklaring`);}}
      else{assert.equal(D.check(f,String(f.answer===0?1:f.answer*1.1)),false);
        for(const [wrong,why] of f.traps){traps++;assert.ok(Number.isFinite(wrong)&&why.length>10,`${where} ${f.id}`);
          assert.equal(D.check(f,String(wrong)),false,`${where} ${f.id}: ${wrong}`);assert.ok(D.diagnose(f,String(wrong)),`${where} ${f.id}: ${wrong}`);}}
    }}
  assert.ok(traps>10000);
});

test('three significant digits are enough where the exercise does not ask for more',()=>{
  for(const {id} of D.types)if(!['doppler','ljudniva'].includes(id))for(const seed of SEEDS)for(const f of D.create(id,seed).fields)
    if(f.kind==='num')assert.ok(D.check(f,Number(f.answer.toPrecision(3)).toString()),`${id} ${seed} ${f.id}`);
});

test('every formula renders in KaTeX without errors',()=>{
  const seen=new Set();const render=(s,where)=>{const parts=s.split('$');assert.equal(parts.length%2,1,where+' har udda antal $');
    parts.filter((_,i)=>i%2).forEach(m=>{const shape=m.replace(/\d/g,'0');if(seen.has(shape))return;seen.add(shape);assert.doesNotThrow(()=>katex.renderToString(m.replace(/&lt;/g,'<').replace(/&amp;/g,'&'),{strict:'error'}),`${where}: ${m}`);});};
  for(const t of D.types){render(t.relation,t.id);render(t.signal+t.trap,t.id);for(const seed of SEEDS)for(const s of texts(D.create(t.id,seed)))render(s,`${t.id} ${seed}`);}
  assert.ok(seen.size>200);
});

/* ---------- Fysiken ---------- */
const k=8.99e9,e=1.602e-19,me=9.109e-31,mp=1.673e-27,mu0=4e-7*Math.PI;

test('two charges: vector sum of both contributions',()=>each('faltsumma',(g,a)=>{
  let x=0,y=0;for(const [q,at] of [[g.left,-g.a],[g.right,g.a]]){const dx=-at/100,dy=g.h/100,r=Math.hypot(dx,dy);x+=k*q*1e-9*dx/r**3;y+=k*q*1e-9*dy/r**3;}
  near(a.E,Math.hypot(x,y));const main=Math.abs(x)>Math.abs(y)?(x>0?'+x':'-x'):(y>0?'+y':'-y');assert.equal(a.riktning,main);
}));

test('charged ball: enclosed charge summed shell by shell',()=>{const kinds=new Set();each('laddadklot',(g,a)=>{kinds.add(g.kind);
  let q=0,all=0;const n=400,dr=g.radius/n;for(let i=0;i<n;i++){const r=(i+.5)*dr,shell=g.kind==='ledare'?(i===n-1?1:0):r*r;all+=shell;if(r<g.at)q+=shell;}
  q*=g.total/all;if(g.kind==='ledare'){assert.equal(a.Q,0);assert.equal(a.E,0);assert.equal(q,0);}else{near(a.Q,q,.05);near(a.E,k*a.Q*1e-9/(g.at/100)**2);}
});assert.equal(kinds.size,3);});

test('accelerated charge: step through a uniform field between the points',()=>each('acceleration',(g,a)=>{
  const [q,m]=g.particle==='elektron'?[-e,me]:[e,mp],L=.1,acc=q*-(g.to-g.from)/L/m;assert.ok(acc>0);
  const T=Math.sqrt(2*L/acc),n=2000,dt=T/n;let v=0,x=0;for(let i=0;i<n;i++){v+=acc*dt/2;x+=v*dt;v+=acc*dt/2;}
  near(x,L);near(a.v*1e6,v);near(a.K,m*v*v/2/e);
},SEEDS.slice(0,150)));

test('dielectric: fields between the plates and the work bookkeeping agree',()=>each('dielektrikum',(g,a)=>{
  const before=g.C*g.V/1000;assert.equal(a.modell,g.connected?'V':'Q');near(g.connected?a.V:a.Q,g.connected?g.V:before);
  near(a.Q/a.V/(before/g.V),g.er);near(a.U,a.Q*a.V/2);
  const change=a.U-before*g.V/2;if(!g.connected)assert.ok(change<0);else{const battery=(a.Q-before)*g.V;near(change,battery/2);}
}));

test('battery with branches: node equation solved by bisection',()=>each('inreresistans',(g,a)=>{
  let lo=0,hi=g.emf;for(let i=0;i<60;i++){const V=(lo+hi)/2;(g.emf-V)/(g.inner+g.R1)>V/g.R2+V/g.R3?lo=V:hi=V;}
  near(a.I2,lo/g.R2);near(a.I,lo/g.R2+lo/g.R3);near(a.U,lo+g.R1*a.I);near(g.emf*a.I,a.I**2*(g.inner+g.R1)+lo*lo/g.R2+lo*lo/g.R3);
}));

const rk4=(f,y,h)=>{const add=(p,q,s)=>p.map((v,i)=>v+s*q[i]),k1=f(y),k2=f(add(y,k1,h/2)),k3=f(add(y,k2,h/2)),k4=f(add(y,k3,h));return y.map((v,i)=>v+h/6*(k1[i]+2*k2[i]+2*k3[i]+k4[i]));};
const run=(f,y,T,n)=>{for(let i=0;i<n;i++)y=rk4(f,y,T/n);return y;};

test('RC: integrating the circuit equation reaches the asked voltage at the answered time',()=>{const starts=new Set();each('rcforlopp',(g,a)=>{
  const R=g.kohm*1e3,C=g.uF*1e-6;near(run(([v])=>[(g.Vend-v)/R/C],[g.V0],a.t/1e3,300)[0],g.V,1e-4);near(a.tau/1e3,R*C);assert.ok(a.t>0);starts.add(g.Vend===0?'ur':g.V0?'delvis':'upp');
});assert.equal(starts.size,3);});

test('two wires: Biot-Savart summed along both wires',()=>each('tradar',(g,a)=>{
  const wire=(I,r)=>{let B=0;const n=4000,edge=Math.PI/2;for(let i=0;i<n;i++){const u=-edge+(i+.5)*2*edge/n,z=r*Math.tan(u),dz=r/Math.cos(u)**2*2*edge/n;B+=mu0*I/4/Math.PI*dz*r/(r*r+z*z)**1.5;}return B;};
  /* Ledarna går längs z i x = 0 och x = d. Fältet i y-led har motsatt tecken på var sin sida om en ledare. */
  const By=wire(g.I1,g.x/100)-(g.same?1:-1)*wire(g.I2,(g.d-g.x)/100);near(a.B/1e6,Math.abs(By));
},SEEDS.slice(0,100)));

test('proton in a field: follow the orbit step by step',()=>each('spiralbana',(g,a)=>{
  const v=g.speed*1e5,th=g.angle*Math.PI/180,w=e*g.field/mp,T=a.T/1e6;let far=0,s=[0,0,v*Math.sin(th),0,0];const n=800;
  for(let i=0;i<n;i++){s=rk4(([x,y,vx,vy,z])=>[vx,vy,w*vy,-w*vx,v*Math.cos(th)],s,T/n);far=Math.max(far,Math.hypot(s[0],s[1]));}
  near(far/2,a.r/100,1e-3);assert.ok(Math.hypot(s[0],s[1])<far*1e-3);near(Math.hypot(s[2],s[3]),v*Math.sin(th),1e-6);
},SEEDS.slice(0,150)));

test('coil: flux from vectors, differentiated numerically',()=>each('spole',(g,a)=>{
  const th=g.angle*Math.PI/180,along=[Math.cos(th),0,Math.sin(th)],normal=[0,0,1],dot=along.reduce((s,c,i)=>s+c*normal[i],0);
  const flux=t=>g.N*(g.B1+(g.B2-g.B1)*t/(g.ms/1e3))*g.area*1e-4*dot,h=1e-6;
  near(a.emf/1e3,(flux(.005+h)-flux(.005-h))/2/h,1e-6);near(a.I/1e3*g.ohm,a.emf/1e3);
}));

test('series RLC: integrate the driven circuit over one steady period',()=>each('impedans',(g,a)=>{
  const w=2*Math.PI*g.f,L=g.mH/1e3,C=g.uF/1e6;
  /* Lös LQ'' + RQ' + Q/C = U cos ωt för Q = a cos + b sin ur koefficienterna, utan impedansbegreppet. */
  const p=1/C-L*w*w,r=g.R*w,det=p*p+r*r,qa=g.peak*p/det,qb=g.peak*r/det;let sum=0;const n=720;
  for(let i=0;i<n;i++){const x=2*Math.PI*i/n,q=qa*Math.cos(x)+qb*Math.sin(x),i1=w*(-qa*Math.sin(x)+qb*Math.cos(x)),i2=-w*w*q;assert.ok(Math.abs(L*i2+g.R*i1+q/C-g.peak*Math.cos(x))<1e-6*g.peak);sum+=i1*i1;}
  near(a.I/1e3,Math.sqrt(sum/n),1e-6);near(a.Z*a.I/1e3,g.peak/Math.SQRT2);assert.ok(a.Z>=g.R);
}));

test('RL: integrate the circuit equation from the switch',()=>each('rlforlopp',(g,a)=>{
  const L=g.mH/1e3,I=run(([i])=>[((g.on?g.volt:0)-g.ohm*i)/L],[g.on?0:g.volt/g.ohm],g.time/1e3,300)[0];near(a.I/1e3,I,1e-4);near(a.tau/1e3,L/g.ohm);
}));

test('LC: simulate one period and read the peak current',()=>each('lcsvangning',(g,a)=>{
  const L=g.mH/1e3,C=g.uF/1e6,T=1/a.f;let s=[g.V*C,0],top=0;const n=800;for(let i=0;i<n;i++){s=rk4(([q,i1])=>[i1,-q/L/C],s,T/n);top=Math.max(top,Math.abs(s[1]));}
  near(s[0],g.V*C,1e-3);near(top,a.I/1e3,1e-3);
},SEEDS.slice(0,150)));

test('wave function: measured on the function itself',()=>each('vagfunktion',(g,a)=>{
  const y=(x,t)=>g.A/1000*Math[g.shape](g.k*x+(g.right?-1:1)*g.w*t),x=.123,t=.0456,dt=1e-4;
  near(y(x+a.lambda,t),y(x,t),1e-6);assert.ok(Math.abs(y(x+a.lambda/2,t)+y(x,t))<1e-9);
  const dx=(a.riktning==='hoger'?1:-1)*a.v*dt;assert.ok(Math.abs(y(x+dx,t+dt)-y(x,t))<1e-9);
  let top=0;for(let i=0;i<4000;i++){const tt=i*2*Math.PI/g.w/4000;top=Math.max(top,Math.abs(y(x,tt+1e-7)-y(x,tt-1e-7))/2e-7);}near(a.u,top,1e-3);
},SEEDS.slice(0,150)));

test('pipes and strings: the tones satisfy the end conditions in order',()=>{const kinds=new Set();each('rorresonans',(g,a)=>{kinds.add(g.kind);
  /* Avvikelse från en nod i x=0. Andra änden ska vara buk (cos kL = 0) eller nod (sin kL = 0). Öppet rör: samma villkor för trycket. */
  const end=f=>{const kL=2*Math.PI*f/g.v*g.L;return g.kind==='halv'?Math.cos(kL):Math.sin(kL);},found=[];const step=a.f1/200;
  for(let f=step/2;f<a.f*1.02;f+=step)if(end(f)*end(f+step)<0)found.push(f+step/2);
  near(found[0],a.f1,.01);near(found[g.overtone],a.f,.01);assert.equal(found.length,g.overtone+1);
});assert.equal(kinds.size,3);});

test('sound level: go through intensities',()=>each('ljudniva',(g,a)=>{
  const I1=1e-12*10**(g.level/10),power=I1*4*Math.PI*g.r1**2,I2=power/(4*Math.PI*g.r2**2),level=I=>10*Math.log10(I/1e-12);near(a.far,level(I2),1e-9);near(a.all,level(g.N*I2),1e-9);
}));

test('Doppler: send two wave crests and time their arrival',()=>each('doppler',(g,a)=>{
  const c=340,T=1/g.f,s=g.closer?1:-1,arrive=t=>{const src=g.source?s*g.u*t:0,ear=1000;/* c(τ−t) = avståndet till lyssnaren vid τ */return g.source?t+(ear-src)/c:(ear+c*t)/(c+s*g.u);};
  near(a.f,1/(arrive(T)-arrive(0)),1e-6);assert.equal(a.f>g.f,g.closer);
}));

test('polarizers: project the field vector for many incoming directions',()=>each('polarisatorer',(g,a)=>{
  const axis=d=>[Math.sin(d*Math.PI/180),Math.cos(d*Math.PI/180)],through=(E,n)=>{const c=E[0]*n[0]+E[1]*n[1];return [c*n[0],c*n[1]];},I=E=>E[0]**2+E[1]**2;let two=0,three=0;const n=360;
  for(let i=0;i<n;i++){const E=[Math.sin(i*Math.PI/n),Math.cos(i*Math.PI/n)],b=through(through(E,axis(0)),axis(g.a2));two+=I(b)/n;three+=I(through(b,axis(g.a3)))/n;}
  near(a.I2,g.I0*two,1e-9);near(a.I3,g.I0*three,1e-9);
}));

test('total reflection exactly when Snell has no solution',()=>{const out=new Set();each('totalreflektion',(g,a)=>{
  const inc=g.surface?90-g.shown:g.shown,sine=g.n1*Math.sin(inc*Math.PI/180)/g.n2;assert.equal(a.infall,inc);assert.equal(a.utfall,sine>1?'total':'bryts');
  near(g.n1*Math.sin(a.grans*Math.PI/180),g.n2,1e-9);out.add(a.utfall);if(sine<=1)assert.ok(Math.asin(sine)*180/Math.PI>inc);
});assert.equal(out.size,2);});

test('thin film: scan the reflected intensity for the first extreme',()=>{const cases=new Set();each('tunnfilm',(g,a)=>{
  /* Amplituder ur Fresnel vid vinkelrätt infall. Tecknet på r ger fasvändningen utan minnesregel. */
  const r1=(1-g.film)/(1+g.film),r2=(g.film-g.under)/(g.film+g.under),I=t=>r1*r1+r2*r2+2*r1*r2*Math.cos(4*Math.PI*g.film*t/g.wave);
  assert.equal(a.fas,String((r1<0)+(r2<0)));let t=.05;const better=(p,q)=>g.dark?p<q:p>q;while(!(better(I(t),I(t-.05))&&better(I(t),I(t+.05))))t+=.05;
  assert.ok(Math.abs(t-a.t)<.11,`${t} ${a.t}`);cases.add(a.fas+g.dark);
});assert.equal(cases.size,4);});

test('slits, gratings and round openings: find the feature from interfering waves',()=>{const kinds=new Set();
  const J1=x=>{let s=0;const n=400;for(let i=0;i<n;i++){const u=(i+.5)*Math.PI/n;s+=Math.cos(u-x*Math.sin(u))/n;}return s;};
  let lo=3,hi=4.5;for(let i=0;i<50;i++){const m=(lo+hi)/2;J1(m)>0?lo=m:hi=m;}const airy=lo/Math.PI;near(airy,1.22,1e-3);
  each('spaltval',(g,a)=>{kinds.add(g.kind);const lam=g.wave*1e-9;assert.equal(a.modell,g.kind);
    if(g.kind==='rund'){near(a.y/1e3,airy*lam/(g.size/1e3)*g.L,2e-3);return;}
    const y=a.y/(g.kind==='gitter'?100:1000),sine=y/Math.hypot(y,g.L),phase=d=>2*Math.PI*d*sine/lam;
    if(g.kind==='enkel'){const w=g.size/1e3;let re=0,im=0;const n=400;for(let i=0;i<n;i++){const p=phase((i+.5)/n*w);re+=Math.cos(p)/n;im+=Math.sin(p)/n;}assert.ok(Math.hypot(re,im)<1e-3);near(phase(w)/2/Math.PI,g.m,1e-3);}
    else{const d=g.kind==='gitter'?1e-3/g.size:g.size/1e3;near(phase(d)/2/Math.PI,g.m,1e-3);assert.ok(Math.cos(phase(d))>.9999);}
  });assert.equal(kinds.size,4);});

test('grating orders: count the angles that exist',()=>each('gitterordning',(g,a)=>{
  let n=0,top=0;for(let m=-60;m<=60;m++)if(Math.abs(m)*g.wave*g.lines<=1e6){n++;top=Math.max(top,m);}assert.equal(a.antal,n);assert.equal(a.top,top);
  assert.notEqual(1e6%(g.wave*g.lines),0,'no order at exactly 90°');
}));

test('two lenses: ray matrices give the same image',()=>{const kinds=new Set();each('tvalinser',(g,a)=>{
  const mul=(A,B)=>A.map(r=>B[0].map((_,j)=>r[0]*B[0][j]+r[1]*B[1][j])),gap=d=>[[1,d],[0,1]],lens=f=>[[1,0],[-1/f,1]];
  const M=mul(gap(a.b2),mul(lens(g.f2),mul(gap(g.d),mul(lens(g.f1),gap(g.s1)))));assert.ok(Math.abs(M[0][1])<1e-6*(Math.abs(a.b2)+g.s1)*50,`B=${M[0][1]}`);near(M[0][0],a.M,1e-6);
  const first=mul(gap(a.b1),mul(lens(g.f1),gap(g.s1)));assert.ok(Math.abs(first[0][1])<1e-6);kinds.add(`${g.f2>0}${a.b2>0}${g.d>a.b1}`);
});assert.ok(kinds.size>=5);});
