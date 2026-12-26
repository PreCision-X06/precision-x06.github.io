// 🏀 Basketbol Bet365 oranları: Nesine bülteninde de olan bütün maçlar (NBA, EuroLeague ve Türkiye Ligi her durumda).
// Eşleme: başlama saati + takım adı + iki büronun handikap/toplam çizgisinin yakınlığı (nesineEsle). Titan007'nin sorgusuz (robots'un izin verdiği) iki dosyası:
//   NBA/today.xml (maç listesi, skor, çeyrekler; Pekin saati) + NBA/nbaGoal8.xml (8 = Bet365: handikap, toplam, galibiyet; maç öncesi son oran)
// o / ac biçimi iddaa ile aynı: ms [1,2] · h [ev çizgisi, ev, dep] · t [çizgi, Alt, Üst]. ac: ilk görülen oran. al: dosyadaki açılış çizgisi (güvenilirliği doğrulanmadı, yalnız kayıt).
// Arşiv: kv/basket_365_arsiv.json (maç başlayınca kapanış kilitlenir, bitince skor ve İY işlenir)
import fs from 'node:fs';
import path from 'node:path';
import { takimBul, sade } from './basket.mjs';

const TZ = 3 * 3600e3, DK = 60e3, SA = 3600e3, KOK = 'https://lq3.titan007.com/NBA/';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const gunu = t => new Date(t + TZ).toISOString().slice(0, 10), saati = t => new Date(t + TZ).toISOString().slice(11, 16);
const AD = { nba: 'NBA', el: 'EuroLeague', bsl: 'Türkiye Basketbol Süper Ligi' };

export function macListesi(txt, now) {
  const out = [];
  for (const [, s] of String(txt).matchAll(/<h><!\[CDATA\[([\s\S]*?)\]\]><\/h>/g)) {
    const a = s.split('^'), z = (a[4] || '').match(/(\d+)月(\d+)日.*?(\d+):(\d+)/); if (!z || a.length < 21) continue;
    let y = new Date(now).getUTCFullYear(), ko = 0; // yıl: şimdiye en yakın olan
    for (const d of [y - 1, y, y + 1]) { const t = Date.UTC(d, z[1] - 1, +z[2], z[3] - 8, +z[4]); if (Math.abs(t - now) < Math.abs(ko - now)) ko = t; }
    const ad = x => String(x).split(',').pop().replace(/\[[^\]]*\]/g, '').trim(), q = a.slice(13, 17).map(x => x === '' ? NaN : +x), b = a[5] === '-1' && +a[11] > 0 && +a[12] > 0;
    out.push({ id: a[0], lig: a[1].split(',')[0], ko, durum: +a[5], ev: ad(a[8]), dep: ad(a[10]), ms: b ? [+a[11], +a[12]] : null, iy: b && q.every(x => x >= 0) ? [q[0] + q[2], q[1] + q[3]] : null });
  }
  return out;
}
export function oranlar(txt) {
  const M = new Map(), r = x => Math.round(x * 100) / 100;
  for (const [, s] of String(txt).matchAll(/<m>([^<]*)<\/m>/g)) {
    const a = s.split(','), n = a.map(x => x === '' ? NaN : +x), p = {}, ac = {};
    if (n[2] > 0 && n[3] > 0 && Number.isFinite(n[1])) p.h = [-n[1] || 0, r(1 + n[2]), r(1 + n[3])]; // dosyada + = ev sahibi veriyor
    if (n[4] > 50 && n[5] > 0 && n[6] > 0) p.t = [n[4], r(1 + n[6]), r(1 + n[5])];
    if (n[8] > 1 && n[9] > 1) p.ms = [n[8], n[9]];
    if (Number.isFinite(n[12]) && p.h) ac.h = [-n[12] || 0]; if (n[13] > 50 && p.t) ac.t = [n[13]];
    if (p.h || p.t || p.ms) M.set(a[0], { p, ac });
  }
  return M;
}
// ad benzerliği 0-1: kısaltmalı kelimeler ("Shenzhen L.", "Tokyo Utd") ön ek sayılır, uzun kelime daha değerli
const TR = { moskova: 'moscow', atina: 'athens', belgrad: 'belgrade', varsova: 'warsaw', viyana: 'vienna', prag: 'prague', munih: 'munich', roma: 'rome', milano: 'milan', selanik: 'thessaloniki', bukres: 'bucharest', kizilyildiz: 'crvena' };
const kel = s => sade(String(s).replace(/[（(][WK][)）]/g, ' ')).split(' ').filter(w => w && !/^(bc|bk|kk|sk|cb|club|basket|basketball|basketbol|spor|the|w|k)$/.test(w)).map(w => TR[w] || w);
export function adBenzer(nes, tit) {
  const a = kel(nes), b = kel(tit); if (!a.length || !b.length) return 0; const kul = new Set(); let p = 0, n = 0;
  for (const w of a) {
    const g = Math.min(w.length, 6); n += g; let iyi = 0, ix = -1;
    b.forEach((x, i) => { if (kul.has(i)) return; let o = 0; while (o < w.length && o < x.length && w[o] === x[o]) o++;
      const s = w === x ? 1 : o === w.length || o === x.length ? (o >= 3 ? .95 : .7) : o >= 4 ? .75 : 0; if (s > iyi) { iyi = s; ix = i; } });
    if (ix >= 0) { kul.add(ix); p += g * iyi; }
  }
  return p / n;
}
const kadin = (...s) => s.some(x => /[（(][WK][)）]|女|\sW$|WCBA|Kad[ıi]n|Kdn/.test(String(x).trim()));
// T: [{id, ko, lig, ev, dep, p}], N: {anahtar: {ko, lig, ev, dep, gu}} → Map(id → anahtar). Birebir; ikinci adaydan belirgin iyi olmalı
export function nesineEsle(T, N) {
  const C = [];
  for (const x of T) for (const [k, m] of Object.entries(N)) {
    if (Math.abs(m.ko - x.ko) > 20 * DK || kadin(x.lig, x.ev, x.dep) !== kadin(m.lig, m.ev, m.dep)) continue;
    const g = m.gu || {}, p = x.p || {}, dh = g.h && p.h ? Math.abs(g.h[0] - p.h[0]) : null, dt = g.t && p.t ? Math.abs(g.t[0] - p.t[0]) : null;
    if (dh > 6 || dt > 10) continue; const z = dh == null && dt == null ? 0 : Math.max(0, 1 - (dh ?? 1.5) / 6 - (dt ?? 2.5) / 10);
    const e = adBenzer(m.ev, x.ev), d = adBenzer(m.dep, x.dep), ad = e + d;
    if (ad >= 1.3 || (ad >= .7 && z >= .5) || (ad >= .45 && z >= .7)) C.push([ad + z, x.id, k]);
  }
  C.sort((a, b) => b[0] - a[0]); const R = new Map(), kul = new Set();
  for (const [s, id, k] of C) { if (R.has(id) || kul.has(k)) continue;
    if (C.some(c => c[0] > s - .3 && (c[1] === id) !== (c[2] === k) && !R.has(c[1]) && !kul.has(c[2]))) continue; // kararsız: bağlama
    R.set(id, k); kul.add(k); }
  return R;
}
// lig + takım adları; EuroLeague: adı "欧" ile başlayan turnuva ve iki takım da listede
export function ligTakim(m, B) {
  if (/[（(]W[)）]/.test(m.ev + m.dep) || /女/.test(m.lig)) return null;
  const lk = m.lig === 'NBA' ? 'nba' : m.lig === '土篮超' ? 'bsl' : /^欧/.test(m.lig) ? 'el' : null; if (!lk || !B.lig[lk]) return null;
  const bul = x => takimBul(B.lig[lk], lk, lk === 'bsl' ? x.replace(/^Medical Park\s+/i, '').replace(/^Tofa[sş]\b.*/i, 'Tofaş') : x), e = bul(m.ev), d = bul(m.dep);
  return lk === 'el' && !(e && d) ? null : { lk, e, d };
}
export async function basket365Calis(kok, now = Date.now(), al = fetch) {
  const kv = f => path.join(kok, 'kv', f), oku = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
  const yaz = (f, v) => { fs.writeFileSync(f + '.yeni', JSON.stringify(v)); fs.renameSync(f + '.yeni', f); };
  const B = oku(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'basket.json'), { lig: {} });
  const D = oku(kv('basket_365.json'), { z: 0, m: {} }), A = oku(kv('basket_365_arsiv.json'), []); let hata = null, yeni = 0, kilit = 0, skor = 0;
  const yakin = Object.values(D.m).some(m => m.ko > now && m.ko - now <= 11 * DK);
  if (now >= (D.dur || 0) && now - D.z >= (yakin ? 1.5 : 5) * DK) try {
    const getir = async f => { const r = await al(KOK + f, { headers: { 'user-agent': UA, referer: 'https://lq3.titan007.com/nba.htm' }, signal: AbortSignal.timeout(15e3) }); if (!r.ok) { if (r.status === 403 || r.status === 429) D.dur = now + 2 * SA; throw new Error('HTTP ' + r.status); }
      const b = new Uint8Array(await r.arrayBuffer()); try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('gb18030').decode(b); } }; // liste GBK, oran dosyası UTF-8
    D.z = now; const L = macListesi(await getir('today.xml'), now); D.liste = L.length; const O = oranlar(await getir('nbaGoal8.xml'));
    const N = oku(kv('basket_bulten.json'), { m: {} }).m, bagli = new Set(Object.values(D.m).map(m => m.n).filter(Boolean));
    const E = nesineEsle(L.filter(x => O.has(x.id) && x.durum === 0 && now < x.ko && !(D.m[x.id] || {}).n).map(x => ({ ...x, p: O.get(x.id).p })), Object.fromEntries(Object.entries(N).filter(([k, m]) => !m.kilit && !bagli.has(k)))); D.eslesen = Object.values(D.m).filter(m => m.n).length + E.size;
    for (const x of L) {
      const nk = E.get(x.id), nm = nk && N[nk]; let m = D.m[x.id]; if (!m) { const t = ligTakim(x, B) || (nm && { lk: null, e: null, d: null }); if (!t || !O.has(x.id) || x.durum !== 0 || now >= x.ko) continue; m = D.m[x.id] = { ...t, lig: AD[t.lk] || nm.lig, ev: t.e || (nm || x).ev, dep: t.d || (nm || x).dep, ac: {} }; yeni++; }
      if (nk && !m.n) m.n = nk;
      if (x.ms && !m.ms) { m.ms = x.ms; m.iy = x.iy; }
      if (m.kilit) continue; m.ko = x.ko; const o = O.get(x.id);
      if (o && x.durum === 0 && now < m.ko) { m.gu = { ...(m.gu || {}), ...o.p }; m.ac = { ...o.p, ...m.ac }; m.al = m.al || o.ac; m.z = now; }
    }
  } catch (e) { hata = String(e.message || e); }
  for (const [k, m] of Object.entries(D.m)) {
    if (!m.kilit && now >= m.ko) { m.kilit = 1; kilit++; if (m.gu && !A.some(r => r.k === k)) A.push({ k, t: gunu(m.ko), s: saati(m.ko), lk: m.lk, lig: m.lig, n: m.n, ev: m.ev, dep: m.dep, e: m.e, d: m.d, ac: m.ac, kp: m.gu, al: m.al }); }
    if (m.ms) { const r = A.find(r => r.k === k); if (r && !r.ms) { r.ms = m.ms; if (m.iy) r.iy = m.iy; skor++; } }
    if (now - m.ko > 36 * SA) delete D.m[k];
  }
  for (const r of A) { // yedek: skor takım verisinden
    if (r.ms || !r.e || !r.d || !B.lig[r.lk] || now - Date.parse(r.t) > 45 * 864e5 || now - Date.parse(r.t) < 864e5) continue;
    const x = (B.lig[r.lk].skor || []).filter(g => g[1] === r.e && g[2] === r.d && (r.lk !== 'nba' || Math.abs(Date.parse(g[0]) - Date.parse(r.t)) <= 864e5)).pop();
    if (x) { r.ms = [x[3], x[4]]; if (x[5] != null) r.iy = [x[5], x[6]]; skor++; }
  }
  D.hata = hata; yaz(kv('basket_365.json'), D); if (kilit || skor) yaz(kv('basket_365_arsiv.json'), A);
  // siteye: iddaa bülteniyle aynı dosyada ayrı liste; aynı maçın iddaa kaydı anahtarla bağlanır
  const pF = path.join(kok, 'public', 'basket_bulten.json'), P = oku(pF, { z: now, maclar: [] });
  P.b365 = Object.entries(D.m).filter(([, m]) => m.gu && now - m.ko < 3 * SA).sort((a, b) => a[1].ko - b[1].ko).map(([k, m]) => {
    const i = (m.n && P.maclar.find(x => x.k === m.n)) || m.e && m.d && P.maclar.find(x => x.lk === m.lk && x.e === m.e && x.d === m.d && Math.abs(x.ko - m.ko) < 6 * SA);
    return { k: 'b' + k, ko: m.ko, t: gunu(m.ko), s: saati(m.ko), lig: m.lig, ev: m.ev, dep: m.dep, lk: m.e && m.d ? m.lk : null, l2: m.lk, e: m.e, d: m.d, o: m.gu, ac: m.ac, ...(i ? { i: i.k } : {}) };
  });
  yaz(pF, P);
  return { mac: P.b365.length, yeni, kilit, skor, arsiv: A.length, ...(hata ? { hata } : {}) };
}
