// İY/MS oran arşivi (futbol): zaten indirilen iddaa bülteninden; ek istek atmaz, siteye/gruba bir şey vermez.
// 9 seçenekli pazarlar pazar koduyla saklanır { kod: [N1..N9] }; açılış = ilk görülen, kapanış = maçtan önceki son oran.
import fs from 'node:fs';
import path from 'node:path';
const TZ = 3 * 3600e3, gunu = t => new Date(t + TZ).toISOString().slice(0, 10);
export function dokuzlu(MA) {
  const p = {};
  for (const m of MA || []) { const o = m.OCA || []; if (o.length !== 9) continue;
    const v = Array.from({ length: 9 }, (_, i) => +(o.find(x => x.N === i + 1) || {}).O || 0); if (v.some(x => x > 1)) p[m.MTID] = v; }
  return p;
}
export function iymsCalis(kok, j, now = Date.now()) {
  const f = n => path.join(kok, 'kv', n), oku = (n, d) => { try { return JSON.parse(fs.readFileSync(f(n), 'utf8')); } catch { return d; } };
  const yaz = (n, v) => { fs.writeFileSync(f(n) + '.yeni', JSON.stringify(v)); fs.renameSync(f(n) + '.yeni', f(n)); };
  const D = oku('iyms_acik.json', { m: {} }); let yeni = 0, skor = 0, degisti = false;
  const lig = new Map((j?.sg?.LA || []).map(l => [String(l.LID), l.N]));
  for (const e of j?.sg?.EA || []) {
    if (e.TYPE !== 1 || !e.HN || !e.AN || !e.ESD || now >= +e.ESD) continue;
    const p = dokuzlu(e.MA); if (!Object.keys(p).length) continue;
    const k = String(e.C), m = D.m[k] || (yeni++, D.m[k] = { ev: String(e.HN).trim(), dep: String(e.AN).trim(), lig: lig.get(String(e.LC)) || '', az: now, ac: {} });
    if (JSON.stringify(m.gu) !== JSON.stringify(p) || m.ko !== +e.ESD) { m.ko = +e.ESD; m.gu = p; m.gz = now; degisti = true; }
    m.ac = { ...p, ...m.ac };
  }
  // biten maç: skor iddaa gün dosyasından (aynı iddaa kodu), kayıt ay dosyasına geçer
  const gun = {}, ay = {};
  for (const [k, m] of Object.entries(D.m)) {
    if (now < m.ko + 95 * 60e3) continue;
    const t = gunu(m.ko), g = gun[t] || (gun[t] = oku(`iddaa_gun_${t}.json`, { m: {} })), s = g.m[k];
    if (s?.bitti && s.iy && s.ms && !s.supheli) {
      const a = 'iyms_' + t.slice(0, 7) + '.json', A = ay[a] || (ay[a] = oku(a, {}));
      A[k] = { t, lig: m.lig, ev: m.ev, dep: m.dep, iy: s.iy, ms: s.ms, o: [s.ac || null, s.kp || null], au: [s.acAU || null, s.kpAU || null], az: m.az, gz: m.gz, ac: m.ac, kp: m.gu };
      delete D.m[k]; skor++; degisti = true;
    } else if (now - m.ko > 3 * 864e5) { delete D.m[k]; degisti = true; }
  }
  for (const [a, v] of Object.entries(ay)) yaz(a, v);
  if (degisti) yaz('iyms_acik.json', D);
  return { acik: Object.keys(D.m).length, yeni, skor };
}
// Sürpriz pazarı açık mı (1/2, 2/1 = pazar 5'in 3. ve 7. seçeneği; 6+ = toplam gol pazarının son seçeneği). Bir kez açıldıysa açık sayılır (maça yakın askıya alınabilir).
// kv/nesine_acik.json: { z, m: { kod: { ko, iy, tg } } }
export function pazarCalis(kok, j, now = Date.now()) {
  const f = path.join(kok, 'kv', 'nesine_acik.json'); let D = { m: {} }; try { D = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { }
  const EA = j?.sg?.EA; if (!Array.isArray(EA) || !EA.length) return { bulten: 0 };
  for (const e of EA) {
    if (e.TYPE !== 1 || !e.ESD) continue; const q = D.m[String(e.C)] ||= {}; q.ko = +e.ESD;
    const p = dokuzlu(e.MA)['5']; if (p && p[2] > 1 && p[6] > 1) q.iy = 1;
    const g = (e.MA || []).find(m => m.MTID === 43 && (m.OCA || []).length === 4); if (g && g.OCA.some(x => x.N === 4 && +x.O > 1)) q.tg = 1; delete q.d4; // 43 = 0-1 / 2-3 / 4-5 / 6+ (6+ modeliyle doğrulandı: r=.98)
  }
  for (const [k, q] of Object.entries(D.m)) if (now - q.ko > 2 * 864e5) delete D.m[k];
  D.z = now; fs.writeFileSync(f + '.yeni', JSON.stringify(D)); fs.renameSync(f + '.yeni', f);
  const v = Object.values(D.m); return { mac: v.length, iy: v.filter(x => x.iy).length, tg: v.filter(x => x.tg).length };
}
