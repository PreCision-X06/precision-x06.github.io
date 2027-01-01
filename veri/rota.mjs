// 🧭 Rota: her büronun oranının açılıştan maç saatine kadarki yolu (ara oran kaydı)
// - Siteye / kaynaklara EK İSTEK ATMAZ: diğer adımların kv/gun_*.json ve kv/iddaa_gun_*.json dosyalarına yazdığı oranı okur,
//   oran değiştiyse zamanıyla birlikte ekler. gün dosyalarında oran üzerine yazıldığı için yol yalnız burada saklanır.
// - kv/rota_<tarih>.json: { t, m: { "Ev|Dep": { ko, kod, b: { b3|bw|bf|wh|pn|cr: [[sn,1,X,2,ust,alt], ...] } } },
//                           i: { iddaaKodu: { ko, ev, dep, y: [[sn,1,X,2,ust,alt], ...] } } }
//   sn: oranın ilk görüldüğü an (Unix saniye, UTC). 2.5 üst/alt bilinmiyorsa satır 4 elemanlıdır.
// - Maç başladıktan sonra yeni nokta eklenmez (kilitlenen kapanış son noktadan farklıysa maç saatiyle bir kez eklenir).
// - Dosyalar silinmez (benzer yol araması için birikir).
import fs from 'node:fs';
import path from 'node:path';

const BURO = ['bw', 'bf', 'wh', 'pn', 'cr'];
const gecerli = o => Array.isArray(o) && o.length >= 3 && o.slice(0, 3).every(x => x > 1);
const nokta = (sn, o, au) => [sn, ...o.slice(0, 3), ...(Array.isArray(au) && au[0] > 1 && au[1] > 1 ? au.slice(0, 2) : [])];

function ekle(y, k, x, ko, now) { // y[k]: yol; x: { gu, guAU, kp, kpAU, kilit }
  const bas = now >= ko, o = bas ? x.kp : x.gu, au = bas ? x.kpAU : x.guAU;
  if (!gecerli(o)) return 0;
  const L = y[k] || (y[k] = []), son = L[L.length - 1], n = nokta(Math.round((bas ? ko : now) / 1000), o, au);
  if (son && n.length < son.length) n.push(...son.slice(n.length)); // 2.5 bu turda gelmediyse son bilinen kalsın
  if (son && (String(son.slice(1)) === String(n.slice(1)) || (bas && son[0] >= n[0]))) return 0;
  if (!son && !bas && gecerli(x.ac) && String(x.ac.slice(0, 3)) !== String(o.slice(0, 3))) L.push(nokta(n[0] - 1, x.ac, x.acAU)); // kayıt geç başladıysa açılış da ilk nokta olsun
  L.push(n); return 1;
}

// R: o günün rota nesnesi, G / I: gun_ ve iddaa_gun_ dosyalarının m alanı
export function rotaIsle(R, G, I, now) {
  let say = 0; R.m = R.m || {}; R.i = R.i || {};
  for (const [k, m] of Object.entries(G || {})) {
    if (m.iptal || !m.ko || now > m.ko + 6 * 3600e3) continue;
    const r = R.m[k] || { ko: 0, b: {} };
    r.ko = Math.round(m.ko / 1000); if (m.iddaa) r.kod = m.iddaa;
    say += ekle(r.b, 'b3', m, m.ko, now);
    for (const b of BURO) if (m[b]) say += ekle(r.b, b, m[b], m.ko, now);
    if (Object.keys(r.b).some(b => r.b[b].length)) R.m[k] = r;
  }
  for (const [kod, m] of Object.entries(I || {})) {
    if (!m.ko || now > m.ko + 6 * 3600e3) continue;
    const r = R.i[kod] || { ko: 0, ev: m.ev, dep: m.dep, y: [] };
    r.ko = Math.round(m.ko / 1000); say += ekle(r, 'y', m, m.ko, now);
    if (r.y.length) R.i[kod] = r;
  }
  return say;
}

export function rotaCalis(kok, now = Date.now()) {
  const kv = path.join(kok, 'kv'), ozet = {};
  const oku = f => { try { return JSON.parse(fs.readFileSync(path.join(kv, f), 'utf8')); } catch { return null; } };
  for (const g of [-1, 0, 1, 2]) {
    const t = new Date(now + 3 * 3600e3 + g * 864e5).toISOString().slice(0, 10);
    const G = oku(`gun_${t}.json`), I = oku(`iddaa_gun_${t}.json`); if (!G && !I) continue;
    const f = `rota_${t}.json`, yol = path.join(kv, f), R = oku(f);
    if (!R && fs.existsSync(yol)) { ozet[t] = 'okunamadı, dokunulmadı'; continue; } // bozuk dosyanın üstüne yazma
    const yeni = R || { t }, n = rotaIsle(yeni, G && G.m, I && I.m, now);
    if (n) { fs.writeFileSync(yol + '.tmp', JSON.stringify(yeni)); fs.renameSync(yol + '.tmp', yol); }
    ozet[t] = n;
  }
  return ozet;
}

// ------------------------------------------------------------ benzer yol havuzu: public/rota_havuz.json
// Biten her maç için büroların ortak (marjsız) ev / dep ihtimal yolu, maça kalan saat ızgarasında. Sitedeki rtSeri ile AYNI hesap olmalı.
// { z, g: [saatler], m: [[gün, ev, dep, lig, iy, ms, [ev x1000 ...], [dep x1000 ...]], ...] }
export const ROTA_GR = [24, 18, 12, 9, 6, 4, 3, 2, 1, .5, 0], ROTA_B = ['b3', 'bw', 'bf', 'pn', 'cr', 'wh'];
const olas = n => { const a = 1 / n[1], b = 1 / n[2], c = 1 / n[3], t = a + b + c; return [a / t, c / t]; };
export function rotaSeri(Y, son) { // Y: büro yolları, son: bitiş anı (sn); saatler maç saatine (son) göre
  const E = Y.map(y => olas(y[y.length - 1])), e = [0, 1].map(i => E.reduce((s, x) => s + x[i], 0) / E.length);
  const S = ROTA_GR.map(h => { const t = son - h * 3600, D = []; Y.forEach((y, k) => { let v = null; for (const n of y) { if (n[0] <= t) v = n; else break; } if (v) { const p = olas(v); D.push([p[0] - E[k][0], p[1] - E[k][1]]); } });
    return D.length ? [0, 1].map(i => e[i] + D.reduce((s, x) => s + x[i], 0) / D.length) : null; });
  let l = S.find(Boolean) || e; return S.map(x => (l = x || l));
}
export function rotaHavuz(kok, now = Date.now()) {
  const kv = path.join(kok, 'kv'), f = path.join(kok, 'public', 'rota_havuz.json'), ist = new Date(now + 3 * 3600e3), bugun = ist.toISOString().slice(0, 10);
  const oku = y => { try { return JSON.parse(fs.readFileSync(y, 'utf8')); } catch { return null; } };
  const H = oku(f);
  // arşiv kuralı: yalnız 00:00–07:00 arası yenilenir, gün içinde liste değişmez
  if (H && (ist.getUTCHours() >= 7 || H.gun === bugun && now - H.z < 55 * 60e3)) return { atla: 1, mac: H.m.length };
  if (!H && fs.existsSync(f)) return { hata: 'havuz okunamadı, dokunulmadı' };
  const M = H ? H.m : [], var_ = new Set(M.map(x => x[0] + '|' + x[1] + '|' + x[2])), skor = /^\d+-\d+$/;
  for (const d of fs.readdirSync(kv).map(x => (x.match(/^rota_(\d{4}-\d\d-\d\d)\.json$/) || [])[1]).filter(d => d && d < bugun).sort()) {
    const G = oku(path.join(kv, `gun_${d}.json`)); if (!G || !G.m) continue;
    const R = oku(path.join(kv, `rota_${d}.json`)); if (!R || !R.m) continue;
    for (const [k, r] of Object.entries(R.m)) {
      const g = G.m[k]; if (!g || !g.bitti || g.iptal || g.hz || !skor.test(g.ms || '') || !skor.test(g.iy || '') || var_.has(d + '|' + k)) continue;
      const Y = ROTA_B.map(b => r.b[b]).filter(y => y && y.length); if (!Y.length || Math.max(...Y.map(y => y.length)) < 2) continue;
      const S = rotaSeri(Y, r.ko); M.push([d, g.h, g.a, (g.c ? g.c + ' · ' : '') + g.l, g.iy, g.ms, S.map(x => Math.round(x[0] * 1000)), S.map(x => Math.round(x[1] * 1000))]);
    }
  }
  M.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  fs.writeFileSync(f + '.tmp', JSON.stringify({ z: now, gun: bugun, g: ROTA_GR, m: M })); fs.renameSync(f + '.tmp', f);
  return { mac: M.length };
}
