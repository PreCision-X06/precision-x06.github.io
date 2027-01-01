// Bet365 oranları (otomatik kaynak): Flashscore'un herkese açık bülten + oran akışı
// - Maçkolik bülteninden gelen her maçı Flashscore'daki maçla eşler (başlama saati + takım adı benzerliği)
// - Açılış: Bet365 1X2 + 2.5 Alt/Üst + 3.5 Alt/Üst + KG Var/Yok (Flashscore'un "opening" değeri)
// - Kapanış: maça kadar 30 dk'da bir güncel oran, son 10 dk'da her durumda yeniden kontrol (maç başlayınca Maçkolik adımı kilitler)
// - Flashscore'da Bet365 varsa oranlar oradaki gibi alınır; yoksa AiScore'dan elle girilen oranlar devreye girer (aiscore/<tarih>.json)
// - Bwin (id 2, DE yanıtı) ve Betfair (id 429, GB yanıtı) aynı pazarlarla ayrıca toplanır: m.bw / m.bf = { ac, gu, kp, acAU, ... }
// - Bet365'i olmayan / eşlenemeyen maçlar public/flash_durum.json'daki "elle" listesine düşer
// Elle eşleme gerekirse: repo kökünde flash/esler.json  { "Ev|Dep": "FlashscoreMacId" }
import fs from 'node:fs';
import path from 'node:path';

const FEED = d => `https://global.flashscore.ninja/2/x/feed/f_1_${d}_3_en_1`;
const ODDS = (id, geo = 'DE') => `https://global.ds.lsapp.eu/odds/pq_graphql?_hash=oce&eventId=${id}&projectId=2&geoIpCode=${geo}&geoIpSubdivisionCode=${geo}1`;
// Ek bürolar: m[k] = { ac, gu, kp, acAU, guAU, kpAU, acAU35, ..., acKG, ... }. geo: Flashscore'un o büroyu gösterdiği ülke kodu
const EK_BURO = [{ k: 'bw', ad: 'Bwin', id: 2, geo: 'DE' }, { k: 'bf', ad: 'Betfair', id: 429, geo: 'GB' }, { k: 'wh', ad: 'William Hill', id: 15, geo: 'GB' }];
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const H = { 'user-agent': UA, referer: 'https://www.flashscore.com/', origin: 'https://www.flashscore.com' };
const TZ = 3 * 3600e3, DK = 60e3;
const istTarih = ms => new Date(ms + TZ).toISOString().slice(0, 10);
const istSaat = ms => new Date(ms + TZ).toISOString().slice(11, 16);
const BET365 = 16, KAPANIS_DK = 10.5, GUNCEL_DK = 30, GUNCEL_PENCERE = 24 * 60, ISTEK_MAX = 320;

// ------------------------------------------------------------ bülten (feed) ayrıştırma
export function feedAyristir(txt) {
  const out = []; let lig = '';
  for (const blok of txt.split('~')) {
    if (blok.startsWith('ZA÷')) { lig = blok.split('¬')[0].slice(3); continue; }
    if (!blok.startsWith('AA÷')) continue;
    const f = {};
    for (const p of blok.split('¬')) { const i = p.indexOf('÷'); if (i > 0 && !(p.slice(0, i) in f)) f[p.slice(0, i)] = p.slice(i + 1); }
    if (!f.AA || !f.AD || !f.AE || !f.AF) continue;
    out.push({ id: f.AA, ko: +f.AD * 1000, ev: f.AE, dep: f.AF, jh: f.JA || null, ja: f.JB || null, th: f.PX || null, ta: f.PY || null, wu: f.WU || null, wv: f.WV || null, lig });
  }
  return out;
}

// ------------------------------------------------------------ ad benzerliği
const TR = { 'ı': 'i', 'İ': 'i', 'ş': 's', 'ğ': 'g', 'ü': 'u', 'ö': 'o', 'ç': 'c', 'ø': 'o', 'æ': 'ae', 'ß': 'ss', 'ł': 'l', 'đ': 'd' };
const GURULTU = new Set(['fc', 'fk', 'sk', 'cf', 'ac', 'afc', 'sc', 'cd', 'sv', 'if', 'bk', 'club', 'de', 'the', 'and', 'kv', 'kaa', 'kas', 'as', 'ss', 'us', 'ud', 'nk', 'utd', 'united']);
export function norm(s) {
  s = String(s || '').toLowerCase().replace(/[ıİşğüöçøæßłđ]/g, c => TR[c] || c).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return s.replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w && !GURULTU.has(w)).join(' ');
}
const ikili = s => { const r = new Map(), t = ' ' + s + ' '; for (let i = 0; i < t.length - 1; i++) { const b = t.slice(i, i + 2); r.set(b, (r.get(b) || 0) + 1); } return r; };
export function benzer(a, b) {
  a = norm(a); b = norm(b); if (!a || !b) return 0;
  if (a === b) return 1;
  const ka = a.replace(/ /g, ''), kb = b.replace(/ /g, '');
  if (ka.length >= 4 && kb.length >= 4 && (ka.startsWith(kb) || kb.startsWith(ka))) return 0.9;
  // kelime bazında: en uzun ortak kelime (ör. "Banja Luka" ~ "Borac Banja Luka")
  const wa = a.split(' '), wb = b.split(' ');
  const ortak = wa.filter(w => w.length >= 4 && wb.includes(w)).length;
  const A = ikili(a), B = ikili(b); let k = 0, n = 0;
  for (const [x, c] of A) { n += c; k += Math.min(c, B.get(x) || 0); }
  for (const c of B.values()) n += c;
  const dice = 2 * k / n;
  return Math.max(dice, ortak ? 0.75 : 0);
}

// Maçkolik'in kısalttığı adlar (iki takımın adı birden kısaysa benzerlik yetmiyordu: Man. United - Not. Forest)
const KISA = { 'Man. United': 'Manchester Utd', 'Man. Utd': 'Manchester Utd', 'Man. City': 'Manchester City', 'Not. Forest': 'Nottingham' };
export function esle(m, adaylar, kullanilan) {
  m = { ...m, h: KISA[m.h] || m.h, a: KISA[m.a] || m.a };
  const c = adaylar.filter(e => Math.abs(e.ko - m.ko) <= 20 * DK && !kullanilan.has(e.id))
    .map(e => ({ e, p: benzer(m.h, e.ev) + benzer(m.a, e.dep), t: Math.max(benzer(m.h, e.ev), benzer(m.a, e.dep)) }))
    .sort((x, y) => y.p - x.p);
  if (!c.length) return null;
  const [b, s] = c;
  // kabul: iki takımın toplam benzerliği yeterli VE ikinciyle arada fark var
  if ((b.p >= 0.9 || (b.t >= 0.75 && b.p >= 0.75)) && (!s || b.p - s.p >= 0.25)) return b.e;
  return null;
}

// ------------------------------------------------------------ Bet365 oranları
export function oranCoz(j, jh, ja, buro = BET365) {
  const d = j && j.data && j.data.findOddsByEventId;
  const o = { var: false };
  for (const b of (d && d.odds) || []) {
    if (b.bookmakerId !== buro || b.bettingScope !== 'FULL_TIME') continue;
    o.var = true;
    const sec = (f, alan) => { const x = b.odds.find(f); return x ? +x[alan] : NaN; };
    const iki = (f1, f2) => ['opening', 'value'].map(a => [sec(f1, a), sec(f2, a)]);
    if (b.bettingType === 'HOME_DRAW_AWAY') {
      const x = b.odds.find(y => !y.eventParticipantId), diger = b.odds.filter(y => y.eventParticipantId);
      let ev = diger.find(y => y.eventParticipantId === jh), dep = diger.find(y => y.eventParticipantId === ja);
      if ((!ev || !dep) && diger.length === 2) { ev = diger[0]; dep = diger[1]; } // yedek: Flashscore sırası ev, dep
      if (x && ev && dep) { o.ac = [+ev.opening, +x.opening, +dep.opening]; o.gu = [+ev.value, +x.value, +dep.value]; }
    } else if (b.bettingType === 'OVER_UNDER') {
      for (const [ad, h] of [['AU', '2.5'], ['AU35', '3.5']]) {
        const hv = y => String((y.handicap || {}).value) === h;
        const [ac, gu] = iki(y => hv(y) && y.selection === 'OVER', y => hv(y) && y.selection === 'UNDER');
        o['ac' + ad] = ac; o['gu' + ad] = gu;
      }
    } else if (b.bettingType === 'BOTH_TEAMS_TO_SCORE') {
      const [ac, gu] = iki(y => y.bothTeamsToScore === true, y => y.bothTeamsToScore === false);
      o.acKG = ac; o.guKG = gu;
    }
  }
  const gecerli = v => Array.isArray(v) && v.every(x => x > 1);
  for (const k of Object.keys(o)) if (k !== 'var' && !gecerli(o[k])) delete o[k];
  return o;
}

const ayni = (a, b) => String(a) === String(b);

export async function flashCalis(kok, now = Date.now(), al = fetch) {
  const kv = path.join(kok, 'kv'), pub = path.join(kok, 'public');
  const oku = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(kv, f), 'utf8')); } catch { return d; } };
  const yaz = (f, v) => fs.writeFileSync(path.join(kv, f), JSON.stringify(v));
  const durum = oku('fs_durum.json', { log: [] });
  const yavas = now < (durum.yavasBitis || 0);
  const bugun = istTarih(now), yarin = istTarih(now + 864e5);
  let istek = 0, hata = null;
  const getir = async (u, json) => {
    if (istek >= ISTEK_MAX) throw new Error('tur sınırı');
    if (istek) await new Promise(r => setTimeout(r, 400));
    istek++;
    const r = await al(u, { headers: json ? H : { ...H, 'x-fsign': 'SW9D1eZo' } });
    if (!r.ok) { const e = new Error('HTTP ' + r.status); e.kod = r.status; throw e; }
    return json ? r.json() : r.text();
  };
  const sorun = e => {
    hata = String(e.message || e);
    if (e.kod === 403 || e.kod === 429) { durum.yavasBitis = now + 2 * 3600e3; hata += ' (yavaş mod 2 saat)'; }
  };
  let elleEs = {}; try { elleEs = JSON.parse(fs.readFileSync(path.join('flash', 'esler.json'), 'utf8')); } catch {}

  const ozet = { eslenen: 0, acilis: 0, kapanis: 0, elle: [], eslenemeyen: [] };
  for (const [t, gun] of [[bugun, 0], [yarin, 1]]) {
    const g = oku(`gun_${t}.json`, null); if (!g || !g.m) continue;
    const ms = Object.values(g.m).filter(m => !m.iptal);
    let degisti = false;

    // 1) eşleme (bülten 30 dk'da bir, eşlenmemiş yakın maç varsa 10 dk'da bir yenilenir)
    const feed = oku(`fs_feed_${t}.json`, { z: 0, e: [] });
    const esiz = ms.filter(m => !m.fs && !m.bitti && m.ko > now - 2 * 3600e3);
    const yas = now - feed.z, yakin = esiz.some(m => m.ko - now < 3 * 3600e3);
    const fsEksik = ms.some(m => m.fs && !m.fsT && !m.bitti) && (feed.e.length && !('th' in feed.e[0]));
    if (!hata && (esiz.length || fsEksik) && (fsEksik || yas > 30 * DK || (yakin && yas > 10 * DK)) && !(yavas && yas < 60 * DK)) {
      try { feed.e = feedAyristir(await getir(FEED(gun), false)); feed.z = now; yaz(`fs_feed_${t}.json`, feed); }
      catch (e) { sorun(e); }
    }
    const kullanilan = new Set(ms.map(m => m.fs).filter(Boolean));
    const byId = new Map(feed.e.map(e => [e.id, e]));
    for (const m of ms) if (m.fs && !m.fsT && byId.get(m.fs)) { const x = byId.get(m.fs); m.fsT = [x.th || null, x.wu || null, x.ta || null, x.wv || null]; degisti = true; }
    for (const m of ms) { const x = m.fs && byId.get(m.fs); if (x && x.lig && m.fsL !== x.lig) { m.fsL = x.lig; degisti = true; } } // Flashscore lig adı: site lig filtresi (Bet365/Bwin/Betfair arşiv dili)
    for (const m of esiz) {
      const k = m.h + '|' + m.a;
      const e = elleEs[k] ? (byId.get(elleEs[k]) || { id: elleEs[k] }) : esle(m, feed.e, kullanilan);
      if (e) { m.fs = e.id; m.fsL = e.lig || null; m.fsH = e.jh || null; m.fsA = e.ja || null; m.fsAd = (e.ev || '') + ' - ' + (e.dep || ''); m.fsT = [e.th || null, e.wu || null, e.ta || null, e.wv || null]; kullanilan.add(e.id); degisti = true; }
      else if (m.fs && !m.fsT && byId.get(m.fs)) { const x = byId.get(m.fs); m.fsT = [x.th || null, x.wu || null, x.ta || null, x.wv || null]; degisti = true; }
    }

    // 2) oranlar
    // son 10 dk'daki maçlar önce (istek sınırına takılsalar bile kapanışları kaçmasın)
    const sira = [...ms].sort((x, y) => ((x.ko - now <= KAPANIS_DK * DK && x.ko > now) ? 0 : 1) - ((y.ko - now <= KAPANIS_DK * DK && y.ko > now) ? 0 : 1) || x.ko - y.ko);
    for (const m of sira) {
      if (!m.fs || m.bitti) continue;
      const kalan = m.ko - now;
      // maç başladıysa: kapanış gol oranlarını da kilitle (1X2'yi Maçkolik adımı kilitler)
      if (m.kilit) {
        if (!m.kpAU && m.guAU && m.guKaynak === 'flashscore') { m.kpAU = m.guAU; m.kpKG = m.guKG || null; m.kpAU35 = m.guAU35 || null; degisti = true; }
        for (const { k: bk } of EK_BURO) { const b = m[bk]; if (b && !b.kp && b.gu) { for (const k of ['', 'AU', 'AU35', 'KG']) b['kp' + k] = b['gu' + k] || null; b.kZ = m.ko; degisti = true; } }
        continue;
      }
      // Flashscore'da Bet365 açılışı varsa site oradaki gibi gösterir (önceden AiScore'dan girilmiş olsa da)
      if (m.fsAc && m.acFs && m.acKaynak !== 'flashscore') { m.ac = m.acFs; m.acKaynak = 'flashscore'; degisti = true; }
      if (kalan <= 0) continue;
      // kapanış: maça kadar 30 dk'da bir güncellenir; son 10 dk'da her durumda yeniden kontrol edilir (değiştiyse yazılır)
      const kapanisZamani = (kalan <= KAPANIS_DK * DK && now - (m.fsGuZ || 0) > 4 * DK) || (kalan <= GUNCEL_PENCERE * DK && now - (m.fsGuZ || 0) >= GUNCEL_DK * DK); // maça 24 saat kalandan itibaren 30 dk.da bir
      const ekEksik = EK_BURO.filter(b => !(m[b.k] && m[b.k].ac) && !(m[b.k + 'Yok'] >= 3));
      const acilisLazim = (!m.fsAc || ekEksik.length) && now - (m.fsDen || 0) > (yavas ? 120 : 60) * DK;
      if (!kapanisZamani && !acilisLazim) continue;
      if (hata) break;
      let o, j;
      const yan = {};
      try {
        yan.DE = j = await getir(ODDS(m.fs, 'DE'), true); o = oranCoz(j, m.fsH, m.fsA);
        for (const b of EK_BURO) if (!yan[b.geo] && ((kapanisZamani && m[b.k]) || ekEksik.includes(b))) yan[b.geo] = await getir(ODDS(m.fs, b.geo), true);
      } catch (e) { if (/tur sınırı/.test(e.message)) { if (!o) break; } else { sorun(e); if (!o) break; } }
      m.fsDen = now; degisti = true;
      if (kapanisZamani) m.fsGuZ = now;
      // Bwin, Betfair
      for (const b of EK_BURO) {
        if (!yan[b.geo]) continue;
        const w = oranCoz(yan[b.geo], m.fsH, m.fsA, b.id);
        if (!w.var) { if (!kapanisZamani) m[b.k + 'Yok'] = (m[b.k + 'Yok'] || 0) + 1; continue; }
        const x = m[b.k] || (m[b.k] = {});
        if (w.ac && !x.ac) { x.ac = w.ac; for (const k of ['AU', 'AU35', 'KG']) if (w['ac' + k]) x['ac' + k] = w['ac' + k]; ozet[b.k] = (ozet[b.k] || 0) + 1; }
        if (kapanisZamani && w.gu) { for (const k of ['', 'AU', 'AU35', 'KG']) x['gu' + k] = w['gu' + k] || x['gu' + k] || null; x.guZ = now; }
      }
      if (!o.var) continue; // Bet365 bu maçta (henüz) yok → AiScore yedeği
      if (o.ac && !m.fsAc) {
        m.fsAc = 1; m.acFs = o.ac; m.ac = o.ac; m.acKaynak = 'flashscore';
        for (const k of ['acAU', 'acAU35', 'acKG']) if (o[k]) m[k] = o[k];
        ozet.acilis++;
      }
      if (kapanisZamani && o.gu) {
        m.fsGuZ = now;
        if (!ayni(m.gu, o.gu)) m.guZ = now;
        m.gu = o.gu; m.guKaynak = 'flashscore';
        m.guAU = o.guAU || m.guAU || null; m.guAU35 = o.guAU35 || m.guAU35 || null; m.guKG = o.guKG || m.guKG || null;
        ozet.kapanis++;
      }
    }
    if (degisti) yaz(`gun_${t}.json`, g);
    for (const m of ms) {
      if (m.bitti) continue;
      const ad = `${m.s} ${m.h} - ${m.a}`;
      if (m.fs) ozet.eslenen++; else ozet.eslenemeyen.push(ad);
      if (!m.ac && ((m.bw && m.bw.ac) || (m.bf && m.bf.ac))) ozet.elle.push(t + ' ' + ad); // Bet365'i olmayıp başka büroda oranı olan maçlar
    }
  }
  try { ozet.korner = await kornerTopla(kv, pub, now, getir, [bugun, yarin], oku, yaz); } catch (e) { if (!/tur sınırı/.test(String(e.message))) ozet.korner = String(e.message || e); }
  if (hata) { durum.log.unshift(istTarih(now) + ' ' + istSaat(now) + ' ' + hata); durum.log.length = Math.min(durum.log.length, 30); }
  yaz('fs_durum.json', durum);
  fs.writeFileSync(path.join(pub, 'flash_durum.json'), JSON.stringify({
    kaynak: 'Flashscore (Bet365 + Bwin + Betfair açılış + kapanış, 1X2 + 2.5/3.5 Alt-Üst + KG); Bet365 yoksa AiScore elle', simdi: istTarih(now) + ' ' + istSaat(now),
    yavasMod: yavas ? 1 : 0, istek, eslenen: ozet.eslenen,
    elle_yapilacak: ozet.elle, eslenemeyen: ozet.eslenemeyen, kayit: durum.log.slice(0, 15),
  }));
  return { istek, korner: ozet.korner, acilis: ozet.acilis, bwin: ozet.bw || 0, betfair: ozet.bf || 0, kapanis: ozet.kapanis, eslenen: ozet.eslenen, elle: ozet.elle.length, hata };
}

// ------------------------------------------------------------ 🚩 Korner: bültendeki takımların son maç kornerleri (Flashscore maç istatistikleri)
// kv/kor_takim.json { takımId: { ad, z, mac: [id] } }   kv/kor_mac.json { maçId: [ko, evId, depId, evK, depK, evK1, depK1] | [ko, evId, depId] (istatistik yok) }
// public/korner_gun.json { "Ev|Dep": { e: [attığı, yediği, n, maçToplamOrt, İYattığı, İYyediği], d: [...] } }  (üstel ağırlık, yarı ömür ~10 maç)
const KOR_MAX = 110, KOR_SON = 20, KOR_AL = 0.07;
export function statKorner(txt) {
  const sek = {}; let ad = '';
  for (const b of String(txt).split('~')) {
    if (b.startsWith('SE÷')) { ad = b.slice(3).split('¬')[0]; continue; }
    const m = b.match(/SG÷Corner kicks¬SH÷(\d+)¬SI÷(\d+)/);
    if (m && !sek[ad]) sek[ad] = [+m[1], +m[2]];
  }
  return sek.Match ? [...sek.Match, ...(sek['1st Half'] || [null, null])] : null;
}
async function kornerTopla(kv, pub, now, getir, gunler, oku, yaz) {
  const T = oku('kor_takim.json', {}), M = oku('kor_mac.json', {}), GM = oku('kor_gol.json', {}); // GM: Gol Motoru formu [ko, evId, depId, msEv, msDep, iyEv, iyDep, evAd, depAd]
  let say = 0;
  const al = async (u, json) => { if (say >= KOR_MAX) throw new Error('tur sınırı'); say++; return getir(u, json); };
  const maclar = [];
  for (const t of gunler) { const g = oku(`gun_${t}.json`, null); if (g) for (const m of Object.values(g.m)) if (m.fsT && m.fsT[0] && m.fsT[2] && !m.iptal && (m.ac || (m.bw && m.bw.ac) || (m.bf && m.bf.ac))) maclar.push(m); }
  maclar.sort((a, b) => (a.bitti ? 1 : 0) - (b.bitti ? 1 : 0) || a.ko - b.ko); // yakında oynanacak maçların takımları önce
  const takimlar = new Map();
  for (const m of maclar) { takimlar.set(m.fsT[0], m.fsT[1]); takimlar.set(m.fsT[2], m.fsT[3]); }
  let hata = null;
  try {
    // 1) takımın son maç listesi (günde bir)
    for (const [id, wu] of takimlar) {
      const x = T[id] || (T[id] = { ad: wu, z: 0, mac: [] });
      if ((now - x.z < 20 * 3600e3 && x.g) || !wu) continue; // x.g: gol formu da alındı
      if (say >= KOR_MAX / 2) break; // turun yarısı listelere, kalanı istatistiklere
      const txt = await al(`https://www.flashscore.com/team/${wu}/${id}/results/`, false);
      const L = [];
      for (const blok of String(txt).split('~')) {
        if (!blok.startsWith('AA÷')) continue;
        const f = {}; for (const p of blok.split('¬')) { const i = p.indexOf('÷'); if (i > 0 && !(p.slice(0, i) in f)) f[p.slice(0, i)] = p.slice(i + 1); }
        if (f.AC !== '3' || !f.PX || !f.PY) continue;
        L.push([+f.AD * 1000, f.AA, f.PX, f.PY]);
        if (f.AG != null && f.AH != null && f.BC != null && f.BD != null && !GM[f.AA]) GM[f.AA] = [+f.AD * 1000, f.PX, f.PY, +f.AG, +f.AH, +f.AG - +f.BC, +f.AH - +f.BD, f.AE || '', f.AF || ''];
      }
      L.sort((a, b) => b[0] - a[0]);
      x.mac = L.slice(0, KOR_SON).map(r => r[1]); x.z = now; x.g = 1; x.gm = [...new Set(L.map(r => r[1]))].slice(0, 20);
      for (const [ko, mid, h, a] of L.slice(0, KOR_SON)) if (!M[mid]) M[mid] = [ko, h, a, 'bekle'];
    }
    // 2) eksik maç istatistikleri: takım takım (yakın maçın takımı önce)
    for (const [id] of takimlar) for (const mid of (T[id] || {}).mac || []) {
      const v = M[mid]; if (!v || v[3] !== 'bekle') continue;
      const k = statKorner(await al(`https://global.flashscore.ninja/2/x/feed/df_st_1_${mid}`, false));
      M[mid] = k ? [v[0], v[1], v[2], ...k] : [v[0], v[1], v[2]];
    }
  } catch (e) { if (!/tur sınırı/.test(String(e.message))) hata = String(e.message || e); }
  // 3) eğilimler
  const egilim = id => {
    const x = T[id]; if (!x) return null;
    const R = x.mac.map(mid => M[mid]).filter(v => v && v.length >= 5 && v[3] !== 'bekle').sort((a, b) => a[0] - b[0]);
    if (R.length < 5) return null;
    let fo = null, ag = null, f1 = null, a1 = null, top = 0;
    for (const v of R) {
      const ev = v[1] === id, k = ev ? v[3] : v[4], y = ev ? v[4] : v[3], k1 = ev ? v[5] : v[6], y1 = ev ? v[6] : v[5];
      fo = fo === null ? k : fo + KOR_AL * (k - fo); ag = ag === null ? y : ag + KOR_AL * (y - ag); top += v[3] + v[4];
      if (k1 != null) { f1 = f1 === null ? k1 : f1 + KOR_AL * (k1 - f1); a1 = a1 === null ? y1 : a1 + KOR_AL * (y1 - a1); }
    }
    const r2 = z => z === null ? null : Math.round(z * 100) / 100;
    return [r2(fo), r2(ag), R.length, r2(top / R.length), r2(f1), r2(a1)];
  };
  const cikti = {};
  for (const m of maclar) { const e = egilim(m.fsT[0]), d = egilim(m.fsT[2]); if (e && d) cikti[m.h + '|' + m.a] = { e, d }; }
  // eski maç kayıtlarını buda (60 gün)
  for (const [k, v] of Object.entries(M)) if (now - v[0] > 400 * 864e5) delete M[k];
  // Gol Motoru: iki takımın son 10 maçı [zaman(sn), ev mi, MS attığı, MS yediği, İY attığı, İY yediği, rakip]
  //  ee / dd: ondan önceki 5 maç (adı yok), sitede gösterilmez
  const form = (id, ko, bas = 0, son = 10) => { const x = T[id]; if (!x || !x.gm) return null;
    return [...new Set(x.gm)].map(mid => GM[mid]).filter(v => v && v[0] < (ko || now) - 2 * 3600e3).sort((a, b) => b[0] - a[0]).slice(bas, son).map(v => { const ev = v[1] === id;
      return [Math.round(v[0] / 1000), ev ? 1 : 0, ev ? v[3] : v[4], ev ? v[4] : v[3], ev ? v[5] : v[6], ev ? v[6] : v[5], ev ? v[8] : v[7]]; }); };
  const gol = {};
  for (const m of maclar) { const e = form(m.fsT[0], m.ko), d = form(m.fsT[2], m.ko); if (e && d && e.length >= 3 && d.length >= 3) gol[m.h + '|' + m.a] = { e, d, ee: form(m.fsT[0], m.ko, 10, 15).map(z => z.slice(0, 6)), dd: form(m.fsT[2], m.ko, 10, 15).map(z => z.slice(0, 6)) }; }
  for (const [k, v] of Object.entries(GM)) if (now - v[0] > 400 * 864e5) delete GM[k];
  yaz('kor_takim.json', T); yaz('kor_mac.json', M); yaz('kor_gol.json', GM);
  fs.writeFileSync(path.join(pub, 'gol_gun.json'), JSON.stringify({ z: now, mac: gol }));
  fs.writeFileSync(path.join(pub, 'korner_gun.json'), JSON.stringify({ z: now, mac: cikti }));
  return { istek: say, mac: Object.keys(cikti).length, bekleyen: Object.values(M).filter(v => v[3] === 'bekle').length, hata };
}
