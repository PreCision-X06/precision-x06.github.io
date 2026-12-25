// 🏀 Basketbol bülteni: Nesine iddaa bülteninden (TYPE 2) maçlar ve oranlar; açılış = ilk görülen, kapanış = maçtan önceki son oran.
// Takım verisi repo kökündeki basket.json'da (arsiv/basket_kur.py her gün kurar). Biten maçların skoru oradan arşive işlenir.
import fs from 'node:fs';
import path from 'node:path';

const TZ = 3 * 3600e3, gunu = t => new Date(t + TZ).toISOString().slice(0, 10), saati = t => new Date(t + TZ).toISOString().slice(11, 16);
const KATLA = { 'ş': 's', 'ı': 'i', 'ğ': 'g', 'ü': 'u', 'ö': 'o', 'ç': 'c' };
export const sade = s => String(s || '').toLocaleLowerCase('tr-TR').replace(/[şığüöç]/g, c => KATLA[c]).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
export const ligKod = n => { const s = sade(n); if (/kadin|women|genc|u1\d|u2\d/.test(s)) return null; if (s === 'nba' || /^nba (play|kupa|cup|normal)/.test(s)) return 'nba';
  if (/euroleague|euro lig|avrupa ligi/.test(s)) return 'el'; if (/turkiye.*(super|basketbol)|basketbol super/.test(s) && !/2 lig|1 lig|tbl|kupa/.test(s)) return 'bsl'; return null; };
const EL = [[/fenerbahce/, 'Fenerbahçe'], [/efes/, 'Anadolu Efes'], [/besiktas/, 'Beşiktaş'], [/panathinaikos/, 'Panathinaikos'], [/ol[iy]mp?[iy]a[ck]?[ck]?os|olimpiakos/, 'Olympiakos'], [/real madrid/, 'Real Madrid'], [/barcelona/, 'Barcelona'],
  [/bayern/, 'Bayern Münih'], [/hapoel/, 'Hapoel Tel Aviv'], [/maccabi|m tel aviv/, 'Maccabi Tel Aviv'], [/kizil ?yildiz|crvena|red star/, 'Kızılyıldız'], [/partizan/, 'Partizan'], [/zalgiris/, 'Zalgiris'], [/milan/, 'Olimpia Milano'],
  [/monaco/, 'Monaco'], [/virtus|bologna/, 'Virtus Bologna'], [/paris/, 'Paris Basketball'], [/dubai/, 'Dubai'], [/baskonia|vitoria/, 'Baskonia'], [/valencia/, 'Valencia'], [/asvel|villeurbanne/, 'ASVEL'], [/alba|berlin/, 'Alba Berlin']];
export function takimBul(L, lk, ad) {
  if (!L) return null; const T = Object.keys(L.takim), s = sade(ad).replace(/^(la|l a) lakers/, 'los angeles lakers').replace(/^(los angeles|l a) clippers/, 'la clippers').replace(/^ny /, 'new york ').replace(/^okc\b/, 'oklahoma city'); if (s.length < 3) return null;
  if (lk === 'el') { const e = EL.find(([r]) => r.test(s)); return e && T.includes(e[1]) ? e[1] : null; }
  const k = s.split(' ').filter(w => w.length >= 3 && !/^(bk|sk|spor|basket|basketbol|belediyesi|bel)$/.test(w));
  const puan = T.map(t => { const x = sade(t); if (x === s || x.startsWith(s + ' ')) return [2, t]; const w = x.split(' '); const n = k.filter(a => w.some(b => b === a || (a.length >= 5 && (b.startsWith(a.slice(0, 6)) || a.startsWith(b) && b.length >= 5)))).length; return [k.length ? n / k.length : 0, t]; }).sort((a, b) => b[0] - a[0]);
  return puan.length && puan[0][0] >= .5 && puan[0][0] > (puan[1] ? puan[1][0] : 0) ? puan[0][1] : null;
}
// pazar kodları (oranlarla doğrulandı 24.12.2026): 142 MS · 144 handikap (ev) · 149 toplam (N1 Alt, N2 Üst) · 143 İY/MS · 147 İY sonucu · 148 İY handikap · 152 İY toplam
const IYMS = ['1/1', '1/X', '1/2', 'X/1', 'X/X', 'X/2', '2/1', '2/X', '2/2'];
export function pazarlar(MA) {
  const al = (id, n) => (MA || []).filter(m => m.MTID === id).map(m => { const o = {}; for (const x of m.OCA || []) o[x.N] = +x.O; return [+m.SOV, ...Array.from({ length: n }, (_, i) => o[i + 1])]; }).filter(x => x.slice(1).every(v => v > 1)); // 1.00 = kapalı seçenek
  const denge = L => L.length ? L.sort((a, b) => Math.abs(a[1] - a[2]) - Math.abs(b[1] - b[2]))[0] : null; // iki yanı en dengeli çizgi
  const ms = al(142, 2)[0], im = al(143, 9)[0], iy = al(147, 3)[0], p = {};
  if (ms) p.ms = ms.slice(1); if (im) p.im = Object.fromEntries(IYMS.map((k, i) => [k, im[i + 1]])); if (iy) p.iy = iy.slice(1);
  for (const [k, id] of [['h', 144], ['t', 149], ['ih', 148], ['it', 152]]) { const d = denge(al(id, 2)); if (d) p[k] = d; }
  return p;
}
export async function basketCalis(kok, j, now = Date.now()) {
  const kv = f => path.join(kok, 'kv', f), oku = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
  const yaz = (f, v) => { fs.writeFileSync(f + '.yeni', JSON.stringify(v)); fs.renameSync(f + '.yeni', f); };
  const B = oku(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'basket.json'), { lig: {} });
  const D = oku(kv('basket_bulten.json'), { m: {} }), A = oku(kv('basket_arsiv.json'), []); let yeni = 0, kilit = 0, skor = 0;
  if (j?.sg?.EA) {
    const lig = new Map((j.sg.LA || []).map(l => [String(l.LID), l.N]));
    for (const e of j.sg.EA) {
      if (e.TYPE !== 2 || !e.HN || !e.AN || !e.ESD || !e.MA?.length) continue; const p = pazarlar(e.MA); if (!p.ms && !p.t && !p.h) continue;
      const k = String(e.C), m = D.m[k] || (yeni++, D.m[k] = { ev: String(e.HN).trim(), dep: String(e.AN).trim(), lig: lig.get(String(e.LC)) || 'Basketbol' });
      if (m.kilit) continue; m.ko = +e.ESD; if (now >= m.ko) continue;
      m.gu = { ...(m.gu || {}), ...p }; m.ac = { ...p, ...(m.ac || {}) }; m.z = now; // sonradan açılan pazarın ilk oranı da açılış sayılır
      const lk = ligKod(m.lig); if (lk && !(m.e && m.d)) { m.lk = lk; m.e = takimBul(B.lig[lk], lk, m.ev); m.d = takimBul(B.lig[lk], lk, m.dep); }
    }
  }
  for (const [k, m] of Object.entries(D.m)) {
    if (!m.kilit && now >= m.ko) { m.kilit = 1; kilit++; if (!A.some(r => r.k === k)) A.push({ k, t: gunu(m.ko), s: saati(m.ko), lig: m.lig, ev: m.ev, dep: m.dep, lk: m.lk, e: m.e, d: m.d, ac: m.ac, kp: m.gu }); }
    if (now - m.ko > 36 * 3600e3) delete D.m[k];
  }
  for (const r of A) { // skorlar takım verisinden (NBA tarihle, diğerleri sezonda tek olan ev-deplasman eşleşmesiyle)
    if (r.ms || !r.e || !r.d || !B.lig[r.lk] || now - Date.parse(r.t) > 45 * 864e5) continue;
    const x = (B.lig[r.lk].skor || []).filter(g => g[1] === r.e && g[2] === r.d && (r.lk !== 'nba' || Math.abs(Date.parse(g[0]) - Date.parse(r.t)) <= 864e5)).pop();
    if (x) { r.ms = [x[3], x[4]]; if (x[5] != null) r.iy = [x[5], x[6]]; skor++; }
  }
  if (j || kilit || skor) { yaz(kv('basket_bulten.json'), D); yaz(kv('basket_arsiv.json'), A); }
  const L = Object.entries(D.m).filter(([, m]) => now - m.ko < 3 * 3600e3 && m.ko - now < 6 * 864e5).sort((a, b) => a[1].ko - b[1].ko)
    .map(([k, m]) => ({ k, ko: m.ko, t: gunu(m.ko), s: saati(m.ko), lig: m.lig, ev: m.ev, dep: m.dep, lk: m.lk && m.e && m.d ? m.lk : null, e: m.e, d: m.d, o: m.gu, ac: m.ac }));
  yaz(path.join(kok, 'public', 'basket_bulten.json'), { z: now, maclar: L });
  return { mac: L.length, yeni, kilit, skor, arsiv: A.length };
}
