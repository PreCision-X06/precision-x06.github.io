import fs from 'node:fs';import vm from 'node:vm';import{motorKur}from'../veri/secki_motor.mjs';
const kv=process.argv[2],oku=f=>JSON.parse(fs.readFileSync(kv+'/kv/'+f,'utf8')),pub=f=>JSON.parse(fs.readFileSync(kv+'/public/'+f,'utf8'));
const{ctx}=await motorKur();ctx.__k={b:oku('arsiv_2026-12.json'),w:oku('bwin_arsiv_2026-12.json'),f:oku('betfair_arsiv_2026-12.json'),i:oku('iddaa_arsiv.json')};ctx.__g=pub('bugun.json');ctx.__ig=pub('iddaa_bugun.json');
ctx.__yaz=(...a)=>console.log(...a);ctx.__sec=(process.argv[3]||'b,w,f,p,c,i').split(',');
await vm.runInContext(`(async()=>{
 const y=__yaz,ol=['ms25','ms35','kg','iy15','alti'],D0=D;
 for(const k of __sec){try{
  KAYNAK=k;let X;if(k==='i'){X=await loadDB(DB4,DN4,N4)}else if(k==='b')X=D0;else{const R=await buroYukle(k);X=R.D;
    y(k,'OA',R.OA?R.OA.n:0,'OA 2.5',R.OA?R.OA.L25.reduce((s,v)=>s+(v===v?1:0),0):0,'IDEAL',!!R.IDEAL)}
  if(k==='b')await v25Yukle();
  y('==',k,'arsiv',X.n,'2.5 bilinen',say25(X));
  const g=k==='i'?__ig.maclar.find(m=>m.acilis&&m.acilisAltUst):__g.maclar.map(m=>k==='b'?m:{...m,...(m[{w:'bwin',f:'betfair',p:'pinnacle',c:'crown'}[k]]||{acilis:null})}).find(m=>m.acilis&&(m.acilisAltUst||'pc'.includes(k)));
  if(g){const o=g.acilis.map(Number),au=(g.acilisAltUst||[1.7,2.1]).map(Number),r=await v3PlusSonuc(X,o,au),v=v4Hesapla(X,...o);y('  ornek',g.ev,'-',g.dep,o.join(' '),'2.5:',au.join(' '),r.egim?'B':'A','liste',r.liste.length);y('  V3  ',ol.map(q=>q+' '+(100*v.oran[q]).toFixed(1)).join('  '));y('  Plus',ol.map(q=>q+' '+(100*r.oran[q]).toFixed(1)).join('  '))}
  const T=(__k[k]||[]).filter(r=>+r[15]>1&&+r[16]>1&&+r[8]>1&&r[6]&&r[7]).filter((r,i,A)=>i%Math.max(1,Math.floor(A.length/(({i:1700,f:400,w:150})[k]||300)))===0);
  if(T.length){const e=new Uint8Array(OLN);let n=0;const F=Object.fromEntries(ol.map(q=>[q,[]]));for(const r of T){const a=r[6].split('-').map(Number),b=r[7].split('-').map(Number);const o=r.slice(8,11).map(Number),au=[+r[15],+r[16]],v=v4Hesapla(X,...o),p=await v3PlusSonuc(X,o,au);if(!v||!p)continue;olayDoldur([...a,...b],0,e);n++;for(const q of ol){const h=e[OLAYLAR.indexOf(q)],L=(z)=>-Math.log(Math.min(1-1e-4,Math.max(1e-4,h?z:1-z)));F[q].push([L(v.oran[q])-L(p.oran[q]),v.oran[q],p.oran[q],h])}}
   for(const q of ol){const A=F[q],mu=A.reduce((s,x)=>s+x[0],0)/n,se=Math.sqrt(A.reduce((s,x)=>s+(x[0]-mu)**2,0)/n/n),t=j=>{const S=[...A].sort((x,z)=>z[j]-x[j]).slice(0,Math.round(n*.1));return(100*S.filter(x=>x[3]).length/S.length).toFixed(1)};y('  sinama',q,'mac',n,'kazanc x1000',(mu*1000).toFixed(2),'z',(mu/se).toFixed(1),'| ilk %10 V3 %'+t(1),'Plus %'+t(2))}}
 }catch(e){y('HATA',k,e.stack||e)}}})()`,ctx);
