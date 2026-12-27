import fs from 'node:fs';import vm from 'node:vm';import{motorKur}from'../veri/secki_motor.mjs';
const[,,kv,IS,P,A]=process.argv,oku=f=>JSON.parse(fs.readFileSync(kv+'/kv/'+f,'utf8'));const{ctx}=await motorKur();
const F={b:'arsiv_2026-12',w:'bwin_arsiv_2026-12',f:'betfair_arsiv_2026-12',p:'pinnacle_arsiv_2026-12',c:'crown_arsiv_2026-12',i:'iddaa_arsiv'};
let R=[];const hist=IS==='h',k=hist?'b':IS;
if(!hist){R=oku(F[k]+'.json').filter(r=>r[6]&&r[7]&&r.slice(8,14).every(v=>+v>1));
 if('pc'.includes(k)){const M=new Map();for(const x of[F.w,F.f])for(const r of oku(x+'.json'))if(+r[15]>1&&+r[16]>1)M.set(r[0]+r[4]+r[5],[r[15],r[16]]);R=R.map(r=>{const a=M.get(r[0]+r[4]+r[5]);r=[...r];if(a){r[15]=a[0];r[16]=a[1]}return r})}
 R=R.filter(r=>+r[15]>1&&+r[16]>1).filter((_,j)=>j%A==P)}
Object.assign(ctx,{__r:R,__k:k,__h:hist,__p:+P,__a:+A,__yaz:(...a)=>console.log(...a)});
await vm.runInContext(`(async()=>{const y=__yaz,t0=Date.now();KAYNAK=__k;
 const X=__k==='b'?await oaYukle():__k==='i'?await oaIddaa():(await buroYukle(__k)).OA;let mx=0;for(let i=0;i<X.n;i++)if(X.dt[i]>mx)mx=X.dt[i];
 const v25=X.L25.reduce((s,v)=>s+(v===v?1:0),0);y('BILGI|',__k,'esli',X.n,'son',new Date(mx*864e5).toISOString().slice(0,10),'2.5',v25);
 const T=[];if(__h){const ters=l=>{const p=1/(1+Math.exp(-l));return[1/p,1/(1-p)]},kes=mx-365,ix=[];for(let i=0;i<X.n;i++)if(X.dt[i]>=kes&&X.gecerli[i]&&X.L25[i]===X.L25[i])ix.push(i);let sd=11;const R=()=>(sd=sd*16807%2147483647)/2147483647;for(let i=ix.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[ix[i],ix[j]]=[ix[j],ix[i]]}
   for(let i=0;i<X.n;i++)if(X.dt[i]>=kes)X.gecerli[i]=0;for(let j=__p;j<ix.length;j+=__a){const i=ix[j];T.push([[0,1,2].map(q=>X.OO[q][i]),[0,1,2].map(q=>X.KK[q][i]),ters(X.L25[i]),[0,1,2,3].map(q=>X.S[4*i+q])])}}
 else for(const r of __r)T.push([r.slice(8,11).map(Number),r.slice(11,14).map(Number),[+r[15],+r[16]],[...r[6].split('-').map(Number),...r[7].split('-').map(Number)]]);
 const e=new Uint8Array(OLN);for(const[o,k,au,s]of T){if(Date.now()-t0>17*6e4)break;const V=[oaHesapla(X,o,k,null),oaHesapla(X,o,k,null,au,1),oaHesapla(X,o,k,null,au,3.5),v25>=40000?oaHesapla(X,o,k,au):null];if(!V[0]||!V[1]||!V[2])continue;olayDoldur(s,0,e);y('R|'+JSON.stringify([__h?'h':__k,Array.from(e),V.map(r=>r&&OLAYLAR.map(q=>+r.oran[q].toFixed(4)))]))}
 })()`,ctx);
