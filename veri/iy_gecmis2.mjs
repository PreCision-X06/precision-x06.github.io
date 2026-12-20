// Devre arası verisini genişletir: son 7 günde istatistiği olan liglerin takımlarının sonuç sayfalarından
// geçmiş maçları (son ~4 ay) toplar → İY/maç istatistikleri + Bet365 açılış oranları, test_sonuc/iy_gecmis.jsonl'e ekler
import fs from 'node:fs';
import { oranCoz } from './flash.mjs';
import { feedHam, statAyristir } from './canli.mjs';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const H = { 'user-agent': UA, referer: 'https://www.flashscore.com/', 'x-fsign': 'SW9D1eZo' };
const HJ = { 'user-agent': UA, referer: 'https://www.flashscore.com/', origin: 'https://www.flashscore.com' };
const SURE = +(process.env.SURE_DK || 110) * 60e3, t0 = Date.now(), ESKI = Date.now() - 120 * 864e5;
const DIS = /Women|WOMEN|U1\d|U2\d|Reserve|Youth|Amateur|Friendly|FRIENDLY|Esoccer|Simulated|Futsal|Beach/;
const bekle = ms => new Promise(r => setTimeout(r, ms));
const al = async (u, h = H) => { for (let i = 0; i < 3; i++) { try { const r = await fetch(u, { headers: h }); if (r.ok) return r.text(); if (r.status === 404) return ''; } catch {} await bekle(1500 * (i + 1)); } return ''; };
const DOSYA = 'test_sonuc/iy_gecmis.jsonl';
const eski = fs.existsSync(DOSYA) ? fs.readFileSync(DOSYA, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
const yapildi = new Set(eski.map(r => r.id)), istatLig = new Set(eski.map(r => r.lig));
console.log('mevcut', eski.length, 'maç,', istatLig.size, 'lig');
// 1) takımlar: son 7 günde istatistiği gelen liglerin takımları (xG'li ligler önce)
const xgLig = new Set(eski.filter(r => r.h1 && r.h1.xg).map(r => r.lig));
const takim = new Map();
for (let g = 1; g <= 7; g++) for (const f of feedHam(await al(`https://global.flashscore.ninja/2/x/feed/f_1_-${g}_3_en_1`))) {
  if (!istatLig.has(f.lig)) continue;
  const on = xgLig.has(f.lig) ? 0 : 1;
  for (const [id, wu] of [[f.PX, f.WU], [f.PY, f.WV]]) if (id && wu && !takim.has(id)) takim.set(id, { wu, on });
}
const sira = [...takim.entries()].sort((a, b) => a[1].on - b[1].on);
console.log('takım', sira.length);
const out = fs.createWriteStream(DOSYA, { flags: 'a' });
let n = 0, t = 0;
const kuyruk = [];
for (const [id, x] of sira) {
  if (Date.now() - t0 > SURE) break;
  // 2) takımın sonuç sayfası → geçmiş maçlar
  if (kuyruk.length < 50) {
    t++; await bekle(150);
    const txt = await al(`https://www.flashscore.com/team/${x.wu}/${id}/results/`);
    for (const f of feedHam(txt)) {
      if (f.AB !== '3' || f.AC !== '3' || DIS.test(f.lig) || f.BC == null || f.BD == null || yapildi.has(f.AA) || +f.AD * 1000 < ESKI) continue;
      yapildi.add(f.AA); kuyruk.push(f);
    }
  }
  // 3) kuyruktaki maçların istatistik + oranı
  while (kuyruk.length > (t < sira.length ? 30 : 0) && Date.now() - t0 < SURE) {
    const f = kuyruk.shift(); await bekle(150);
    const st = statAyristir(await al(`https://global.flashscore.ninja/2/x/feed/df_st_1_${f.AA}`));
    const h1 = st['1st Half']; if (!h1 || !h1.sut) continue;
    let o = {}; try { o = oranCoz(JSON.parse(await al(`https://global.ds.lsapp.eu/odds/pq_graphql?_hash=oce&eventId=${f.AA}&projectId=2&geoIpCode=DE&geoIpSubdivisionCode=DE1`, HJ)), f.JA, f.JB); } catch {}
    if (!o.ac || !o.acAU) continue; // oransız maç teste girmez
    const ms = [+f.AG, +f.AH], y2 = [+f.BC, +f.BD];
    out.write(JSON.stringify({ id: f.AA, lig: f.lig, ko: +f.AD, ev: f.AE, dep: f.AF, ms, iy: [ms[0] - y2[0], ms[1] - y2[1]], ac: o.ac, au: o.acAU, kp: o.gu || null, kpau: o.guAU || null, h1, mac: st.Match || null }) + '\n');
    if (++n % 200 === 0) console.log('  yeni kayıt', n, '· takım', t, '·', Math.round((Date.now() - t0) / 60e3), 'dk');
  }
}
out.end(); console.log('bitti: yeni kayıt', n, 'takım', t);
