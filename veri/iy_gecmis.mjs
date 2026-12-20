// Devre arası sinyali için geçmiş veri: Flashscore'da son N günün bitmiş maçları
// İlk yarı + maç istatistikleri, İY/MS skor, Bet365 açılış 1X2 + 2.5 (+ kapanış) → test_sonuc/iy_gecmis.jsonl
import fs from 'node:fs';
import { oranCoz } from './flash.mjs';
import { feedHam, statAyristir } from './canli.mjs';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const H = { 'user-agent': UA, referer: 'https://www.flashscore.com/', 'x-fsign': 'SW9D1eZo' };
const HJ = { 'user-agent': UA, referer: 'https://www.flashscore.com/', origin: 'https://www.flashscore.com' };
const GUN = +(process.env.GUN || 7), SURE = +(process.env.SURE_DK || 100) * 60e3, t0 = Date.now();
const DIS = /Women|WOMEN|U1\d|U2\d|Reserve|Youth|Amateur|Friendly|FRIENDLY|Esoccer|Simulated|Futsal|Beach/;
const bekle = ms => new Promise(r => setTimeout(r, ms));
const al = async (u, h = H) => { for (let i = 0; i < 3; i++) { try { const r = await fetch(u, { headers: h }); if (r.ok) return r.text(); if (r.status === 404) return ''; } catch {} await bekle(1500 * (i + 1)); } return ''; };
fs.mkdirSync('test_sonuc', { recursive: true });
const out = fs.createWriteStream('test_sonuc/iy_gecmis.jsonl');
let n = 0, dene = 0;
for (let g = 1; g <= GUN; g++) {
  const L = feedHam(await al(`https://global.flashscore.ninja/2/x/feed/f_1_-${g}_3_en_1`)).filter(f => f.AB === '3' && f.AC === '3' && !DIS.test(f.lig) && !DIS.test(f.AE + f.AF) && f.BC != null && f.BD != null);
  console.log('gün -' + g, L.length, 'aday');
  for (const f of L) {
    if (Date.now() - t0 > SURE) break;
    dene++; await bekle(150);
    const st = statAyristir(await al(`https://global.flashscore.ninja/2/x/feed/df_st_1_${f.AA}`));
    const h1 = st['1st Half'];
    if (!h1 || !h1.sut) continue;
    let o = {}; try { o = oranCoz(JSON.parse(await al(`https://global.ds.lsapp.eu/odds/pq_graphql?_hash=oce&eventId=${f.AA}&projectId=2&geoIpCode=DE&geoIpSubdivisionCode=DE1`, HJ)), f.JA, f.JB); } catch {}
    const ms = [+f.AG, +f.AH], y2 = [+f.BC, +f.BD];
    out.write(JSON.stringify({ id: f.AA, lig: f.lig, ko: +f.AD, ev: f.AE, dep: f.AF, ms, iy: [ms[0] - y2[0], ms[1] - y2[1]], ac: o.ac || null, au: o.acAU || null, kp: o.gu || null, kpau: o.guAU || null, h1, mac: st.Match || null }) + '\n');
    n++;
    if (n % 200 === 0) console.log('  kayıt', n, 'deneme', dene, Math.round((Date.now() - t0) / 60e3) + ' dk');
  }
}
out.end(); console.log('bitti: kayıt', n, 'deneme', dene);
