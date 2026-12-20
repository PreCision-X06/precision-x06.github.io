// 💎 Seçki karnesi: geçmiş günlerde Seçki'ye giren maçlar ve sonuçları (sitedeki kodla, aynı eşiklerle).
// 20.12.2026'dan itibaren (v3): 6+ ve 2/1 V3 Plus / v68 V3, 1/2 Chrono-X — site kodu secki_motor.mjs ile tarayıcısız çalıştırılır (PX_SIFRE gerekir).
// Biten her gün bir kez hesaplanır (kv/secki_gun_<tarih>.json), son 30 gün public/secki_karne.json'da toplanır.
import fs from 'node:fs';
import path from 'node:path';
import { motorKur } from './secki_motor.mjs';
const SURUM = 3, TUR_GUN = 1, YENI_GUN = process.env.SECKI_YENI_GUN || '2026-12-21'; // bu günden önceki günler eski (v2, Chrono-X) kayıtlarıyla kalır // her turda en çok 1 gün hesaplanır (V3 çekirdeği ağır)

// Sitedeki Chrono-X kodunu index.html'den al: model ve eşikler tek kaynakta kalsın
function chronoYukle() {
  const s = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'index.html'), 'utf8');
  const i = s.indexOf('const CHRONO='), j = s.indexOf('/* ---------- 🎯 Reversal v2', i);
  const k = s.indexOf('const SECKI_ESIK='), l = s.indexOf(';', k);
  const a = s.indexOf('const RD_DIS'), b = s.indexOf('\n', s.indexOf('const ligUygun', a));
  const h = s.indexOf('const HARIC_TARIH='), h2 = s.indexOf(';', h);
  const u = s.indexOf('const SECKI_UYGUN='), u2 = s.indexOf('\n', u);
  if (i < 0 || j < 0 || k < 0 || a < 0 || h < 0 || u < 0) throw new Error('Chrono-X / lig kodu index.html içinde bulunamadı');
  return new Function(s.slice(i, j) + '\n' + s.slice(k, l + 1) + '\n' + s.slice(a, b) + '\n' + s.slice(h, h2 + 1) + '\n' + s.slice(u, u2) + '\nreturn {chronoHesapla, CHRONO, SECKI_ESIK, ligUygun, HAZIRLIK_RE, SECKI_UYGUN};')();
}

const BURO = { b: null, w: 'bw', f: 'bf', p: 'pn', c: 'cr' };
const skor = x => { const m = String(x || '').match(/^(\d+)\s*-\s*(\d+)$/); return m ? [+m[1], +m[2]] : null; };

export function seckiDegerlendir(C, ac, kp) {
  const out = {};
  for (const faz of ['sabah', 'kapanis']) {
    const o = faz === 'sabah' ? ac : kp; if (!o || !o.every(v => +v > 1.01)) continue;
    const r = C.chronoHesapla(o.map(Number), faz === 'kapanis'), B = C.CHRONO.base, b6 = faz === 'kapanis' ? C.CHRONO.baseK6 : B['6'], E = C.SECKI_ESIK[faz];
    out[faz] = { t21: r.kal.t21 / B['21'] >= E.t21, alti: r.kal.alti / b6 >= E.alti, t12: r.m.t12 / B['12'] >= E.t12 };
  }
  return out;
}

export async function seckiCalis(kok) {
  const kv = path.join(kok, 'kv'), pub = path.join(kok, 'public');
  const bugun = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  let C; try { C = chronoYukle(); } catch (e) { return { hata: e.message }; }
  const gunler = fs.readdirSync(kv).map(f => (f.match(/^gun_(\d{4}-\d{2}-\d{2})\.json$/) || [])[1]).filter(d => d && d < bugun).sort().slice(-30);
  let yeni = 0, M = null;
  const surum = d => { try { return JSON.parse(fs.readFileSync(path.join(kv, `secki_gun_${d}.json`), 'utf8')).v; } catch { return 0; } };
  // V3 çekirdeği ağır (bir gün ≈ 5-7 dk): yalnız gece 03:00-07:00 arası (İstanbul) hesaplanır, gündüz oran döngüsünü bekletmesin
  const saat = new Date(Date.now() + 3 * 3600e3).getUTCHours(), gece = (saat >= 3 && saat < 7) || process.env.SECKI_HER_SAAT;
  for (const d of [...gunler].reverse()) {
    if (!gece) break;
    const hedef = path.join(kv, `secki_gun_${d}.json`); if (d < YENI_GUN || surum(d) === SURUM) continue;
    if (yeni >= TUR_GUN) break;
    try { M = M || await motorKur(); } catch (e) { return { hata: 'motor: ' + e.message }; }
    const sonuc = {}, is = [];
    // site ile aynı: büro bültenlerinde yalnız Nesine bülteninde olan (Radar iddaa lig filtresinden geçen) maçlar
    let NK = null; try { const gi = JSON.parse(fs.readFileSync(path.join(kv, `iddaa_gun_${d}.json`), 'utf8')).m || {};
      NK = new Set(Object.values(gi).filter(x => C.ligUygun(x.lig || '') && C.SECKI_UYGUN(x.ev, x.dep, x.lig, [9, 9, 9])).map(x => String(x.kod))); } catch {}
    const ekle = (k, ac, kp, iy, ms, ev, dep, lig, au) => {
      const a = skor(iy), b = skor(ms); if (!a || !b || !C.SECKI_UYGUN(ev, dep, lig, ac)) return;
      is.push([k, ac, kp, au || null, a, b]); };
    const isle = async (k, ac, kp, au, a, b) => {
      const y = { t21: a[0] < a[1] && b[0] > b[1], t12: a[0] > a[1] && b[0] < b[1], alti: b[0] + b[1] >= 6 };
      const s = await M.degerlendir(k, ac, kp, au), R = sonuc[k] || (sonuc[k] = {});
      for (const ol of ['t21', 't12', 'alti']) {
        const z = R[ol] || (R[ol] = { sabah: [0, 0], onayli: [0, 0], tum: [0, 0] });
        z.tum[0]++; if (y[ol]) z.tum[1]++;
        if (s.sabah && s.sabah[ol]) { z.sabah[0]++; if (y[ol]) z.sabah[1]++; if (s.kapanis && s.kapanis[ol]) { z.onayli[0]++; if (y[ol]) z.onayli[1]++; } }
      }
    };
    try {
      const g = JSON.parse(fs.readFileSync(path.join(kv, `gun_${d}.json`), 'utf8')).m || {};
      for (const m of Object.values(g)) {
        if (m.st !== 'bitti' || m.iptal || C.HAZIRLIK_RE.test((m.c || '') + ' ' + (m.l || ''))) continue;
        if (NK && NK.size && !(m.iddaa != null && NK.has(String(m.iddaa)))) continue;
        for (const [k, alan] of Object.entries(BURO)) { const x = alan ? m[alan] : m; if (x && x.ac) ekle(k, x.ac, x.kp, m.iy, m.ms, m.h, m.a, m.l, k === 'b' ? m.acAU : null); }
      }
    } catch {}
    try {
      const g = JSON.parse(fs.readFileSync(path.join(kv, `iddaa_gun_${d}.json`), 'utf8')).m || {};
      for (const m of Object.values(g)) if (m.bitti && m.ac && C.ligUygun(m.lig || '') && !C.HAZIRLIK_RE.test(m.lig || '')) ekle('i', m.ac, m.kp, m.iy, m.ms, m.ev, m.dep, m.lig); // sitedeki iddaa Radar lig kuralı
    } catch {}
    is.sort((x, y) => x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0); // büro büro (arşiv değişimi az olsun)
    for (const x of is) await isle(...x);
    fs.writeFileSync(hedef, JSON.stringify({ v: SURUM, ...sonuc })); yeni++;
  }
  // son 30 günün toplamı
  const karne = { guncel: new Date().toISOString(), gunler: [], kaynak: {} };
  for (const d of gunler) {
    const f = path.join(kv, `secki_gun_${d}.json`); if (surum(d) !== (d < YENI_GUN ? 2 : SURUM)) continue; karne.gunler.push(d); // yalnız yeni kuralla hesaplanan günler
    const s = JSON.parse(fs.readFileSync(f, 'utf8'));
    for (const [k, R] of Object.entries(s)) if (k !== 'v') for (const [ol, z] of Object.entries(R)) {
      const T = ((karne.kaynak[k] ||= {})[ol] ||= { sabah: [0, 0], onayli: [0, 0], tum: [0, 0] });
      for (const a of ['sabah', 'onayli', 'tum']) { T[a][0] += z[a][0]; T[a][1] += z[a][1]; }
    }
  }
  fs.writeFileSync(path.join(pub, 'secki_karne.json'), JSON.stringify(karne));
  karne.surum = SURUM;
  return { yeni, gun: karne.gunler.length };
}
