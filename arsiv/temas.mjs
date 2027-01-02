// 🧵 Yöneticiye özel "Fikstür Teması" listesi: iddaa bültenindeki maçların hangi yöntem(ler)e uyduğu.
// Kullanım: node arsiv/temas.mjs <büro ham klasörleri kökü> <veri dalı> <çıktı.json>   (TG_TOKEN ile şifreler; yoksa düz yazar: yalnız yerel deneme)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { Temas, YONTEM, donus, alti } from '../veri/temas_kural.mjs';
const [ham, vd, cikti] = process.argv.slice(2), GUN = t => Math.round(Date.parse(t + 'T00:00:00Z') / 864e5), ist = ms => new Date(ms + 108e5).toISOString().slice(0, 10);
const oku = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const sk = x => { const m = /^(\d+)\s*-\s*(\d+)$/.exec(Array.isArray(x) ? x.join('-') : String(x ?? '')); return m ? [+m[1], +m[2]] : null; };
const M = new Map(), koy = (id, g, l, h, a, iy, ms) => { if (!iy || !ms || ms[0] < iy[0] || ms[1] < iy[1] || M.has(id)) return; M.set(id, [g, l, h, a, ...iy, ...ms]); };
for (const b of ['betfair-ham', 'bwin-ham', 'wh-ham']) { const k = path.join(ham, b, 'ham'); if (!fs.existsSync(k)) continue;
  for (const f of fs.readdirSync(k).filter(x => x.endsWith('.json'))) { const j = oku(path.join(k, f)), d = j?.satir || j || {}; for (const [i, x] of Object.entries(d)) if (x?.t && x.h && x.a) koy(i, GUN(x.t), x.l, x.c + '|' + x.h, x.c + '|' + x.a, sk(x.iy), sk(x.ms)); } }
const arsivN = M.size;
const ulke = new Map(); for (const m of M.values()) { const c = m[2].split('|')[0]; ulke.set(c.toLowerCase(), c); }
// canlı günler: aynı kimlikle (Flashscore) bağlanır
const G = {}, id2 = new Map();
for (const f of fs.readdirSync(path.join(vd, 'kv')).filter(x => /^gun_\d{4}-\d\d-\d\d\.json$/.test(x)).sort()) { const gun = f.slice(4, 14); G[gun] = [];
  for (const m of Object.values(oku(path.join(vd, 'kv', f))?.m || {})) { if (!m.fs || !m.fsAd || !m.fsL || !m.fsT) continue;
    const i = m.fsAd.indexOf(' - '), [c0, ...r] = m.fsL.split(':'), c = ulke.get(c0.trim().toLowerCase()) || c0.trim(), h = c + '|' + m.fsAd.slice(0, i), a = c + '|' + m.fsAd.slice(i + 3), l = r.join(':').trim();
    id2.set(m.fsT[0], h); id2.set(m.fsT[2], a); G[gun].push({ m, h, a, l, g: GUN(gun) }); koy(m.fs, GUN(gun), l, h, a, sk(m.iy), sk(m.ms)); } }
// son 13 ayın takım formu (arşivde olmayan maçlar, kupalar): takım kimliği -> ad
const KG = oku(path.join(vd, 'kv', 'kor_gol.json')) || {};
for (const [i, x] of Object.entries(KG)) { const m = M.get(i); if (m) { id2.set(x[1], m[2]); id2.set(x[2], m[3]); } }
for (const [i, x] of Object.entries(KG)) if (x[3] != null && x[5] != null) koy(i, GUN(ist(x[0])), '', id2.get(x[1]) || '?|' + x[7], id2.get(x[2]) || '?|' + x[8], [x[5], x[6]], [x[3], x[4]]);
// Yalnız iddaa'da bütün ana oranları açık maçlar: MS(1), 2.5 (12), KG (38), toplam gol (43) ve İY/MS (5). Pazar kaydı 01.01.2027'de başladı; öncesi listelenmez.
const ACIKLAR = ['1', '12', '38', '43', '5'], BAS = '2027-01-01', acik = new Set(Object.entries(oku(path.join(vd, 'kv', 'iyms_acik.json'))?.m || {}).filter(([, x]) => x.ac?.['5']).map(x => x[0]));
if (fs.existsSync(path.join(vd, 'tum'))) for (const f of fs.readdirSync(path.join(vd, 'tum')).filter(x => /^\d{4}-.*\.json(\.gz)?$/.test(x))) { const b = fs.readFileSync(path.join(vd, 'tum', f));
  for (const t of (f.endsWith('.gz') ? zlib.gunzipSync(b) : b).toString().split('\n')) if (t) { const x = JSON.parse(t), v = new Set(Object.entries({ ...x.ac, ...x.kp }).filter(q => q[1].some(o => o > 1)).map(q => q[0].split('@')[0])); if (ACIKLAR.every(k => v.has(k))) acik.add(String(x.kod)); } }
const L = [...M.values()].sort((x, y) => x[0] - y[0]), T = new Temas(), gunler = {}; let i = 0;
const bugun = ist(Date.now()), ilk = ist(Date.now() - 7 * 864e5), kr = {}, say = (k, m) => { const q = kr[k] ||= [0, 0, 0]; q[0]++; q[1] += donus(m); q[2] += alti(m); };
for (const gun of Object.keys(G).sort()) { const g = GUN(gun); while (i < L.length && L[i][0] < g) T.ekle(L[i++]); const R = [];
  for (const { m, h, a, l } of G[gun]) { if (!m.iddaa || gun < BAS || !acik.has(String(m.iddaa))) continue; const r = T.bak(g, l, h, a), iy = sk(m.iy), ms = sk(m.ms), s = iy && ms ? [0, 0, 0, 0, ...iy, ...ms] : null;
    if (s) { say('hepsi', s); new Set(r.y.map(q => q[0])).forEach(k => say(k, s)); if (r.iz) say('IZ', s); }
    const n = new Set(r.y.map(q => q[0])).size; if (s && n >= 2) say(n >= 4 ? 'n4' : 'n' + n, s);
    if (!n && !r.iz) continue;
    R.push({ i: m.iddaa, ko: m.ko, s: m.s, l: m.c + ' · ' + m.l, h: m.h, a: m.a, n, y: r.y, ...(r.iz ? { iz: `${r.iz.t}, ${r.iz.x} takımını bir maç geriden izliyor (${r.iz.u}/3 rakip aynı sırada); ${r.iz.m}` } : {}), ...(s ? { iy: iy.join('-'), ms: ms.join('-'), c: [donus(s) ? (iy[0] > iy[1] ? '1/2' : '2/1') : '', alti(s) ? '6+' : ''].filter(Boolean) } : {}) }); }
  if (gun >= ilk && gun <= bugun) gunler[gun] = R.sort((x, y) => y.n - x.n || x.ko - y.ko); }
// Haziran 2023 – Aralık 2026, 463 bin maç: [maç, dönüş gerçek %, dönüş beklenen %, 6+ gerçek %, 6+ beklenen %]; beklenen = oranların zaten söylediği
const GECMIS = { FS: [2131, 5.9, 5.3, 11.1, 12], HT: [2513, 6.4, 5.3, 12, 12], TT: [31481, 5.3, 5, 10.5, 10.6], OK: [34724, 4.7, 4.9, 10.9, 10.7], RZ: [29868, 5.3, 5, 11.5, 11.1], UC: [11484, 5.9, 5.4, 16.9, 15.9], RS: [32771, 5.2, 5, 12.3, 12], SF: [474, 4.6, 5.1, 14.1, 13.3], FT: [13332, 5.1, 5.1, 11.4, 11.6], IS: [2478, 6.2, 5.3, 11.4, 12.1], SH: [6531, 5.1, 4.8, 8.3, 9.3], U3: [8952, 5.2, 5.1, 11, 10.9], I2: [2605, 5.1, 5.1, 10.7, 10.9], n3: [5104, 5.6, 5.5, 16.2, 15.8], n4: [914, 7.3, 5.7, 21.3, 19.3] };
const J = JSON.stringify({ z: Date.now(), gecmis: GECMIS, yontem: YONTEM, gunler, karne: kr, bas: BAS, arsiv: L.length });
const tk = process.env.TG_TOKEN?.trim(); if (!tk && !process.env.DUZ) { console.log('TG_TOKEN yok, atlandı'); process.exit(1); }
const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', crypto.createHash('sha256').update('px-yakin|' + tk).digest(), iv);
fs.writeFileSync(cikti, process.env.DUZ ? J : JSON.stringify({ v: Buffer.concat([iv, c.update(J), c.final(), c.getAuthTag()]).toString('base64') }));
console.log('arşiv', arsivN, 'toplam', L.length, 'boyut', J.length, Object.entries(gunler).map(([d, r]) => d.slice(5) + ':' + r.length).join(' '));
