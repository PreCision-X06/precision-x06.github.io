import fs from 'node:fs';import vm from 'node:vm';import{motorKur}from'../veri/secki_motor.mjs';
const[,,kv,P,A]=process.argv;const{ctx}=await motorKur();
ctx.__k=JSON.parse(fs.readFileSync(kv+'/kv/arsiv_2026-12.json','utf8'));ctx.__p=+P;ctx.__a=+A;ctx.__yaz=(...a)=>console.log(...a);
await vm.runInContext(`(async()=>{
 const X=await oaYukle(),gun=s=>Math.round(Date.parse(s)/864e5),y=__yaz;let mx=0;for(let i=0;i<X.n;i++)if(X.dt[i]>mx)mx=X.dt[i];
 y('BILGI|',X.n,'son gun',new Date(mx*864e5).toISOString().slice(0,10),'2.5 bilinen',X.L25.reduce((s,v)=>s+(v===v?1:0),0));
 const kes=mx-365,ix=[];for(let i=0;i<X.n;i++)if(X.dt[i]>=kes&&X.gecerli[i]&&X.L25[i]===X.L25[i])ix.push(i);
 let sd=11;const R=()=>(sd=sd*16807%2147483647)/2147483647;for(let i=ix.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[ix[i],ix[j]]=[ix[j],ix[i]]}
 y('BILGI|','test havuzu',ix.length,'kesim',new Date(kes*864e5).toISOString().slice(0,10));
 const ters=l=>{const p=1/(1+Math.exp(-l));return[1/p,1/(1-p)]};
 const yaz=(tur,t,o,k,au,s)=>{const c=[['x',oaHesapla(X,o,k,au)],['p',oaHesapla(X,o,k,null)]].map(([ad,r])=>{if(!r)return null;const c1={},c2={},hf={};let a6=0;for(const i of r.liste){const S=X.S,a=S[4*i]+'-'+S[4*i+1],b=S[4*i+2]+'-'+S[4*i+3];c1[a]=(c1[a]||0)+1;c2[b]=(c2[b]||0)+1;const h=HF_AD[hfNo(S,i)];hf[h]=(hf[h]||0)+1;if(S[4*i+2]+S[4*i+3]>5)a6++}
   const ilk=q=>Object.entries(q).sort((u,v)=>v[1]-u[1]).slice(0,3).map(u=>u[0]);return[OLAYLAR.map(q=>+r.oran[q].toFixed(4)),r.iyms.map(v=>+v.toFixed(4)),ilk(c1),ilk(c2),[a6,(hf['1/2']||0),(hf['2/1']||0)]]});
   if(c[0]&&c[1])y('R|'+JSON.stringify([tur,t,s,c,guc(...k).map(v=>+v.toFixed(4)),+guc2(...au)[0].toFixed(4)]))};
 __k.filter(r=>r[6]&&r[7]&&+r[15]>1&&+r[16]>1&&r.slice(8,14).every(v=>+v>1)&&gun(r[0])>mx).forEach((r,j)=>{if(j%__a===__p)yaz('c',r[0],r.slice(8,11).map(Number),r.slice(11,14).map(Number),[+r[15],+r[16]],[...r[6].split('-').map(Number),...r[7].split('-').map(Number)])});
 for(let i=0;i<X.n;i++)if(X.dt[i]>=kes)X.gecerli[i]=0;
 delete X._sk25;const t0=Date.now();
 for(let j=__p;j<ix.length&&Date.now()-t0<18*6e4;j+=__a){const i=ix[j],s=[0,1,2,3].map(q=>X.S[4*i+q]);yaz('g',new Date(X.dt[i]*864e5).toISOString().slice(0,10),[0,1,2].map(q=>X.OO[q][i]),[0,1,2].map(q=>X.KK[q][i]),ters(X.L25[i]),s)}
 })()`,ctx);
