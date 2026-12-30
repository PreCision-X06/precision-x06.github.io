// Canlı istatistik kaydı + 🚨 İY gol sinyali TEST (sinyal.mjs; TG_TOKEN/TG_CHAT yoksa sinyal yalnız kaydedilir)
// - iddaa bülteninde (Nesine) Radar'ın lig filtresinden geçen maçlar (index.html'deki RD_DIS / RD_IZIN ile aynı)
// - Flashscore'daki maçla eşlenir (başlama saati + takım adı); canlıyken her turda istatistik anlık görüntüsü:
//     <veri-dal>/canli/<gün>.jsonl        {t, kod, id, ac, ade, sk, st:{xG, şut, isabetli şut, ...}}  (st: maç toplamı)
// - Maç bitince bir kez tam kayıt (ilk yarı / ikinci yarı / maç istatistikleri, İY/MS skor, iddaa + Bet365 oranları):
//     <veri-dal>/canli/bitti_<gün>.jsonl
// Bu kayıtlar dakika içi gol sinyalinin eğitimi ve testi içindir.
// İki tur türü (canli_tur.mjs ayrı bir döngüde ~30 sn'de bir çağırır):
//   TAM  : ~2 dk'da bir, bütün canlı maçların istatistiği kaydedilir
//   HIZLI: aradaki turlar, yalnız sinyal penceresindeki önemli maçların istatistiği çekilir (kayıt tutulmaz)
// Flashscore 403/429 verirse 5 dk hiç istek atılmaz.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { esle, oranCoz } from './flash.mjs';
import { sinyalBaslat, pencerede } from './sinyal.mjs';
import { onemliMac } from './onemli.mjs';
import { devreBaslat, genisLig } from './devre.mjs';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const H = { 'user-agent': UA, referer: 'https://www.flashscore.com/', 'x-fsign': 'SW9D1eZo' };
const HJ = { 'user-agent': UA, referer: 'https://www.flashscore.com/', origin: 'https://www.flashscore.com' };
const FEED = d => `https://global.flashscore.ninja/2/x/feed/f_1_${d}_3_en_1`;
const STAT = id => `https://global.flashscore.ninja/2/x/feed/df_st_1_${id}`;
const ODDS = id => `https://global.ds.lsapp.eu/odds/pq_graphql?_hash=oce&eventId=${id}&projectId=2&geoIpCode=DE&geoIpSubdivisionCode=DE1`;
const TZ = 3 * 3600e3, DK = 60e3, ARALIK = 110e3, ISTEK_MAX = 150, HIZLI_MAX = 40, BLOK_BEKLE = 5 * 60e3;
const istTarih = ms => new Date(ms + TZ).toISOString().slice(0, 10);
// kaydedilen istatistikler (Flashscore adı → kısa ad)
const ANAHTAR = { 'Expected goals (xG)': 'xg', 'xG on target (xGOT)': 'xgot', 'Ball possession': 'top', 'Total shots': 'sut', 'Shots on target': 'isb',
  'Shots off target': 'isz', 'Blocked shots': 'blk', 'Big chances': 'bf', 'Corner kicks': 'krn', 'Touches in opposition box': 'cs', 'Shots inside the box': 'sic',
  'Goalkeeper saves': 'kur', 'Yellow cards': 'sk', 'Red cards': 'kk', 'Attacks': 'atk', 'Dangerous attacks': 'tatk', 'Hit the woodwork': 'dir' };

export function feedHam(txt) {
  const L = []; let lig = '';
  for (const b of String(txt).split('~')) {
    if (b.startsWith('ZA÷')) { lig = b.split('¬')[0].slice(3); continue; }
    if (!b.startsWith('AA÷')) continue;
    const f = { lig };
    for (const p of b.split('¬')) { const i = p.indexOf('÷'); if (i > 0 && !(p.slice(0, i) in f)) f[p.slice(0, i)] = p.slice(i + 1); }
    if (f.AA && f.AD && f.AE && f.AF) L.push(f);
  }
  return L;
}
const sayi = v => { const m = String(v).match(/-?\d+(?:\.\d+)?/); return m ? +m[0] : null; };
export function statAyristir(txt) {
  const sek = {}; let ad = '';
  for (const b of String(txt).split('~')) {
    if (b.startsWith('SE÷')) { ad = b.slice(3).split('¬')[0]; continue; }
    const x = b.match(/SG÷([^¬]+)¬SH÷([^¬]*)¬SI÷([^¬]*)/);
    if (!x || !ad || !(x[1] in ANAHTAR)) continue;
    const k = ANAHTAR[x[1]], s = sek[ad] = sek[ad] || {};
    if (!(k in s)) s[k] = [sayi(x[2]), sayi(x[3])];
  }
  return sek;
}
// Radar'ın iddaa lig filtresi index.html'den okunur (site ile aynı kalsın)
function ligFiltresi() {
  try {
    const s = fs.readFileSync('index.html', 'utf8'), a = s.indexOf('const RD_DIS='), b = s.indexOf('let RD_SEKME=');
    const ctx = {}; vm.createContext(ctx); vm.runInContext(s.slice(a, b) + ';globalThis.f=ligUygun;', ctx); return ctx.f;
  } catch (e) { console.error('canlı: lig filtresi okunamadı', e.message); return () => false; }
}

const BAYRAK = '/tmp/px_canli', PENCERE = '/tmp/px_pencere'; // PENCERE: sinyal dakikasında maç ya da golü beklenen sinyal var, veri.yml döngüsü 30 yerine 15 sn'de bir çağırır
// kok: bültenin okunduğu veri dalı · yaz: durum ve kayıtların yazıldığı klasör (verilmezse kok)
export async function canliCalis(kok, yaz = kok) {
  const now = Date.now(), kv = path.join(yaz, 'kv'), dir = path.join(yaz, 'canli');
  fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(kv, { recursive: true });
  const dF = path.join(kv, 'canli_durum.json');
  let d = { son: 0, es: {}, bitti: {} }; try { d = { ...d, ...JSON.parse(fs.readFileSync(dF, 'utf8')) }; } catch {}
  const oku = f => { try { return JSON.parse(fs.readFileSync(path.join(kok, 'public', f), 'utf8')).maclar || []; } catch { return []; } };
  const uygun = ligFiltresi();
  const adaylar = [...oku('iddaa_dun.json'), ...oku('iddaa_bugun.json')]
    .filter(m => m.ko && (uygun(m.lig) || onemliMac(m)) && m.ko <= now + 5 * DK && m.ko >= now - 4 * 3600e3);
  const ozet = { aday: adaylar.length, canli: 0, kayit: 0, bitti: 0 };
  let bt = null; const dv = devreBaslat(yaz, now, () => bt || (bt = [...oku('dun.json'), ...oku('bugun.json')]), kok); // 🔄 devre arası alarmı (TEST)
  // 🔥 güçlü geri dönüş: kapsam dışı ligler ve kupalar (yalnız maç listesi okunur; istatistik ancak alarm çıkacaksa çekilir)
  const genis = [...oku('iddaa_dun.json'), ...oku('iddaa_bugun.json')].filter(m => m.ko && !onemliMac(m) && genisLig(m.lig) && m.ko <= now - 40 * DK && m.ko >= now - 4 * 3600e3
    && (dv.bekleyen(m.kod) || (m.ko >= now - 80 * DK && dv.guclu(m))));
  if (!adaylar.length && !genis.length) { fs.rmSync(BAYRAK, { force: true }); return ozet; }
  if (now < (d.blok || 0) || !adaylar.length) fs.rmSync(PENCERE, { force: true });
  if (now < (d.blok || 0)) return { ...ozet, atlandi: 'Flashscore sınırı, bekleniyor' };
  const tam = now - d.son >= ARALIK;
  const sig = sinyalBaslat(yaz, now); // 🚨 İY gol sinyali (TEST)
  // hızlı tur yalnız ilk yarısı (ve devre arası) süren önemli maç ya da sonucu bekleyen sinyal varsa
  const gzTur = genis.some(m => m.ko >= now - 80 * DK) && now - (d.sonG || 0) >= 55e3;
  if (!tam && !gzTur && !adaylar.some(m => onemliMac(m) && m.ko <= now && m.ko >= now - 66 * DK) && !sig.bekleyen()) return { ...ozet, atlandi: 'aralık' };
  ozet.tur = tam ? 'tam' : 'hızlı';
  if (tam) d.son = now;
  const kaydet = () => { fs.writeFileSync(dF + '.yeni', JSON.stringify(d)); fs.renameSync(dF + '.yeni', dF); };
  let istek = 0;
  const al = async (u, h = H) => {
    if (istek >= (tam ? ISTEK_MAX : HIZLI_MAX)) throw new Error('tur sınırı');
    istek++; if (istek > 1) await new Promise(r => setTimeout(r, 250));
    const r = await fetch(u, { headers: h, signal: AbortSignal.timeout(10e3) });
    if (h === H && (r.status === 403 || r.status === 429)) { d.blok = Date.now() + BLOK_BEKLE; kaydet(); throw new Error('tur sınırı: HTTP ' + r.status); }
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.text();
  };
  const F = new Map();
  for (const g of (new Date(now + TZ).getUTCHours() < 5 ? [-1, 0] : [0])) for (const f of feedHam(await al(FEED(g)))) F.set(f.AA, f);
  const liste = [...F.values()].map(f => ({ id: f.AA, ko: +f.AD * 1000, ev: f.AE, dep: f.AF }));
  const kullanilan = new Set(Object.values(d.es));
  if (genis.length && (tam || gzTur)) d.sonG = now;
  for (const m of genis) try {
    let id = d.es[m.kod]; if (!id) { const e = esle({ ko: m.ko, h: m.ev, a: m.dep }, liste, kullanilan); if (!e) continue; id = d.es[m.kod] = e.id; kullanilan.add(id); }
    const f = F.get(id); if (!f) continue;
    if (f.AB === '3') await dv.bitti(m, id, f);
    else if (f.AB === '2' && dv.bak(m, id, f) && dv.guclu(m, [+f.AG || 0, +f.AH || 0])) { let st = null; try { st = statAyristir(await al(STAT(id))).Match || null; } catch {} await dv.devre(m, id, f, st, true); }
  } catch (e) { console.error('güçlü dönüş hatası', e.message); }
  const gun = istTarih(now), snap = [], bit = [];
  const isler = [];
  for (const m of adaylar) {
    let id = d.es[m.kod];
    if (!id) { const e = esle({ ko: m.ko, h: m.ev, a: m.dep }, liste, kullanilan); if (!e) continue; id = d.es[m.kod] = e.id; kullanilan.add(id); }
    const f = F.get(id); if (f) isler.push({ m, id, f, p: f.AB === '2' && onemliMac(m) && pencerede(f, now) && !sig.verildi(id, f) });
  }
  isler.sort((a, b) => b.p - a.p); // sinyal penceresindeki maçlar önce: sinyal diğerlerini beklemesin
  ozet.canli = isler.filter(x => x.f.AB === '2').length;
  if (isler.some(x => x.p) || sig.bekleyen()) fs.writeFileSync(PENCERE, '1'); else fs.rmSync(PENCERE, { force: true });
  for (const { m, id, f, p } of isler) {
    try {
      if (!tam) {
        if (p) await sig.canli(m, id, f, statAyristir(await al(STAT(id))).Match || {});
        else if (f.AB === '2' || f.AB === '3') await sig.canli(m, id, f, null); // istek yok: yalnız devre sonucu
        if (f.AB === '2' && onemliMac(m) && dv.bak(m, id, f)) await dv.devre(m, id, f, statAyristir(await al(STAT(id))).Match || {});
        else if (f.AB === '3') await dv.bitti(m, id, f);
        continue;
      }
      if (f.AB === '2') {
        const st = statAyristir(await al(STAT(id)));
        snap.push({ t: now, kod: m.kod, id, ac: +f.AC, ade: +f.ADE || +f.AD, sk: [+f.AG || 0, +f.AH || 0], st: st.Match || {} });
        try { await sig.canli(m, id, f, st.Match || {}); } catch (e) { console.error('sinyal hatası', e.message); }
        if (onemliMac(m) && dv.bak(m, id, f)) try { await dv.devre(m, id, f, st.Match || {}); } catch (e) { console.error('devre hatası', e.message); }
      } else if (f.AB === '3' && !d.bitti[id]) {
        try { await dv.bitti(m, id, f); } catch (e) { console.error('devre hatası', e.message); }
        const st = statAyristir(await al(STAT(id)));
        let b365 = null; try { const o = oranCoz(JSON.parse(await al(ODDS(id), HJ)), f.JA, f.JB); if (o.var) b365 = { ac: o.ac || null, au: o.acAU || null, kg: o.acKG || null, kp: o.gu || null, kpau: o.guAU || null }; } catch {}
        const ms = [+f.AG || 0, +f.AH || 0], y2 = f.BC != null && f.BD != null ? [+f.BC, +f.BD] : null;
        bit.push({ kod: m.kod, id, tarih: istTarih(m.ko), saat: m.saat, lig: m.lig, ev: m.ev, dep: m.dep, fsLig: f.lig, ms, iy: y2 ? [ms[0] - y2[0], ms[1] - y2[1]] : (m.iy ? m.iy.split('-').map(Number) : null),
          iddaa: { ac: m.acilis, kp: m.kapanis, acAU: m.acilisAltUst, kpAU: m.kapanisAltUst, acKG: m.acilisKG }, b365, st });
        d.bitti[id] = now; ozet.bitti++;
        try { await sig.bitti(m, id, f); } catch (e) { console.error('sinyal hatası', e.message); }
      }
    } catch (e) { if (/tur sınırı/.test(e.message)) break; }
  }
  if (snap.length) fs.appendFileSync(path.join(dir, gun + '.jsonl'), snap.map(x => JSON.stringify(x)).join('\n') + '\n');
  if (bit.length) fs.appendFileSync(path.join(dir, 'bitti_' + gun + '.jsonl'), bit.map(x => JSON.stringify(x)).join('\n') + '\n');
  ozet.kayit = snap.length;
  try { dv.kapat(); } catch (e) { console.error('devre kayıt hatası', e.message); }
  try { ozet.sinyal = sig.kapat(); } catch (e) { console.error('sinyal kayıt hatası', e.message); }
  // 3 günden eski eşleme / bitti kayıtlarını temizle
  for (const [k, t] of Object.entries(d.bitti)) if (now - t > 3 * 864e5) delete d.bitti[k];
  if (Object.keys(d.es).length > 3000) d.es = {};
  kaydet();
  if (ozet.canli) fs.writeFileSync(BAYRAK, '1'); else fs.rmSync(BAYRAK, { force: true });
  return { ...ozet, istek };
}
