import fs from 'node:fs';import { motorKur } from './motor.mjs';
const {ctx,vm}=await motorKur();const j=f=>JSON.parse(fs.readFileSync('veri-dal/'+f,'utf8'));
ctx.__m=Object.values(j('kv/gun_2026-12-22.json').m).filter(x=>x.ac&&(x.kp||x.gu)).map(x=>({n:x.s+' '+x.h+' - '+x.a,o:x.ac.map(Number),k:(x.kp||x.gu).map(Number),au:(x.acAU||[]).map(Number),iy:x.iy,ms:x.ms,b:Object.fromEntries(['bw','bf','pn','cr'].filter(b=>x[b]&&x[b].kp).map(b=>[b,x[b]]))}));
ctx.__ek=j('public/arsiv.json');
console.log(await vm.runInContext(`(async()=>{await v25Yukle();await ligYukle();const D0=D,L=[];const E=await loadDB(DB2,DN2,N2);
const oz=(X,l)=>{const S=X.S,z=l.map(i=>[HF_AD[hfNo(S,i)],S[4*i]+'-'+S[4*i+1]+'/'+S[4*i+2]+'-'+S[4*i+3],S[4*i+2]+S[4*i+3]>=6,X.team[i]]);return '2/1:'+z.filter(q=>q[0]==='2/1').length+' 1/2:'+z.filter(q=>q[0]==='1/2').length+' 6+:'+z.filter(q=>q[2]).length+' ['+z.filter(q=>q[2]||q[0]==='2/1'||q[0]==='1/2').map(q=>q[3]+' '+q[1]+' '+q[0]).join(', ')+']'};
for(const [ad,kes] of [['mac oncesi arsiv','2026-12-22'],['bugunku arsiv','2099']]){const ek=__ek.filter(r=>r[0]<kes);const A=ekle(D0,ek,8),K=ekle(E,ek,11);L.push('#### '+ad);
 for(const x of __m){if(kes==='2099'&&!/Sporting CP -/.test(x.n))continue;L.push('== '+x.n+' IY '+x.iy+' MS '+x.ms+' ac '+x.o+' kp '+x.k);
  const t=(n,f)=>{try{L.push('  '+n+' '+f())}catch(e){L.push('  '+n+' hata '+e.message)}};
  t('ACILIS V3Plus',()=>oz(A,v3PlusHesapla(A,...x.o,x.au).liste));t('ACILIS V3',()=>oz(A,v4Hesapla(A,...x.o).liste));t('ACILIS Klasik',()=>oz(A,v2Hesapla(A,...x.o).liste));
  t('KAPANIS V3',()=>{const r=v4Hesapla(K,...x.k);return oz(K,r.liste)+' 2/1 %'+(r.oran.t21*100).toFixed(1)});t('KAPANIS Klasik',()=>oz(K,v2Hesapla(K,...x.k).liste))}}
return L.join('\\n')})()`,ctx));
