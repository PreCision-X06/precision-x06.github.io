// 📦 İddaa bütün pazarlar arşivi (02.01.2027): zaten indirilen Nesine bülteninden, ek istek yok; siteye ve gruba bir şey vermez.
// <veri-dalı>/tum/<maç günü>.json : satır başına bir maç. { kod, ev, dep, lig, ko, az, ilk, ac:{pazar:[oranlar]}, kp:{...}, gz, iy, ms }
//   pazar anahtarı = MTID ya da MTID@SOV (çizgi: 2.5, handikap...); oranlar N sırasıyla (N1, N2, ...), olmayan 0.
//   ac = pazarın bültende İLK görüldüğü oran; kp = maça en çok 20 dk kala görülen son oran. ilk:1 = kayıt başladığında zaten bültendeydi (gerçek açılış olmayabilir)
// Günü 2 gün geçen dosya sıkıştırılır: tum/<gün>.json.gz
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
const gunu = t => new Date(t + 3 * 3600e3).toISOString().slice(0, 10), DK = 60e3;
export function pazarlar(MA) {
  const p = {};
  for (const m of MA || []) {
    const L = (m.OCA || []).filter(x => Number.isInteger(+x.N) && +x.N > 0 && +x.N <= 60); if (!L.length || m.MTID == null) continue;
    const v = Array(Math.max(...L.map(x => +x.N))).fill(0); for (const x of L) { const o = parseFloat(String(x.O).replace(',', '.')); if (o > 1) v[+x.N - 1] = o; }
    if (v.some(Boolean)) p[m.MTID + (m.SOV ? '@' + m.SOV : '')] = v;
  }
  return p;
}
const oku = f => { try { return new Map(fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => { const x = JSON.parse(l); return [x.kod, x]; })); } catch (e) { if (e.code === 'ENOENT') return new Map(); throw e; } }; // bozuk dosyanın üstüne yazılmaz
const yaz = (f, M) => { fs.writeFileSync(f + '.yeni', [...M.values()].sort((a, b) => a.ko - b.ko || (a.kod < b.kod ? -1 : 1)).map(x => JSON.stringify(x)).join('\n') + '\n'); fs.renameSync(f + '.yeni', f); };

export function tumCalis(kok, j, now = Date.now()) {
  const dir = path.join(kok, 'tum'); fs.mkdirSync(dir, { recursive: true });
  const dF = path.join(dir, 'durum.json'); let D; try { D = JSON.parse(fs.readFileSync(dF, 'utf8')); } catch { D = null; }
  const ilk = !D; D = D || { bas: now, mac: 0, gercek: 0, biten: 0 }; const once = JSON.stringify(D), G = {}, deg = new Set(), o = { yeni: 0, kapanis: 0, skor: 0 };
  const gun = t => G[t] || (G[t] = fs.existsSync(path.join(dir, t + '.json.gz')) ? new Map() : oku(path.join(dir, t + '.json')));
  const EA = (j?.sg?.EA || []).filter(e => e.TYPE === 1 && e.HN && e.AN && +e.ESD > now), lig = new Map((j?.sg?.LA || []).map(l => [String(l.LID), l.N]));
  for (const e of EA) {
    const p = pazarlar(e.MA); if (!Object.keys(p).length) continue;
    const kod = String(e.C), t = gunu(+e.ESD); let M = gun(t), m = M.get(kod);
    if (!m) for (const d of [-1, 1, -2, 2]) { const t2 = gunu(+e.ESD + d * 864e5), M2 = fs.existsSync(path.join(dir, t2 + '.json')) ? gun(t2) : null; if (M2 && M2.has(kod)) { m = M2.get(kod); M2.delete(kod); M.set(kod, m); deg.add(t2).add(t); break; } } // maçın günü değişti
    if (!m) { m = { kod, ev: String(e.HN).trim(), dep: String(e.AN).trim(), lig: lig.get(String(e.LC)) || '', ko: +e.ESD, az: now, ...(ilk ? { ilk: 1 } : {}), ac: {} }; M.set(kod, m); o.yeni++; D.mac++; if (!ilk) D.gercek++; }
    if (m.ko !== +e.ESD) { m.ko = +e.ESD; deg.add(t); }
    for (const [k, v] of Object.entries(p)) { const a = m.ac[k]; if (!a) { m.ac[k] = v; deg.add(t); } else for (let i = 0; i < v.length; i++) if (v[i] && !a[i]) { a[i] = v[i]; deg.add(t); } }
    for (const k in m.ac) for (let i = 0; i < m.ac[k].length; i++) m.ac[k][i] ||= 0;
    if (m.ko - now <= 20 * DK && JSON.stringify(m.kp) !== JSON.stringify(p)) { if (!m.kp) o.kapanis++; m.kp = p; m.gz = now; deg.add(t); }
  }
  // skorlar: iddaa gün dosyasından, aynı iddaa koduyla
  for (const d of [0, -1, -2]) {
    const t = gunu(now + d * 864e5); if (!fs.existsSync(path.join(dir, t + '.json'))) continue;
    let S = null; try { S = JSON.parse(fs.readFileSync(path.join(kok, 'kv', `iddaa_gun_${t}.json`), 'utf8')).m; } catch { continue; }
    for (const [k, m] of gun(t)) { const s = S[k]; if (!m.ms && s && s.bitti && s.iy && s.ms && !s.supheli) { m.iy = s.iy; m.ms = s.ms; o.skor++; D.biten++; deg.add(t); } }
  }
  for (const t of deg) if (!fs.existsSync(path.join(dir, t + '.json.gz'))) yaz(path.join(dir, t + '.json'), G[t]);
  const sinir = gunu(now - 3 * 864e5);
  for (const f of fs.readdirSync(dir)) if (/^\d{4}-\d\d-\d\d\.json$/.test(f) && f.slice(0, 10) <= sinir) { const y = path.join(dir, f); fs.writeFileSync(y + '.gz', zlib.gzipSync(fs.readFileSync(y), { level: 9 })); fs.unlinkSync(y); }
  if (!D.ornek && EA.length) { const e = EA.reduce((a, b) => (b.MA || []).length > (a.MA || []).length ? b : a); fs.writeFileSync(path.join(dir, 'ornek.json'), JSON.stringify({ sg: Object.keys(j.sg), e }, null, 1)); D.ornek = 1; } // pazar kodlarının anlamı için tek örnek
  if (EA.length && (ilk || JSON.stringify(D) !== once)) fs.writeFileSync(dF, JSON.stringify(D));
  return { ...o, toplam: D.mac };
}
