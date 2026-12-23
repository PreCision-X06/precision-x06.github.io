import {motorKur} from '../veri/secki_motor.mjs';import vm from 'node:vm';const {ctx}=await motorKur();
console.log(await vm.runInContext(`(async()=>{const X=await loadDB(DB4,DN4,N4),L=[],c=Math.round(Date.parse('2026-03-01')/864e5);const t=[...X.dt].filter(x=>x);L.push('n '+X.n+' son '+new Date(t.reduce((a,b)=>Math.max(a,b))*864e5).toISOString().slice(0,10));
const O0=Float32Array.from(X.O[0]);for(let i=0;i<X.n;i++)if(X.dt[i]>=c||!X.dt[i])O0[i]=NaN;const P={...X,O:[O0,X.O[1],X.O[2]]};['v4','_haric','_go','genelHF','O2','_sk25','_lg25'].forEach(k=>delete P[k]);
let Q=[];for(let i=0;i<X.n;i++)if(X.dt[i]>=c)Q.push(i);const ad=Math.max(1,Math.floor(Q.length/5000));Q=Q.filter((_,j)=>j%ad===0);const R=[];
for(const i of Q){const r=v4Hesapla(P,...[0,1,2].map(q=>+X.O[q][i].toFixed(2)));if(!r)continue;const S=X.S,l=r.liste,h=hfNo(S,i);R.push([l.filter(z=>S[4*z+2]+S[4*z+3]>=6).length,l.filter(z=>[2,6].includes(hfNo(S,z))).length,S[4*i+2]+S[4*i+3]>=6,h===2||h===6,r.oran.alti])}
const y=(a,b)=>a.length+' mac %'+(100*a.filter(z=>z[b]).length/(a.length||1)).toFixed(1);L.push('genel 6+ '+y(R,2)+' ters '+y(R,3));
for(let k=0;k<=5;k++)L.push('tabloda 6+ >='+k+': '+y(R.filter(z=>z[0]>=k),2));for(let k=0;k<=3;k++)L.push('tabloda ters '+(k===3?'>=3':'='+k)+': '+y(R.filter(z=>k===3?z[1]>=3:z[1]===k),3));
const s=[...R].sort((a,b)=>b[4]-a[4]);for(const u of[.05,.1,.2])L.push('tahmin ust '+u+': '+y(s.slice(0,Math.round(u*s.length)),2));return L.join('\\n')})()`,ctx));
