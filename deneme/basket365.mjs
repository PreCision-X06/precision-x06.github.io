// 🏀 Basketbol Bet365 oranları: NBA, EuroLeague, Türkiye Ligi. Titan007'nin sorgusuz (robots'un izin verdiği) iki dosyası:
//   NBA/today.xml (maç listesi, skor, çeyrekler; Pekin saati) + NBA/nbaGoal8.xml (8 = Bet365: handikap, toplam, galibiyet; maç öncesi son oran)
// o / ac biçimi iddaa ile aynı: ms [1,2] · h [ev çizgisi, ev, dep] · t [çizgi, Alt, Üst]. ac: ilk görülen oran. al: dosyadaki açılış çizgisi (güvenilirliği doğrulanmadı, yalnız kayıt).
// Arşiv: kv/basket_365_arsiv.json (maç başlayınca kapanış kilitlenir, bitince skor ve İY işlenir)
import fs from 'node:fs';
import path from 'node:path';
import { takimBul } from './basket.mjs';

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
    for (const x of L) {
      let m = D.m[x.id]; if (!m) { const t = ligTakim(x, B); if (!t || !O.has(x.id) || x.durum !== 0 || now >= x.ko) continue; m = D.m[x.id] = { ...t, lig: AD[t.lk], ev: t.e || x.ev, dep: t.d || x.dep, ac: {} }; yeni++; }
      if (x.ms && !m.ms) { m.ms = x.ms; m.iy = x.iy; }
      if (m.kilit) continue; m.ko = x.ko; const o = O.get(x.id);
      if (o && x.durum === 0 && now < m.ko) { m.gu = { ...(m.gu || {}), ...o.p }; m.ac = { ...o.p, ...m.ac }; m.al = m.al || o.ac; m.z = now; }
    }
  } catch (e) { hata = String(e.message || e); }
  for (const [k, m] of Object.entries(D.m)) {
    if (!m.kilit && now >= m.ko) { m.kilit = 1; kilit++; if (m.gu && !A.some(r => r.k === k)) A.push({ k, t: gunu(m.ko), s: saati(m.ko), lk: m.lk, ev: m.ev, dep: m.dep, e: m.e, d: m.d, ac: m.ac, kp: m.gu, al: m.al }); }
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
    const i = m.e && m.d && P.maclar.find(x => x.lk === m.lk && x.e === m.e && x.d === m.d && Math.abs(x.ko - m.ko) < 6 * SA);
    return { k: 'b' + k, ko: m.ko, t: gunu(m.ko), s: saati(m.ko), lig: m.lig, ev: m.ev, dep: m.dep, lk: m.e && m.d ? m.lk : null, l2: m.lk, e: m.e, d: m.d, o: m.gu, ac: m.ac, ...(i ? { i: i.k } : {}) };
  });
  yaz(pF, P);
  return { mac: P.b365.length, yeni, kilit, skor, arsiv: A.length, ...(hata ? { hata } : {}) };
}
