// Bet365 bülteni (geçici kaynak): Maçkolik canlı sonuçlar JSON'u
// CortenScore kapalıyken Bet365 sekmelerine maçlar buradan gelir: lig kuralları aynı, ORAN YOK
// (kullanıcı oranı AiScore'dan elle girer). Skorlar (İY + MS) da buradan gelir.
// Ayrıca tüm maçların iddaa kodu -> skor eşlemesini yazar; iddaa.mjs skorları buradan birebir alır.
import fs from 'node:fs';
import path from 'node:path';

const URL_ = d => `https://www.mackolik.com/perform/p0/ajax/components/competition/livescores/json?sports[]=Soccer&matchDate=${d}`;
const UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36';
const TZ = 3 * 3600e3;
const istTarih = ms => new Date(ms + TZ).toISOString().slice(0, 10);
const istSaat = ms => new Date(ms + TZ).toISOString().slice(11, 16);
// Bu tarihten önceki gün dosyaları CortenScore verisidir, dokunulmaz
export const BASLANGIC = '2026-12-17';

// Ülke ligleri (Maçkolik Türkçe adları): [ülke, lig adı kalıbı]
const LIGLER = [
  ['İngiltere', /^(premier lig|championship|1\. lig|2\. lig)$/i],
  ['İspanya', /^laliga( 2)?$/i],
  ['İtalya', /^serie [ab]$/i],
  ['Almanya', /^((2\. )?bundesliga|3\. lig)$/i],
  ['Fransa', /^ligue [123]$/i],
  ['Türkiye', /^(trendyol )?(süper lig|1\. lig)$/i],
  ['Yunanistan', /^süper lig( 2)?$/i],
  ['Avusturya', /^(bundesliga|2\. lig)$/i],
  ['Hollanda', /^(eredivisie|eerste divisie)$/i],
  ['İskoçya', /^(premiership|championship)$/i],
  ['Suudi Arabistan', /^pro lig$/i],
  ['Avustralya', /^a[- ]lig$/i],
  ['Brezilya', /^(serie [ab]|brasileir)/i],
  ['Arjantin', /^(premier lig|liga profesional|profesyonel lig)$/i],
  ['ABD', /^mls$/i],
  ['Polonya', /^(ekstraklasa|1\. lig)$/i],
  ['Norveç', /^(eliteserien|1\. lig|obos)/i],
  ['Finlandiya', /^veikkausliiga$/i],
  ['Macaristan', /^(nb i|otp bank liga)$/i],
  ['Japonya', /^j1 lig$/i],
  ['Meksika', /^liga mx$/i],
  ['Güney Kore', /^k-?lig( 1)?$/i],
  ['İsviçre', /^süper lig$/i],
  ['Belçika', /^pro lig$/i],
  ['Portekiz', /^premier lig$/i],
  ['Danimarka', /^süper lig$/i],
  ['İsveç', /^(allsvenskan|superettan)$/i],
];
const KITALAR = /^(avrupa|asya|afrika|güney amerika|kuzey \/ orta amerika|dünya|okyanusya)$/i;
const DISLA = /(kad[ıi]n|\(k\)|\bU-?\d{2}\b|genç|gençlik|amatör|rezerv|futsal|plaj|bahar şampiyonası|women)/i;
const HAZIRLIK = /hazırlık/i, MILLI = /ülkeler|milli|dünya kupası|avrupa şampiyonası|eleme|uluslar/i;

function iymsH(iy, ms) {
  const s = x => { const [a, b] = String(x).split('-').map(Number); return a > b ? '1' : a < b ? '2' : 'X'; };
  return iy && ms ? s(iy) + '/' + s(ms) : '';
}
// Arşivde lig adları CortenScore dönemindeki İngilizce adlarla aynı kalsın (lig filtresi bölünmesin)
const ING = {
  'İngiltere|Premier Lig': ['England', 'Premier League'], 'İngiltere|Championship': ['England', 'Championship'],
  'İngiltere|1. Lig': ['England', 'League One'], 'İngiltere|2. Lig': ['England', 'League Two'],
  'İspanya|LaLiga': ['Spain', 'LaLiga'], 'İspanya|LaLiga 2': ['Spain', 'LaLiga2'],
  'İtalya|Serie A': ['Italy', 'Serie A'], 'İtalya|Serie B': ['Italy', 'Serie B'],
  'Almanya|Bundesliga': ['Germany', 'Bundesliga'], 'Almanya|2. Bundesliga': ['Germany', '2. Bundesliga'], 'Almanya|3. Lig': ['Germany', '3. Liga'],
  'Fransa|Ligue 1': ['France', 'Ligue 1'], 'Fransa|Ligue 2': ['France', 'Ligue 2'], 'Fransa|Ligue 3': ['France', 'National'],
  'Türkiye|Trendyol Süper Lig': ['Turkey', 'Super Lig'], 'Türkiye|Trendyol 1. Lig': ['Turkey', '1. Lig'],
  'Yunanistan|Süper Lig': ['Greece', 'Super League'], 'Yunanistan|Süper Lig 2': ['Greece', 'Super League 2'],
  'Avusturya|Bundesliga': ['Austria', 'Bundesliga'], 'Avusturya|2. Lig': ['Austria', '2. Liga'],
  'Hollanda|Eredivisie': ['Netherlands', 'Eredivisie'], 'Hollanda|Eerste Divisie': ['Netherlands', 'Eerste Divisie'],
  'İskoçya|Premiership': ['Scotland', 'Premiership'], 'İskoçya|Championship': ['Scotland', 'Championship'],
  'Suudi Arabistan|Pro Lig': ['Saudi Arabia', 'Saudi Professional League'], 'Avustralya|A Lig': ['Australia', 'A-League'],
  'ABD|MLS': ['USA', 'MLS'], 'Polonya|Ekstraklasa': ['Poland', 'Ekstraklasa'], 'Polonya|1. Lig': ['Poland', '1. Liga'],
  'Norveç|Eliteserien': ['Norway', 'Eliteserien'], 'Japonya|J1 Lig': ['Japan', 'J1 League'], 'Meksika|Liga MX': ['Mexico', 'Liga MX'],
  'Macaristan|NB I': ['Hungary', 'NB I'], 'İsviçre|Süper Lig': ['Switzerland', 'Super League'], 'Belçika|Pro Lig': ['Belgium', 'Jupiler Pro League'],
  'Portekiz|Premier Lig': ['Portugal', 'Liga Portugal'], 'Danimarka|Süper Lig': ['Denmark', 'Superliga'],
  'İsveç|Allsvenskan': ['Sweden', 'Allsvenskan'], 'İsveç|Superettan': ['Sweden', 'Superettan'],
  'Avrupa|Şampiyonlar Ligi': ['Europe', 'Champions League'], 'Avrupa|Avrupa Ligi': ['Europe', 'Europa League'], 'Avrupa|Konferans Ligi': ['Europe', 'Conference League'],
};
const ingLig = (c, l) => ING[c + '|' + l] || [c, l];

// Güne özel eklenen kupalar (kapsam dışı olsa da o gün alınır): { t: 'YYYY-MM-DD', ulke: /../, lig: /../ }
const OZEL = [
  { t: '2026-12-17', ulke: /^Norveç$/, lig: /eliteserien play-off/i },
];

// 2026-12-17: sınır kaldırıldı — Maçkolik'te listelenen BÜTÜN maçlar alınır (hazırlık maçları işaretli: 2)
const SINIRSIZ = true;
function kapsam(ulke, lig, ev, dep, format, takimlar, tarih) {
  if (SINIRSIZ) return HAZIRLIK.test(lig) && !MILLI.test(lig) ? 2 : 1;
  if (OZEL.some(o => o.t === tarih && o.ulke.test(ulke) && o.lig.test(lig))) return 1;
  if (DISLA.test(lig) || DISLA.test(ev) || DISLA.test(dep)) return 0;
  if (HAZIRLIK.test(lig) && !MILLI.test(lig)) return (takimlar.has(ev) || takimlar.has(dep)) ? 2 : 0;
  if (KITALAR.test(ulke)) return 1;
  for (const [u, re] of LIGLER) if (ulke === u && re.test(lig) && !/cup/i.test(format)) return 1;
  return 0;
}

// Maç durumu: bitti / iptal / oynanıyor / bekliyor
function durumAl(x) {
  const sub = String(x.substate || '').toLowerCase();
  if (x.state === 'post') {
    if (['fulltime', 'extratime', 'penalties', 'aftereextratime', 'afterextratime'].includes(sub) || x.statusBoxContent === 'MS' || x.statusBoxContent === 'UZ' || x.statusBoxContent === 'PEN') return 'bitti';
    return 'iptal';
  }
  if (x.state === 'live') return 'oynaniyor';
  if (/cancel|postpon|abandon|suspend/.test(sub)) return 'iptal';
  return 'bekliyor';
}

export async function mackolikCalis(kok, now = Date.now()) {
  const kv = path.join(kok, 'kv'), pub = path.join(kok, 'public');
  const oku = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(kv, f), 'utf8')); } catch { return d; } };
  const yaz = (f, v) => fs.writeFileSync(path.join(kv, f), JSON.stringify(v));
  const durum = oku('mk_durum.json', { son: {}, log: [] });
  durum.son = durum.son || {};
  const takimlar = new Set(oku('mk_takimlar.json', []));
  const bugun = istTarih(now), dun = istTarih(now - 864e5), yarin = istTarih(now + 864e5);

  // Hangi günler indirilecek: bugün 10 dk'da bir (maç oynanıyorsa / 15 dk içinde başlıyorsa her turda),
  // dün: biten olmayan maç kaldıkça 20 dk'da bir. 403/429 gelirse 2 saat yavaş mod (30 dk'da bir).
  const yavas = now < (durum.yavasBitis || 0);
  const gunler = [bugun, dun, yarin];
  let indirilen = 0, hata = null, eklenen = 0;
  for (const t of gunler) {
    const sadeceSkor = t < BASLANGIC; // CortenScore günü: gün dosyasına dokunma, sadece iddaa skor eşlemesi
    const g = sadeceSkor ? { tarih: t, m: {} } : (oku(`gun_${t}.json`, null) || { tarih: t, m: {} });
    const ms = Object.values(g.m);
    if (sadeceSkor && Object.values(oku(`mk_skor_${t}.json`, {})).length && now - (durum.son[t] || 0) < 60 * 60e3) continue;
    const aktif = ms.some(m => !m.bitti && !m.iptal && m.ko - now <= 15 * 60e3 && now - m.ko < 3 * 3600e3);
    const acik = !ms.length || ms.some(m => !m.bitti && !m.iptal);
    const aralik = yavas ? 30 * 60e3 : t === bugun ? (aktif ? 4.5 * 60e3 : 9.5 * 60e3) : t === yarin ? 59.5 * 60e3 : 19.5 * 60e3;
    if (!acik && t !== bugun) continue;
    if (now - (durum.son[t] || 0) < aralik) continue;
    if (indirilen) await new Promise(r => setTimeout(r, 4000));
    let j;
    try {
      const r = await fetch(URL_(t), { headers: { 'user-agent': UA, 'accept-language': 'tr-TR,tr;q=0.9', accept: 'application/json' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      j = (await r.json()).data;
      if (!j || !j.matches) throw new Error('beklenmeyen yanıt');
    } catch (e) {
      hata = t + ': ' + String(e.message || e);
      if (/HTTP 403|HTTP 429/.test(hata)) { durum.yavasBitis = now + 2 * 3600e3; hata += ' (yavaş mod 2 saat)'; }
      break;
    }
    durum.son[t] = now; indirilen++;
    const skorlar = {};
    const yeniTakim = [];
    for (const x of Object.values(j.matches)) {
      const k = j.competitions[x.competitionId] || {}, ulke = (k.country || {}).name || '', lig = k.name || '';
      const ev = (x.homeTeam || {}).name, dep = (x.awayTeam || {}).name, ko = +x.mstUtc;
      if (!ev || !dep || !ko) continue;
      const d = durumAl(x), sk = x.score || {};
      const msS = sk.home !== '' && sk.home != null && sk.away !== '' && sk.away != null ? `${sk.home}-${sk.away}` : null;
      const iyS = sk.ht && sk.ht.home != null ? `${sk.ht.home}-${sk.ht.away}` : null;
      const supheli = d === 'bitti' && String(x.substate || '').toLowerCase() !== 'fulltime' ? 'uzatma/penaltı' : null;
      if (x.iddaaCode) skorlar[x.iddaaCode] = { d, iy: iyS, ms: msS, supheli, ko };
      if (sadeceSkor || istTarih(ko) !== t) continue; // gece yarısı kayan maçlar kendi gününe
      const kp = kapsam(ulke, lig, ev, dep, k.competitionFormat || '', takimlar, t);
      if (!kp) continue;
      if (kp === 1 && !HAZIRLIK.test(lig) && !KITALAR.test(ulke)) yeniTakim.push(ev, dep);
      const anahtar = ev + '|' + dep;
      const m = g.m[anahtar] || (eklenen++, g.m[anahtar] = { id: x.id, kaynak: 'mackolik', d: t, s: istSaat(ko), ko, c: ulke, l: lig, h: ev, a: dep,
        hz: kp === 2 ? 1 : 0, ac: null, gu: null, guZ: 0, kp: null, kilit: 0, iy: null, ms: null });
      m.ko = ko; m.s = istSaat(ko); m.st = d; if (x.iddaaCode) m.iddaa = x.iddaaCode;
      if (d === 'iptal') { m.iptal = 1; continue; } else delete m.iptal;
      if (!m.kilit && now >= ko) { m.kilit = 1; m.kp = m.gu || null; m.kZ = m.guZ || null; }
      if (d === 'oynaniyor') { if (iyS) m.iy = iyS; if (msS) m.ms = msS; const dk = String(x.statusBoxContent ?? '').trim(); if (dk && dk.length <= 7) { m.dk = dk; m.dkz = now; } else { delete m.dk; delete m.dkz; } }
      if (d === 'bitti' && msS) { m.iy = iyS; m.ms = msS; m.bitti = 1; if (supheli) m.supheli = supheli; }
    }
    if (!sadeceSkor) yaz(`gun_${t}.json`, g);
    yaz(`mk_skor_${t}.json`, skorlar);
    for (const x of yeniTakim) takimlar.add(x);
  }
  // AiScore'dan okunan Bet365 açılış oranları: repo kökünde aiscore/<tarih>.json  { "Ev|Dep": [1, X, 2] }
  let acilisEk = 0;
  for (const t of [bugun, yarin]) {
    let ek; try { ek = JSON.parse(fs.readFileSync(path.join('aiscore', t + '.json'), 'utf8')); } catch { continue; }
    const g = oku(`gun_${t}.json`, null); if (!g) continue;
    let degisti = false;
    for (const [k, v] of Object.entries(ek.oranlar || ek)) {
      const m = g.m[k]; if (!m || !Array.isArray(v) || v.length !== 3 || !v.every(x => +x > 1)) continue;
      // AiScore yalnızca yedek: Flashscore'da Bet365 açılışı varsa ona dokunulmaz
      if (m.fsAc) continue;
      if (!m.ac || (m.acKaynak !== 'aiscore' && String(m.ac) !== String(v.map(Number)))) { m.ac = v.map(Number); m.acKaynak = 'aiscore'; degisti = true; acilisEk++; }
    }
    // kapanış: maça 10 dk kala AiScore'dan okunan Bet365 maç öncesi oranı
    for (const [k, v] of Object.entries(ek.kapanis || {})) {
      const m = g.m[k]; if (!m || !Array.isArray(v) || v.length !== 3 || !v.every(x => +x > 1)) continue;
      const o = v.map(Number);
      if (m.guKaynak === 'flashscore') continue; // Flashscore kapanışı varsa AiScore yedeği gerekmez
      if (m.kilit) { if (!m.kp) { m.kp = o; m.kZ = m.kZ || now; m.gu = o; m.guKaynak = 'aiscore'; degisti = true; } }
      else if (String(m.gu) !== String(o) || m.guKaynak !== 'aiscore') { m.gu = o; m.guZ = now; m.guKaynak = 'aiscore'; degisti = true; }
    }
    if (degisti) yaz(`gun_${t}.json`, g);
  }
  // Bet365 arşivi: açılış + kapanış + İY/MS olan biten maçlar (CortenScore arşiviyle aynı satır biçimi)
  let arsivEk = 0;
  for (const t of [dun, bugun]) {
    if (t < BASLANGIC) continue;
    const g = oku(`gun_${t}.json`, null); if (!g) continue;
    const yeni = [], bwYeni = [];
    for (const m of Object.values(g.m)) {
      if (!m.bitti || m.arsiv) continue;
      m.arsiv = (m.ac && m.kp && m.iy && m.ms && !m.supheli) ? 1 : -1;
      for (const bk of ['bw', 'bf', 'pn', 'cr', 'wh']) if (m[bk] && m[bk].ac && m[bk].kp && m.iy && m.ms && !m.supheli) { const [c, l] = ingLig(m.c, m.l); const b = m[bk];
        bwYeni.push([bk, m.d, m.s, c, l, m.h, m.a, m.iy, m.ms, ...b.ac, ...b.kp, iymsH(m.iy, m.ms),
          ...(b.acAU || ['', '']), ...(b.kpAU || ['', '']), ...(b.acKG || ['', '']), ...(b.kpKG || ['', ''])]); }
      if (m.arsiv === 1) { const [c, l] = ingLig(m.c, m.l); yeni.push([m.d, m.s, c, l, m.h, m.a, m.iy, m.ms, ...m.ac, ...m.kp, iymsH(m.iy, m.ms),
        ...(m.acAU || ['', '']), ...(m.kpAU || ['', '']), ...(m.acKG || ['', '']), ...(m.kpKG || ['', ''])]); }
    }
    for (const [bk, ad] of [['bw', 'bwin'], ['bf', 'betfair'], ['pn', 'pinnacle'], ['cr', 'crown'], ['wh', 'williamhill']]) { // Bwin / Betfair arşivi (Bet365 arşiviyle aynı satır biçimi): kv/<büro>_arsiv_<ay>.json
      const satir = bwYeni.filter(r => r[0] === bk).map(r => r.slice(1)); if (!satir.length) continue;
      const bf = ad + '_arsiv_' + t.slice(0, 7) + '.json', yK = new Set(satir.map(r => r[0] + r[4] + r[5]));
      yaz(bf, oku(bf, []).filter(r => !yK.has(r[0] + r[4] + r[5])).concat(satir));
    }
    if (!yeni.length) { if (Object.values(g.m).some(m => m.arsiv === -1)) yaz(`gun_${t}.json`, g); continue; }
    const ay = 'arsiv_' + t.slice(0, 7) + '.json', ix = oku('arsiv_aylar.json', []), anah = 'arsiv:' + t.slice(0, 7);
    const yK = new Set(yeni.map(r => r[0] + r[4] + r[5]));
    const eski = oku(ay, []).filter(r => !yK.has(r[0] + r[4] + r[5]));
    yaz(ay, eski.concat(yeni)); arsivEk += yeni.length;
    if (!ix.includes(anah)) { ix.push(anah); ix.sort(); yaz('arsiv_aylar.json', ix); }
    yaz(`gun_${t}.json`, g);
  }
  if (hata) { durum.log.unshift(istTarih(now) + ' ' + istSaat(now) + ' ' + hata); durum.log.length = Math.min(durum.log.length, 30); }
  yaz('mk_durum.json', durum);
  yaz('mk_takimlar.json', [...takimlar].slice(-3000));
  const gb = oku(`gun_${bugun}.json`, { m: {} });
  fs.writeFileSync(path.join(pub, 'mackolik_durum.json'), JSON.stringify({
    kaynak: 'Maçkolik bülten + Flashscore Bet365 oranları (AiScore elle yedek)', simdi: istTarih(now) + ' ' + istSaat(now), yavasMod: yavas ? 1 : 0,
    bugun_mac: Object.values(gb.m).filter(m => !m.iptal).length, kayit: durum.log.slice(0, 15),
  }));
  return { indirilen, eklenen, acilisEk, arsivEk, hata, bugun: Object.values(gb.m).filter(m => !m.iptal).length };
}
