// İkiz maç tabloları (sunucu): Bet365 açılışta V3 Plus, kapanışta V3; iddaa ikisinde de V3, Betfair ve Crown açılışta V3 Plus (2.5 oranı yoksa V3), kapanışta V3 (kendi arşivleriyle).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { motorKur } from './site_motor.mjs';

// isler: [{id, kay:'b'|'i'|'f'|'c', faz:'ac'|'kp', o:[1,X,2], au:[üst,alt], gun:'YYYY-AA-GG'}] → {id: {r:[[takım,İY,MS,İY/MS,6+mı]], iy:[[skor,adet]], ms:[[skor,adet]]}}
export async function tablolar(kok, isler) {
  const { ctx } = await motorKur();
  const ekOku = f => { try { return JSON.parse(fs.readFileSync(path.join(kok, 'public', f), 'utf8')); } catch { return []; } };
  Object.assign(ctx, { __is: isler, __ek: ekOku('arsiv.json'), __eki: ekOku('iddaa_arsiv.json') });
  return JSON.parse(await vm.runInContext(`(async()=>{
    const out={},D0=D;let K0=null,I0=null,IK=null;const id=x=>x.kay==='i';
    if(__is.some(x=>id(x)&&x.faz==='ac'))I0=await loadDB(DB4,DN4,N4);
    if(__is.some(x=>id(x)&&x.faz==='kp'))IK=await loadDB(DB3,DN3,N3);
    const fj=__is.filter(x=>x.kay==='f'&&x.faz==='ac');let F0=null;
    if(fj.length){const src=buroYukle.toString().replace('return{D:D_','return{RAW:{A,ia},D:D_');if(!src.includes('RAW:'))throw new Error('buroYukle değişmiş');
      const R=await eval('('+src+')')('f'),{A,ia}=R.RAW,lo=i=>{const u=A[9][i]/100,a=A[10][i]/100;return u>1.01&&a>1.01?lgt(guc2(u,a)[0]):NaN};
      F0=R.D;F0._lg25=Float64Array.from(ia,lo);if(F0._lg25.length!==F0.n)throw new Error('Betfair arşivi uyuşmuyor')}
    const cj=__is.filter(x=>x.kay==='c');__is=__is.filter(x=>x.kay!=='f'&&x.kay!=='c');
    const sakla=(x,X,L)=>{const S=X.S,iy={},ms={};
      const r=L.map(i=>{const a=S[4*i]+'-'+S[4*i+1],b=S[4*i+2]+'-'+S[4*i+3];iy[a]=(iy[a]||0)+1;ms[b]=(ms[b]||0)+1;return[String(X.team[i]),a,b,HF_AD[hfNo(S,i)],S[4*i+2]+S[4*i+3]>=6?1:0]});
      const s=o=>Object.entries(o).sort((p,q)=>q[1]-p[1]).slice(0,5);
      out[x.id]={r,iy:s(iy),ms:s(ms)}};
    for(const x of fj){const c=v3PlusHesapla(F0,...x.o,x.au);if(c)sakla(x,F0,c.liste)}
    if(cj.length){const R=await buroYukle('c');const au=x=>Array.isArray(x.au)&&x.au.length===2&&x.au.every(v=>+v>1.01);for(const x of cj){const X=x.faz==='kp'?R.D2:R.D,p=x.faz==='ac'&&au(x)&&say25(X)>=P25_LISTE?v3PlusHesapla(X,...x.o,x.au):null,c=p&&p.liste.length>=10?p:v4Hesapla(X,...x.o);if(c)sakla(x,X,c.liste)}} // Crown: açılışta 1X2 + 2.5 (V3 Plus), kapanışta V3; kendi arşivi
    if(__is.some(x=>!id(x)&&x.faz==='ac')){await v25Yukle();await ligYukle()}
    if(__is.some(x=>!id(x)&&x.faz==='kp'))K0=await loadDB(DB2,DN2,N2);
    const hav={},havuz=x=>{const a=(x.kay||'b')+x.faz+x.gun;if(!hav[a]){const ek=(id(x)?__eki:__ek).filter(r=>r[0]<x.gun);hav[a]=x.faz==='ac'?ekle(id(x)?I0:D0,ek,8):ekle(id(x)?IK:K0,ek,11)}return hav[a]}; // maçın kendi günü arşive girmez
    for(const x of __is){
      const X=havuz(x);
      sakla(x,X,(x.v==='K'?v2Hesapla(X,...x.o):x.faz==='ac'&&!id(x)&&x.v!=='3'?v3PlusHesapla(X,...x.o,x.au):v4Hesapla(X,...x.o)).liste)}
    return JSON.stringify(out)})()`, ctx));
}
