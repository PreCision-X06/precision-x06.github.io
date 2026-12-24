// Devre arası tablosu: sitenin Canlı sekmesiyle aynı hesap (aynı oranlar + aynı devre skoruyla biten geçmiş maçlar).
// is: {kay:'b'|'i', o:[1,X,2], iy:[ev,dep], gun:'YYYY-AA-GG'} → {r:[[takım,İY,MS,İY/MS]], ms:[[skor,adet]], say:[dönen,berabere,kaybeden], g:geride olan(0/1), y:{y2g,y2g2,kg,ms25}} | null
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { motorKur } from './secki_motor.mjs';
export async function devreTablo(kok, isler) {
  const { ctx } = await motorKur(), ek = f => { try { return JSON.parse(fs.readFileSync(path.join(kok, 'public', f), 'utf8')); } catch { return []; } };
  Object.assign(ctx, { __is: isler, __ek: ek('arsiv.json'), __eki: ek('iddaa_arsiv.json') });
  return JSON.parse(await vm.runInContext(`(async()=>{const out=[];let I0=null;if(__is.some(x=>x.kay==='i'))I0=await loadDB(DB4,DN4,N4);
    for(const x of __is){const id=x.kay==='i',X=ekle(id?I0:D,(id?__eki:__ek).filter(r=>r[0]<x.gun),8),r=v4Hesapla(X,...x.o,x.iy);
      if(!r||r.liste.length<10){out.push(null);continue}
      const S=X.S,g=x.iy[0]<x.iy[1]?0:1,say=[0,0,0],ms={},R=r.liste.map(i=>{const c=S[4*i+2],d=S[4*i+3],f=g?d-c:c-d,z=c+'-'+d;say[f>0?0:f===0?1:2]++;ms[z]=(ms[z]||0)+1;return[String(X.team[i]),x.iy.join('-'),z,HF_AD[hfNo(S,i)],new Date(X.dt[i]*864e5).toISOString().slice(0,10)]}),y={};
      for(const k of['y2g','y2g2','kg','ms25','ms1','msx','ms2'])y[k]=Math.round(yumusat(r.oran[k],r.ne,r.genel[k])*100);
      out.push({r:R,ms:Object.entries(ms).sort((a,b)=>b[1]-a[1]).slice(0,4),say,g,y,ne:Math.round(r.ne)})}
    return JSON.stringify(out)})()`, ctx));
}
