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
