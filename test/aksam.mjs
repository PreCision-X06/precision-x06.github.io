import fs from 'node:fs';import { motorKur } from './motor.mjs';
const {ctx,vm}=await motorKur();const m=Object.values(JSON.parse(fs.readFileSync('veri-dal/kv/gun_2026-12-22.json','utf8')).m).filter(x=>x.ac&&x.acAU);
ctx.__m=m.map(x=>({n:x.s+' '+x.h+' - '+x.a,o:x.ac.map(Number),au:x.acAU.map(Number),iy:x.iy,ms:x.ms}));ctx.__ek=JSON.parse(fs.readFileSync('veri-dal/public/arsiv.json','utf8'));
console.log(await vm.runInContext(`(async()=>{await v25Yukle();await ligYukle();D=ekle(D,__ek,8);const L=[];
for(const x of __m){const r=v3PlusHesapla(D,...x.o,x.au);const S=D.S,l=r.liste.map(i=>[HF_AD[hfNo(S,i)],S[4*i]+'-'+S[4*i+1],S[4*i+2]+'-'+S[4*i+3],S[4*i+2]+S[4*i+3]>=6,D.team[i]]);
L.push(JSON.stringify({m:x.n,iy:x.iy,ms:x.ms,o:x.o,au:x.au,t21:l.filter(z=>z[0]==='2/1').length,t12:l.filter(z=>z[0]==='1/2').length,alti:l.filter(z=>z[3]).length,p:['t21','t12','alti'].map(k=>+(r.oran[k]*100).toFixed(1)),sur:l.filter(z=>z[3]||z[0]==='2/1'||z[0]==='1/2').map(z=>z[4]+' '+z[1]+'/'+z[2])}))}return L.join('\\n')})()`,ctx));
