import fs from 'node:fs';
import { motorKur } from './motor.mjs';
const {ctx,vm}=await motorKur();
const oku=f=>JSON.parse(fs.readFileSync('veri-dal/'+f,'utf8'));
const KES='2026-12-21';
ctx.__ek=oku('public/arsiv.json').filter(r=>r[0]<KES);
const gunler=['2026-12-18','2026-12-19','2026-12-20','2026-12-21'];
ctx.__q=gunler.flatMap(g=>Object.values(oku(`kv/gun_${g}.json`).m).filter(m=>m.st==='bitti'&&m.ac&&m.kp&&m.acAU&&m.iy&&m.ms).map(m=>({g,h:m.h,a:m.a,l:m.l,o:m.ac.map(Number),k:m.kp.map(Number),au:m.acAU.map(Number),iy:m.iy,ms:m.ms})));
ctx.__yaz=(ad,b)=>fs.writeFileSync('/tmp/'+ad,Buffer.from(b.buffer,b.byteOffset,b.byteLength));
const out=await vm.runInContext(`(async()=>{const L=[];const y=(...a)=>L.push(a.join(' '));
 EK=__ek;const X=await oaYukle();const o=[2,3.6,3.4],k=[1.85,3.8,3.9],au=[1.73,2.1];
 let g=0,g25=0,eski=0,s21=0;for(let i=0;i<X.n;i++)if(X.gecerli[i]){g++;if(X.L25[i]===X.L25[i]){g25++;if(X.dt[i]<HARIC_TARIH)eski++;if(hfNo(X.S,i)===6)s21++}}
 y('arsiv',X.n,'gecerli',g,'2.5li',g25,'2015 oncesi',eski,'2/1 sayisi',s21);
 const c25=sk25(X,X.a1,X.a2,X.L25,typeof prxHazirla==='function'?prxHazirla(X).ok:X.gecerli);y('c25',c25);
 const tar=i=>new Date(X.dt[i]*864e5).toISOString().slice(0,10),f2=a=>a.map(x=>x.toFixed(2)).join('/');
 const sat=i=>tar(i)+' '+String(X.team[i]).slice(0,20)+' | '+f2([0,1,2].map(q=>X.OO[q][i]))+' > '+f2([0,1,2].map(q=>X.KK[q][i]))+' | IY '+X.S[4*i]+'-'+X.S[4*i+1]+' MS '+X.S[4*i+2]+'-'+X.S[4*i+3]+' '+HF_AD[hfNo(X.S,i)];
 for(const [ad,a] of [['PRX',au],['PANORAMA',null]]){const r=oaHesapla(X,o,k,a);y('=====',ad,'m',r.m,'ne',r.ne.toFixed(0));
  y(OLAYLAR.map(q=>q+' '+(r.oran[q]*100).toFixed(1)+'(g '+(r.genel[q]*100).toFixed(1)+')').join(' '));y('IYMS',HF_AD.map((h,j)=>h+' '+(r.iyms[j]*100).toFixed(1)).join(' '));
  r.liste.forEach((i,j)=>y((j+1)+'.',sat(i)))}
 try{const r=v3PlusHesapla(D,...o,au);y('===== V3PLUS acilis',OLAYLAR.map(q=>q+' '+(r.oran[q]*100).toFixed(1)).join(' '));y(r.liste.map(i=>HF_AD[hfNo(D.S,i)]+' '+D.S[4*i+2]+'-'+D.S[4*i+3]).join(' , '))}catch(e){y('v3plus hata',e.message)}
 // uzaklık sırası
 const p=guc(...o),pk=guc(...k),q1=Math.log(p[0]/p[1]),q2=Math.log(p[2]/p[1]),h1=Math.log(pk[0]/pk[1])-q1,h2=Math.log(pk[2]/pk[1])-q2,ql=lgt(guc2(...au)[0]);
 const R=[];for(let i=0;i<X.n;i++){if(!X.gecerli[i]||X.L25[i]!==X.L25[i])continue;const e=(X.L25[i]-ql)*c25;R.push([(X.a1[i]-q1)**2+(X.a2[i]-q2)**2+12.25*((X.d1[i]-h1)**2+(X.d2[i]-h2)**2)+e*e,i])}
 R.sort((a,b)=>a[0]-b[0]);y('===== EN YAKIN 2/1 MACLARI');let c=0;for(let j=0;j<R.length&&c<15;j++)if(hfNo(X.S,R[j][1])===6){c++;y('sira',j+1,sat(R[j][1]))}
 for(const K of [20,50,100,200,500,1000,1500,3000]){let a=0,b=0,s=0;for(let j=0;j<K;j++){const h=hfNo(X.S,R[j][1]);a+=h===6;b+=h===2;s+=X.S[4*R[j][1]+2]===2&&X.S[4*R[j][1]+3]===1}y('ilk',K,'2/1:',a,(a/K*100).toFixed(1)+'%','1/2:',b,'MS 2-1:',s)}
 y('===== ORAN PENCERESI (6 oran + 2.5 ust olasilik +-3 puan)');
 for(const t of [0,.02,.04,.06,.08,.1]){let n=0,a=0,s=0;const ex=[];for(let i=0;i<X.n;i++){if(!X.gecerli[i])continue;let u=1;for(let q=0;q<3;q++)if(Math.abs(X.OO[q][i]/o[q]-1)>t+.0015||Math.abs(X.KK[q][i]/k[q]-1)>t+.0015){u=0;break}if(!u)continue;n++;if(hfNo(X.S,i)===6){a++;if(ex.length<6)ex.push(sat(i))}}y('+-'+t*100+'%','mac',n,'2/1',a,n?(a/n*100).toFixed(1)+'%':'');ex.forEach(e=>y('    ',e))}
 y('===== SON 4 GUN');const T=[];for(const m of __q){const r=oaHesapla(X,m.o,m.k,m.au);if(!r)continue;const iy=m.iy.split('-').map(Number),ms=m.ms.split('-').map(Number);T.push({...m,t:r.oran.t21,c:r.liste.filter(i=>hfNo(X.S,i)===6).length,g:iy[0]<iy[1]&&ms[0]>ms[1]});await 0}
 T.sort((a,b)=>b.t-a.t);y('mac',T.length,'2/1 biten',T.filter(x=>x.g).length);T.forEach((x,j)=>{if(x.g||/Bilbao/.test(x.h))y('sira',j+1+'/'+T.length,x.g?'2/1':'',x.g?'':'?',x.h,'-',x.a,'tahmin %'+(x.t*100).toFixed(1),'ikizde 2/1:',x.c)});
 for(const e of [0,1,2,3]){const z=T.filter(x=>e<3?x.c===e:x.c>=3);y('ikizde',e,'adet 2/1 olan mac',z.length,'gercek 2/1',z.filter(x=>x.g).length)}
 // döküm (yalnız çalıştırıcının /tmp'si)
 const F=new Float32Array(R.length*5),I=new Int32Array(R.length*5);const ids=R.map(r=>r[1]).sort((a,b)=>X.dt[a]-X.dt[b]);
 ids.forEach((i,j)=>{F.set([X.a1[i],X.a2[i],X.d1[i],X.d2[i],X.L25[i]*c25],5*j);I.set([X.dt[i],X.S[4*i],X.S[4*i+1],X.S[4*i+2],X.S[4*i+3]],5*j)});__yaz('f.bin',F);__yaz('i.bin',I);
 return L.join('\\n')})()`,ctx);
console.log(out);
