// İkiz maç tabloları (sunucu): sitedeki V3 Plus açılış ve V3 kapanış tablosunun aynısı.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { motorKur } from './secki_motor.mjs';

// isler: [{id, faz:'ac'|'kp', o:[1,X,2], au:[üst,alt], gun:'YYYY-AA-GG'}] → {id: {r:[[takım,İY,MS,İY/MS,6+mı]], iy:[[skor,adet]], ms:[[skor,adet]]}}
export async function tablolar(kok, isler) {
  const { ctx } = await motorKur();
  let ek = []; try { ek = JSON.parse(fs.readFileSync(path.join(kok, 'public', 'arsiv.json'), 'utf8')); } catch {}
  Object.assign(ctx, { __is: isler, __ek: ek });
  return JSON.parse(await vm.runInContext(`(async()=>{
    const out={},D0=D;let K0=null;
    if(__is.some(x=>x.faz==='ac')){await v25Yukle();await ligYukle()}
    if(__is.some(x=>x.faz==='kp'))K0=await loadDB(DB2,DN2,N2);
    const hav={},havuz=x=>{const a=x.faz+x.gun;if(!hav[a]){const ek=__ek.filter(r=>r[0]<x.gun);hav[a]=x.faz==='ac'?ekle(D0,ek,8):ekle(K0,ek,11)}return hav[a]}; // maçın kendi günü arşive girmez
    for(const x of __is){
      const X=havuz(x);
      const L=(x.faz==='ac'?v3PlusHesapla(X,...x.o,x.au):v4Hesapla(X,...x.o)).liste,S=X.S,iy={},ms={};
      const r=L.map(i=>{const a=S[4*i]+'-'+S[4*i+1],b=S[4*i+2]+'-'+S[4*i+3];iy[a]=(iy[a]||0)+1;ms[b]=(ms[b]||0)+1;return[String(X.team[i]),a,b,HF_AD[hfNo(S,i)],S[4*i+2]+S[4*i+3]>=6?1:0]});
      const s=o=>Object.entries(o).sort((p,q)=>q[1]-p[1]).slice(0,5);
      out[x.id]={r,iy:s(iy),ms:s(ms)}}
    return JSON.stringify(out)})()`, ctx));
}
