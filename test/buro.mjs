// node buro.mjs dok <b>  -> /tmp/h_<b>.json (geçmiş sorgular) ; node buro.mjs calis <b> -> /tmp/r_<b>.json
import fs from 'node:fs';
import { motorKur } from './motor.mjs';
const [,,is,B,sh]=process.argv;const {ctx,vm}=await motorKur();
Object.assign(ctx,{__is:is,__B:B,__sh:sh,__oku:f=>JSON.parse(fs.readFileSync(f,'utf8')),__yaz:(f,x)=>fs.writeFileSync(f,JSON.stringify(x)),__log:(...a)=>console.log(B,...a)});
await vm.runInContext(`(async()=>{
 const gun=s=>Math.round(Date.parse(s)/864e5),HAF=gun('2026-12-15'),YIL=gun('2026-03-01');
 const lo=(u,a)=>u>1.01&&a>1.01?lgt(guc2(u,a)[0]):NaN;
 const kisa=X=>{const Y={n:X.n,O:X.O,P:X.P,S:X.S,team:X.team,W:X.W,dt:X.dt,useT:X.useT};if(Array.isArray(X.ligDizi))Y.ligDizi=X.ligDizi;return Y};
 let XA,XK,PA=null,PK=null; // V3/Klasik havuzları; PA/PK: 2.5'li havuz
 let cift=[]; // [gün,takım,S4,o,k,lac,lkp]
 if(__B==='b'){await ligYukle();D.ligDizi=ligDizi(D);XA=kisa(D);await v25Yukle();const L=lg25(D);PA=XA;PA.L=L;
  D2=await loadDB(DB2,DN2,N2);XK=kisa(D2);EK=[];const Q=await oaYukle();const P=[0,1,2].map(q=>Float32Array.from(Q.KK[q],v=>Math.round(v*100)/100));
  PK={n:Q.n,O:P,S:Q.S,team:Q.team,dt:Q.dt,L:Q.L25};
  for(let i=0;i<Q.n;i++)if(Q.dt[i]>=YIL&&Q.dt[i]<HAF)cift.push([Q.dt[i],Q.team[i],[...Q.S.slice(4*i,4*i+4)],[0,1,2].map(q=>+Q.OO[q][i].toFixed(2)),[0,1,2].map(q=>+Q.KK[q][i].toFixed(2)),Q.L25[i],Q.L25[i]])}
 else if(__B==='i'){D4=await loadDB(DB4,DN4,N4);D3=await loadDB(DB3,DN3,N3);XA=kisa(D4);XK=kisa(D3);const M=new Map();
  for(let i=0;i<D3.n;i++)if(D3.dt[i]>=YIL)M.set(D3.dt[i]+'|'+D3.team[i]+'|'+D3.S.slice(4*i,4*i+4).join('-'),i);
  for(let i=0;i<D4.n;i++)if(D4.dt[i]>=YIL&&D4.dt[i]<HAF){const j=M.get(D4.dt[i]+'|'+D4.team[i]+'|'+D4.S.slice(4*i,4*i+4).join('-'));if(j!=null)cift.push([D4.dt[i],D4.team[i],[...D4.S.slice(4*i,4*i+4)],[0,1,2].map(q=>+D4.O[q][i].toFixed(2)),[0,1,2].map(q=>+D3.O[q][i].toFixed(2)),null,null])}}
 else{const R=await buroYukle(__B),{A,S0,TEAM,tm0,n,fl,ia,ik}=R.RAW;XA=kisa(R.D);XK=kisa(R.D2);const v=(q,i)=>A[q][i]/100;
  if(fl&1){XA.L=Float64Array.from(ia,i=>lo(v(9,i),v(10,i)));XK.L=Float64Array.from(ik,i=>lo(v(11,i),v(12,i)));if(XA.L.some(x=>x===x))PA=XA;if(XK.L.some(x=>x===x))PK=XK}
  for(let i=0;i<n;i++)if(A[6][i]>=YIL&&A[6][i]<HAF&&[0,1,2,3,4,5].every(q=>A[q][i]>100))cift.push([A[6][i],TEAM[tm0[i]],[...S0.slice(4*i,4*i+4)],[v(0,i),v(1,i),v(2,i)],[v(3,i),v(4,i),v(5,i)],fl&1?lo(v(9,i),v(10,i)):null,fl&1?lo(v(11,i),v(12,i)):null])}
 const T=X=>{let a=1e9,b=0;for(const t of X.dt)if(t){if(t<a)a=t;if(t>b)b=t}return new Date(a*864e5).toISOString().slice(0,10)+'..'+new Date(b*864e5).toISOString().slice(0,10)};
 __log('acilis',XA.n,T(XA),'kapanis',XK.n,T(XK),'2.5 ac',PA?PA.L.reduce((s,x)=>s+(x===x),0):0,'2.5 kp',PK?PK.L.reduce((s,x)=>s+(x===x),0):0,'yil cift',cift.length);
 if(__is==='dok'){__yaz('/tmp/h_'+__B+'.json',cift);return}
 const kes=(X,cut)=>{const O0=Float32Array.from(X.O[0]);for(let i=0;i<X.n;i++)if(X.dt[i]>=cut||!X.dt[i])O0[i]=NaN;return{...X,O:[O0,X.O[1],X.O[2]]}};
 const hazir=(X,plus)=>{const H=v4Hazirla(X);const ix=[];for(let i=0;i<X.n;i++)if(H.gecerli[i]&&(!plus||X.L[i]===X.L[i]))ix.push(i);
  const m=ix.length,a=new Float64Array(m),b=new Float64Array(m),z=new Float64Array(m),l=new Float64Array(m),ev=new Uint8Array(m),S=X.S,G=[0,0,0];
  ix.forEach((i,j)=>{a[j]=H.a1[i];b[j]=H.a2[i];z[j]=H.z[i];if(plus)l[j]=X.L[i];const h=hfNo(S,i),s=S[4*i+2]+S[4*i+3]>=6;ev[j]=(h===6)|(h===2)<<1|s<<2;for(let q=0;q<3;q++)G[q]+=ev[j]>>q&1});
  return{X,H,ix,m,a,b,z,l,ev,G:G.map(g=>g/m),c:plus?sk25(X,H.a1,H.a2,X.L,H.gecerli):0,plus,d:new Float64Array(m),w:new Float64Array(m)}};
 const v3=(T,o,ql)=>{const p=guc(...o),q1=Math.log(p[0]/p[1]),q2=Math.log(p[2]/p[1]),{m,a,b,l,d,w,z,ev,ix,X}=T;
  for(let j=0;j<m;j++){const x=a[j]-q1,y=b[j]-q2;let v=x*x+y*y;if(T.plus){const e=(l[j]-ql)*T.c;v+=e*e}d[j]=v}
  const sg=Math.max(V4.SIGMA_CARPANI*Math.sqrt(kKucuk(d,Math.min(1500,m))),V4.SIGMA_TABAN),s2=2*sg*sg;let sw=0,sq=0;const t=[0,0,0];
  for(let j=0;j<m;j++){const x=Math.exp(-d[j]/s2)*z[j];w[j]=-x;sw+=x;sq+=x*x;const e=ev[j];if(e){if(e&1)t[0]+=x;if(e&2)t[1]+=x;if(e&4)t[2]+=x}}
  const es=kKucuk(w,Math.min(400,m)),c=[];for(let j=0;j<m;j++)if(w[j]<=es)c.push(j);
  c.sort((x,y)=>w[x]-w[y]||z[y]-z[x]||ix[y]-ix[x]);const ne=sw*sw/sq;
  return{p:t.map((v,q)=>(v/sw*ne+30*T.G[q])/(ne+30)),liste:tekil(X,c.map(j=>ix[j]),20)}};
 const say=(X,L,s)=>{const S=X.S,c=[0,0,0],iy={},ms={};for(const i of L){const h=hfNo(S,i);c[0]+=h===6;c[1]+=h===2;c[2]+=S[4*i+2]+S[4*i+3]>=6;const a=S[4*i]+'-'+S[4*i+1],b=S[4*i+2]+'-'+S[4*i+3];iy[a]=(iy[a]||0)+1;ms[b]=(ms[b]||0)+1}
  const sr=(o,k)=>1+Object.entries(o).sort((x,y)=>y[1]-x[1]).map(x=>x[0]).indexOf(k);return[...c,L.length,sr(iy,s[0]+'-'+s[1]),sr(ms,s[2]+'-'+s[3])]};
 const Q=__oku('/tmp/q.json'),out={};let kont=0;
 for(const [ad,cut,qs] of [['yil',YIL,Q.yil[__B]||{}]]){const R=out[ad]={};
  const HV={ac:hazir(kes(XA,cut),false),kp:hazir(kes(XK,cut),false)};HV.acP=PA?hazir(kes(PA,cut),true):null;HV.kpP=PK?hazir(kes(PK,cut),true):null;
  if(!kont++){const e=Object.entries(qs)[0];if(e){const X=HV.ac.X,o=e[1].ac,r=v4Hesapla(X,...o),y=v3(HV.ac,o);__log('dogrulama',['t21','t12','alti'].map(k=>yumusat(r.oran[k],r.ne,r.genel[k]).toFixed(5)).join(),y.p.map(v=>v.toFixed(5)).join(),String(r.liste)===String(y.liste))}}
  __log(ad,Object.keys(qs).length,'havuz',HV.ac.m,HV.kp.m,HV.acP&&HV.acP.m,HV.kpP&&HV.kpP.m);
  for(const [id,x] of Object.entries(qs).filter((_,j)=>__sh==null||j%4===+__sh)){const z=R[id]={};for(const f of['ac','kp']){const o=x[f];if(!o)continue;const T=HV[f],X=T.X;
    const k=v2Hesapla(X,...o);z[f+'K']=[null,say(X,k.liste,x.s)];const r=v3(T,o);z[f+'3']=[r.p,say(X,r.liste,x.s)];
    const l=x['l'+f],P=HV[f+'P'];if(P&&P.m>20000&&l!=null&&l===l){const u=v3(P,o,l);z[f+'P']=[u.p,say(P.X,u.liste,x.s)]}}}
  __yaz('/tmp/r_'+__B+(__sh??'')+'.json',out);__log(ad,'bitti')}
})()`,ctx);
