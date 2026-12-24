import fs from 'node:fs';import vm from 'node:vm';
const n=process.argv[2],{motorKur}=await import('../veri/secki_motor.mjs'),{ctx}=await motorKur();const J=f=>JSON.parse(fs.readFileSync('veri-dal/public/'+f));
ctx.__ei=J('iddaa_arsiv.json').filter(r=>r[0]<'2026-12-23');ctx.__eb=J('arsiv.json').filter(r=>r[0]<'2026-12-24');
if(n==='A'){const o=await vm.runInContext(`(async()=>{await v25Yukle();const X=ekle(D,__eb,8);const r=v3PlusHesapla(X,1.14,7,15,[1.33,3.4]);return JSON.stringify([r.liste.length,v4Panel(X,[1.14,7,15],'',null,r).length,typeof yldCiz])})()`,ctx);console.log('A',o)}
else{const o=await vm.runInContext(`(async()=>{await v25Yukle();const c={},X=ekle(D,__eb,8),I=ekle(await loadDB(DB3,DN3,N3),__ei,11);
 {const o=[4.93,4.4,1.23],r=v4Hesapla(I,...o);v4Panel(I,o,'',null,r);c.wasl=[TBL,r]}
 for(const[k,o,au]of[['bjk',[1.14,7,15],[1.33,3.4]],['raja',[1.91,3.1,3.7],[2.25,1.62]],['kawkab',[2.6,2.7,2.75],[2.88,1.4]]]){const r=v3PlusHesapla(X,...o,au);v4Panel(X,o,'',null,r);c[k]=[TBL,r]}
 v2Panel(X,[1.14,7,15],'');c.klasik=[TBL,c.bjk[1]];
 for(const k in c){const r=c[k][1];c[k][1]={ne:r.ne,oran:r.oran,genel:r.genel}}return JSON.stringify(c)})()`,ctx);fs.writeFileSync('test_sonuc/yorum.json',o);console.log('B tamam')}
