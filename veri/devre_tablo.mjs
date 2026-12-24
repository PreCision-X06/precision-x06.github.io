// Devre arası tablosu: sitenin Canlı sekmesiyle aynı hesap (aynı oranlar + aynı devre skoruyla biten geçmiş maçlar).
// is: {kay:'b'|'i', o:[1,X,2], iy:[ev,dep], gun:'YYYY-AA-GG'} → {r:[[takım,İY,MS,İY/MS]], ms:[[skor,adet]], say:[dönen,berabere,kaybeden]} | null
// Motor aynı turda bir kez yüklenir; art arda gelen alarmlar onu kullanır.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { motorKur } from './secki_motor.mjs';
let M = null;
async function devreTablo(kok, is) {
  M = M || (async () => { const { ctx } = await motorKur(), ek = f => { try { return JSON.parse(fs.readFileSync(path.join(kok, 'public', f), 'utf8')); } catch { return []; } };
    Object.assign(ctx, { __ek: ek('arsiv.json'), __eki: ek('iddaa_arsiv.json'), __hv: {} }); return ctx; })();
  const ctx = await M; ctx.__x = is;
  return JSON.parse(await vm.runInContext(`(async()=>{const x=__x,id=x.kay==='i',a=x.kay+x.gun;
    if(!__hv[a])__hv[a]=ekle(id?await loadDB(DB4,DN4,N4):D,(id?__eki:__ek).filter(r=>r[0]<x.gun),8);
    const X=__hv[a],r=v4Hesapla(X,...x.o,x.iy);if(!r||r.liste.length<10)return'null';
    const S=X.S,g=x.iy[0]<x.iy[1]?0:1,say=[0,0,0],ms={},R=r.liste.map(i=>{const c=S[4*i+2],d=S[4*i+3],f=g?d-c:c-d,z=c+'-'+d;say[f>0?0:f===0?1:2]++;ms[z]=(ms[z]||0)+1;return[String(X.team[i]),x.iy.join('-'),z,HF_AD[hfNo(S,i)]]});
    return JSON.stringify({r:R,ms:Object.entries(ms).sort((a,b)=>b[1]-a[1]).slice(0,4),say})})()`, ctx));
}
// PNG (Buffer) ya da null
export async function devreGorsel(kok, is, bilgi) {
  const t = await devreTablo(kok, is); if (!t) return null;
  const j = `/tmp/px_dv_${process.pid}_${Date.now()}.json`, p = j.replace('.json', '.png');
  try { fs.writeFileSync(j, JSON.stringify({ ...t, ...bilgi })); execFileSync('python3', [path.join(path.dirname(new URL(import.meta.url).pathname), 'devre_gorsel.py'), j, p], { timeout: 20e3 }); return fs.readFileSync(p); }
  finally { fs.rmSync(j, { force: true }); fs.rmSync(p, { force: true }); }
}
