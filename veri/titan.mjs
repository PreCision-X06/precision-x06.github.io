// Pinnacle + Crown (SingBet fiyatlaması) oranları: Titan007 (1x2d.titan007.com)
// - Titan'ın günlük maç listesini (Pekin günü) alır, bültendeki maçla başlama saati + İngilizce takım adı benzerliğiyle eşler
// - Açılış: Pinnacle ve Crown'un ilk oranı; kapanış: maça 24 saat kalandan itibaren 30 dk'da bir + son 10 dk'da her durumda
// - m.pn / m.cr = { ac, gu, kp, guZ }; maç başlayınca gu → kp kilitlenir
import fs from 'node:fs';
import path from 'node:path';
import { benzer } from './flash.mjs';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const DK = 60e3, TZ = 3 * 3600e3, ISTEK_MAX = 300;
const istTarih = ms => new Date(ms + TZ).toISOString().slice(0, 10);
const BURO = [['pn', 'Pinnacle'], ['cr', 'Crown']];

export function listeAyristir(txt) {
  const yil = (String(txt).match(/firstschematchtime="(\d{4})/) || [])[1];
  const out = [];
  for (const m of String(txt).matchAll(/A\[\d+\]="([^"]*)"/g)) {
    const f = m[1].split('^'), id = f[0], saat = f.find(x => /^\d{2}:\d{2}$/.test(x)), gun = f.find(x => /^\d{1,2}-\d{1,2}$/.test(x));
    if (!id || !/^\d{2}:\d{2}$/.test(saat || '') || !gun || !yil) continue;
    const [ay, g] = gun.split('-').map(Number), [h, dk] = saat.split(':').map(Number);
    let ko = Date.UTC(+yil, ay - 1, g, h - 8, dk); // Pekin saati (UTC+8)
    out.push({ id, ko });
  }
  return out;
}

// bf.titan007.com günlük sayfaları (Next_ = gelecek maçlar '12-18 12:30', Over_ = bitenler '18日23:15'; Pekin saati)
export function gunSayfasi(txt, yil, ay, gun0) {
  const out = [];
  for (const m of String(txt).matchAll(/sId='(\d+)'[^>]*>([\s\S]*?)<\/tr>/g)) {
    let a = ay, y = yil, g, h, dk;
    const z1 = m[2].match(/<td>(\d{1,2})-(\d{1,2}) (\d{2}):(\d{2})<\/td>/), z2 = m[2].match(/<td>(\d{1,2})日(\d{2}):(\d{2})<\/td>/);
    if (z1) { a = +z1[1]; g = +z1[2]; h = +z1[3]; dk = +z1[4]; if (a < ay - 6) y++; }
    else if (z2) { g = +z2[1]; h = +z2[2]; dk = +z2[3]; if (g < gun0 - 15) { a++; if (a > 12) { a = 1; y++; } } }
    else continue;
    out.push({ id: m[1], ko: Date.UTC(y, a - 1, g, h - 8, dk) });
  }
  return out;
}

export function oranAyristir(txt) {
  const t = String(txt), o = {};
  const g = (t.match(/game=Array\(([\s\S]*?)\);/) || [])[1] || '';
  for (const s of g.matchAll(/"([^"]*)"/g)) {
    const p = s[1].split('|'), ad = p[2];
    const b = BURO.find(x => x[1] === ad); if (!b) continue;
    const ac = [p[3], p[4], p[5]].map(Number), gu = [p[10], p[11], p[12]].map(Number);
    o[b[0]] = { ac: ac.every(x => x > 1) ? ac : null, gu: gu.every(x => x > 1) ? gu : null };
  }
  const v = k => (t.match(new RegExp(`var ${k}="([^"]*)"`)) || [])[1] || '';
  return { ev: v('hometeam'), dep: v('guestteam'), lig: v('matchname'), o };
}

// Alt/Üst: m.titan007.com (Crown 3, Pinnacle 47). Ana çizgi 2.5 değilse adil toplam gol beklentisi üzerinden 2.5'e çevrilir (marj korunur)
const poi = l => { const p = [Math.exp(-l)]; for (let k = 1; k < 16; k++) p.push(p[k - 1] * l / k); return p; };
const ustPay = (l, L) => { // Asya çizgisinde adil üst olasılığı (iadeler çıkarılmış)
  const p = poi(l), bir = h => { let k = 0, y = 0; p.forEach((v, g) => { if (g > h) k += v; else if (g < h) y += v; }); return [k, y]; };
  const [a, b] = L * 2 % 1 ? [bir(L - 0.25), bir(L + 0.25)] : [bir(L), bir(L)]; const k = a[0] + b[0], y = a[1] + b[1]; return k / (k + y); };
export function ou25(u, L, a) { // u, a: Hong Kong oranı (kâr) → ondalık [üst, alt] 2.5
  u = +u + 1; a = +a + 1; L = +L; if (!(u > 1.05 && a > 1.05 && u < 20 && a < 20 && L >= 1 && L <= 6)) return null;
  if (L === 2.5) return [+u.toFixed(2), +a.toFixed(2)];
  const M = 1 / u + 1 / a, h = 1 / u / M; let lo = 0.2, hi = 9; for (let k = 0; k < 40; k++) { const c = (lo + hi) / 2; if (ustPay(c, L) < h) lo = c; else hi = c; }
  const q = ustPay((lo + hi) / 2, 2.5), r = [+(1 / (q * M)).toFixed(2), +(1 / ((1 - q) * M)).toFixed(2)]; return r.every(x => x > 1.01 && x < 60) ? r : null; }
export function ouAyristir(txt) {
  let j; try { j = JSON.parse(txt); } catch { return {}; } const o = {};
  for (const c of j.companies || []) { const k = { 3: 'cr', 47: 'pn' }[c.companyId]; if (!k) continue;
    const sec = (x, y, z) => { const D = (c.details || []).filter(d => d[y] > 0).sort((p, q) => Math.abs(p[y] - 2.5) - Math.abs(q[y] - 2.5) || p.num - q.num)[0]; return D ? ou25(D[x], D[y], D[z]) : null; };
    o[k] = { ac: sec('firstHomeOdds', 'firstDrawOdds', 'firstAwayOdds'), gu: sec('homeOdds', 'drawOdds', 'awayOdds') }; }
  return o; }

export async function titanCalis(kok, now = Date.now(), al = fetch) {
  const kv = path.join(kok, 'kv'), pub = path.join(kok, 'public');
  const oku = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(kv, f), 'utf8')); } catch { return d; } };
  const yaz = (f, v) => fs.writeFileSync(path.join(kv, f), JSON.stringify(v));
  const durum = oku('tt_durum.json', { z: 0, liste: [], ad: {}, log: [] });
  const yavas = now < (durum.yavasBitis || 0);
  let istek = 0, hata = null;
  const getir = async (u, ref) => {
    if (istek >= ISTEK_MAX) throw new Error('tur sınırı');
    if (istek) await new Promise(r => setTimeout(r, 350));
    istek++;
    const r = await al(u, { headers: { 'user-agent': UA, referer: ref } });
    if (r.status === 404) return ''; // bu maçın oran dosyası yok
    if (!r.ok) { const e = new Error('HTTP ' + r.status); e.kod = r.status; throw e; }
    return r.text();
  };
  const sorun = e => { hata = String(e.message || e); if (e.kod === 403 || e.kod === 429) { durum.yavasBitis = now + 2 * 3600e3; hata += ' (yavaş mod 2 saat)'; } };
  const js = id => getir(`https://1x2d.titan007.com/${id}.js`, `https://1x2.titan007.com/oddslist/${id}.htm`);
  const ozet = { eslenen: 0, pn: 0, cr: 0, kapanis: 0, au: 0 }; let ouHata = null;
  try {
    // 1) Titan maç listesi (30 dk'da bir)
    if (now - durum.z > (yavas ? 90 : 30) * DK || durum.v2 !== 3) {
      durum.v2 = 3;
      const L = new Map();
      try { for (const x of listeAyristir(await getir(`https://live.titan007.com/vbsxml/bfdata_ut.js?r=007${now}`, 'https://live.titan007.com/'))) L.set(x.id, x); } catch (e) { if (/tur sınırı/.test(e.message)) throw e; }
      // ertesi günlerin fikstürü (Pekin günü): bugün + 2 gün
      for (let k = 0; k <= 2; k++) {
        const d = new Date(now + 8 * 3600e3 + k * 864e5), y = d.getUTCFullYear(), a = d.getUTCMonth() + 1, g = d.getUTCDate();
        const ad = `${y}${String(a).padStart(2, '0')}${String(g).padStart(2, '0')}`;
        try { for (const x of gunSayfasi(await getir(`https://bf.titan007.com/football/Next_${ad}.htm`, 'https://live.titan007.com/'), y, a, g)) if (!L.has(x.id)) L.set(x.id, x); }
        catch (e) { if (/tur sınırı/.test(e.message)) throw e; }
      }
      if (L.size) { durum.liste = [...L.values()].filter(x => x.ko > now - 3 * 3600e3); durum.z = now; }
    }
    const kullanilan = new Set();
    for (const t of [istTarih(now), istTarih(now + 864e5)]) {
      const g = oku(`gun_${t}.json`, null); if (!g || !g.m) continue;
      const ms = Object.values(g.m).filter(m => !m.iptal && !m.bitti);
      ms.forEach(m => m.tt && kullanilan.add(m.tt));
      let degisti = false;
      // son 10 dk'daki maçlar önce
      ms.sort((x, y) => ((x.ko - now <= 10.5 * DK && x.ko > now) ? 0 : 1) - ((y.ko - now <= 10.5 * DK && y.ko > now) ? 0 : 1) || x.ko - y.ko);
      try { for (const m of ms) {
        // kilit: maç başladıysa son oran kapanış
        if (m.kilit) { for (const [k] of BURO) if (m[k] && m[k].gu && !m[k].kp) { m[k].kp = m[k].gu; m[k].kpAU = m[k].guAU || null; m[k].kZ = m.ko; degisti = true; } continue; }
        if (m.ko <= now) continue;
        // 2) eşleme: aynı başlama saati (±15 dk) + İngilizce ad benzerliği (Flashscore adları)
        if (!m.tt && m.ttYokZ !== durum.z) m.ttYok = 0; // liste yenilenince yeniden dene
        if (!m.tt && !(m.ttYok >= 3)) {
          const [fe, fd] = String(m.fsAd || '').split(' - '), ev = fe || m.h, dep = fd || m.a;
          const aday = durum.liste.filter(x => Math.abs(x.ko - m.ko) <= 15 * DK && !kullanilan.has(x.id));
          if (!aday.length) continue;
          let iyi = null, ikinci = 0;
          for (const x of aday) {
            let a = durum.ad[x.id];
            if (!a) { const p = oranAyristir(await js(x.id)); a = durum.ad[x.id] = [p.ev, p.dep, now]; }
            const puan = benzer(ev, a[0]) + benzer(dep, a[1]);
            if (!iyi || puan > iyi[1]) { ikinci = iyi ? iyi[1] : 0; iyi = [x.id, puan]; } else if (puan > ikinci) ikinci = puan;
          }
          if (iyi && iyi[1] >= 0.9 && iyi[1] - ikinci >= 0.25) { m.tt = iyi[0]; kullanilan.add(iyi[0]); degisti = true; }
          else { m.ttYok = (m.ttYok || 0) + 1; m.ttYokZ = durum.z; degisti = true; continue; }
        }
        if (!m.tt) continue;
        // 3) oranlar
        const kalan = m.ko - now, eksik = BURO.some(([k]) => !(m[k] && m[k].ac));
        const kapanis = (kalan <= 10.5 * DK && now - (m.ttGuZ || 0) > 4 * DK) || (kalan <= 24 * 60 * DK && now - (m.ttGuZ || 0) >= 30 * DK);
        const acilis = eksik && now - (m.ttDen || 0) > (yavas ? 120 : 60) * DK;
        const ouGerek = !m.ouZ && BURO.some(([k]) => m[k] && m[k].ac);
        if (!kapanis && !acilis && !ouGerek) continue;
        const p = kapanis || acilis ? oranAyristir(await js(m.tt)) : { o: {} }; if (kapanis || acilis) m.ttDen = now; if (p.lig) m.ttL = p.lig; degisti = true;
        if (kapanis) m.ttGuZ = now;
        for (const [k] of BURO) {
          const x = p.o[k]; if (!x) continue;
          const b = m[k] || (m[k] = {});
          if (x.ac && !b.ac) { b.ac = x.ac; ozet[k]++; }
          if (kapanis && x.gu) { if (String(b.gu) !== String(x.gu)) b.guZ = now; b.gu = x.gu; ozet.kapanis++; }
        }
        // 2.5 Alt/Üst: açılış bulunana kadar saatte bir; güncel oran 2 saatte bir ve son 10 dk'da
        const ouEk = BURO.some(([k]) => m[k] && m[k].ac && !m[k].acAU);
        if (now - (m.ouZ || 0) > (ouEk ? 60 : 120) * DK || (kalan <= 10.5 * DK && now - (m.ouZ || 0) > 4 * DK)) try {
          const q = ouAyristir(await getir(`https://m.titan007.com/HandicapDataInterface.ashx?scheid=${m.tt}&type=1&oddskind=1&isHalf=0`, `https://m.titan007.com/overunder/${m.tt}.htm`)); m.ouZ = now;
          for (const [k] of BURO) if (q[k] && m[k]) { if (q[k].ac && !m[k].acAU) { m[k].acAU = q[k].ac; ozet.au++; } if (q[k].gu) m[k].guAU = q[k].gu; }
        } catch (e) { if (/tur sınırı/.test(e.message)) throw e; m.ouZ = now; ouHata = String(e.message || e); }
      }
      } finally { if (degisti) yaz(`gun_${t}.json`, g); }
      ozet.eslenen += ms.filter(m => m.tt).length;
    }
  } catch (e) { if (!/tur sınırı/.test(String(e.message))) sorun(e); }
  // ad önbelleğini buda (3 gün)
  for (const [k, v] of Object.entries(durum.ad)) if (now - v[2] > 3 * 864e5) delete durum.ad[k];
  if (hata) { durum.log.unshift(istTarih(now) + ' ' + hata); durum.log.length = Math.min(durum.log.length, 30); }
  yaz('tt_durum.json', durum);
  fs.writeFileSync(path.join(pub, 'titan_durum.json'), JSON.stringify({ kaynak: 'Titan007 (Pinnacle, Crown)', z: now, liste: durum.liste.length, istek, ...ozet, ouHata, yavas: yavas ? 1 : 0, kayit: durum.log.slice(0, 10) }));
  return { istek, ...ozet, hata };
}
