import fs from 'node:fs';import { motorKur } from './motor.mjs';
const {ctx,vm}=await motorKur();Object.assign(ctx,{__yaz:(f,x)=>fs.writeFileSync(f,JSON.stringify(x)),__log:(...a)=>console.log(...a)});
await vm.runInContext(`(async()=>{
 const gun=s=>Math.round(Date.parse(s)/864e5),YIL=gun('2025-08-01');
 const lo=(u,a)=>u>1.01&&a>1.01?lgt(guc2(u,a)[0]):NaN;
 const kisa=X=>{const Y={n:X.n,O:X.O,P:X.P,S:X.S,team:X.team,W:X.W,dt:X.dt,useT:X.useT};if(Array.isArray(X.ligDizi))Y.ligDizi=X.ligDizi;return Y};
 const I4=await loadDB(DB4,DN4,N4),XI=kisa(I4);
 const R=await buroYukle('f'),{A,S0,TEAM,tm0,n,fl,ia}=R.RAW,XF=kisa(R.D);XF.L=Float64Array.from(ia,i=>lo(A[9][i]/100,A[10][i]/100));
 const fb=(await buroYukle('p').catch(()=>null));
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

 const pr=o=>{const i=o.map(v=>1/v),t=i[0]+i[1]+i[2];return i.map(v=>v/t)};
 const M=new Map();for(let i=0;i<n;i++)if(A[6][i]>=YIL&&[0,1,2].every(q=>A[q][i]>101)){const k=A[6][i]+'|'+[...S0.slice(4*i,4*i+4)].join('-');(M.get(k)||M.set(k,[]).get(k)).push(i)}
 const HI=hazir(kes(XI,YIL),false),HF=hazir(kes(XF,YIL),true);__log('havuz',HI.m,HF.m);
 const out=[];let t0=Date.now(),say0=0;
 for(let i=0;i<I4.n;i++){if(I4.dt[i]<YIL)continue;say0++;const o=[0,1,2].map(q=>+I4.O[q][i].toFixed(2));if(!o.every(v=>v>1.01))continue;const p=pr(o);
  const s=[...I4.S.slice(4*i,4*i+4)],k=I4.dt[i]+'|'+s.join('-');
  let e=null;const c=(M.get(k)||[]).map(j=>{const q=pr([0,1,2].map(z=>A[z][j]/100));return[Math.max(...q.map((v,z)=>Math.abs(v-p[z]))),j]}).sort((a,b)=>a[0]-b[0]);
  if(c.length&&c[0][0]<.07&&(c.length===1||c[1][0]-c[0][0]>.03))e=c[0][1];
  if(e==null&&Math.abs(p[0]-p[2])>=.35)continue;
  const r=v3(HI,o);const z=[I4.dt[i],String(I4.team[i]),s,o,say(HI.X,r.liste,s).slice(0,3),null];
  if(e!=null){const fo=[0,1,2].map(q=>A[q][e]/100),l=lo(A[9][e]/100,A[10][e]/100);if(l===l){const f=v3(HF,fo,l);z[5]=[String(TEAM[tm0[e]]),fo,[A[9][e]/100,A[10][e]/100],say(HF.X,f.liste,s).slice(0,3)]}}
  out.push(z)}
 __yaz('test_sonuc/iddaa_yil.json',out);__log('iddaa yil',say0,'cikan',out.length,'bf',out.filter(z=>z[5]).length,'sn',(Date.now()-t0)/1000)})()`,ctx);process.exit(0);
