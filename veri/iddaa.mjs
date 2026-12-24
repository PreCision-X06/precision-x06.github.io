// İddaa açılış / kapanış oranları: Maçkolik iddaa bülteni (günün bülteni, sayfada gömülü JSON)
// Açılış = maçın bültende ilk görüldüğü oran, kapanış = maç başlamadan önce görülen son oran.
// Skorlar CortenScore (Bet365) kayıtlarından, aynı saat + benzer takım adı ile eşleştirilerek alınır.
import fs from 'node:fs';
import path from 'node:path';

const URL_ = 'https://www.mackolik.com/iddaa';
const UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36';
const TZ = 3 * 3600e3;
const istTarih = ms => new Date(ms + TZ).toISOString().slice(0, 10);
const istSaat = ms => new Date(ms + TZ).toISOString().slice(11, 16);
const unesc = s => s.replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const temiz = s => unesc(s).replace(/\s+/g, ' ').trim();
const num = v => { const x = parseFloat(String(v).replace(',', '.')); return x > 1 ? x : null; };

export function ayikla(html) {
  const out = [];
  const re = /data-settings="(\{&quot;[^"]*)"\s+data-event-id="([^"]+)" data-iddaa-code="(\d+)"/g;
  const satirlar = [...html.matchAll(/<tr class="widget-iddaa-events__row widget-iddaa-events__row--markets-summary"[\s\S]*?<\/tr>/g)];
  // takım adları ve lig: özet satırlarından (iddaa kodu sırası ile aynı sırada gelir)
  const ozet = satirlar.map(m => {
    const t = m[0];
    const ev = (t.match(/team-name--home"[^>]*>([^<]+)</) || [])[1], dep = (t.match(/team-name--away"[^>]*>([^<]+)</) || [])[1];
    const lig = (t.match(/competition-short" title="([^"]+)"/) || [])[1], kisa = (t.match(/competition-short"[^>]*>([^<]+)</) || [])[1];
    const utc = +(t.match(/data-utc="(\d+)"/) || [])[1];
    return { ev: ev && temiz(ev), dep: dep && temiz(dep), lig: lig && temiz(lig), kisa: kisa && temiz(kisa), utc };
  });
  let i = 0;
  for (const m of html.matchAll(re)) {
    let j; try { j = JSON.parse(unesc(m[1])).iddaaEventId; } catch { i++; continue; }
    const o = ozet[i++] || {};
    const pz = {};
    for (const mk of Object.values(j.marketCollection || {})) pz[mk.name] = Object.values(mk.selectionCollection || {}).map(x => ({ ad: x.name, oran: num(x.odd) }));
    const al = (ad, sec) => { const p = pz[ad]; if (!p) return null; const v = sec.map(s => (p.find(x => x.ad === s) || {}).oran); return v.every(Boolean) ? v : null; };
    out.push({
      kod: String(j.code || m[3]), ko: (j.time ? j.time * 1000 : o.utc), ev: o.ev, dep: o.dep, lig: o.lig || '', kisa: o.kisa || '',
      ms: al('Maç Sonucu', ['1', 'X', '2']), au: al('2,5 Alt/Üst', ['Üst', 'Alt']), kg: al('Karşılıklı Gol', ['Var', 'Yok']),
    });
  }
  return out.filter(x => x.ev && x.dep && x.ko);
}

// Nesine herkese açık iddaa bülteni (resmî iddaa kodları ve oranları; Maçkolik ile aynı kodlar).
// 19.12.2026: Maçkolik iddaa sayfası sunucumuza 403 verdiği için birincil kaynak Nesine, Maçkolik yedek.
const NESINE = 'https://cdnbulten.nesine.com/api/bulten/getprebultenfull';
// Nesine lig adı -> sitedeki (Maçkolik) "Ülke - Lig" biçimi (Radar lig filtresi bu biçimi bekliyor)
const NS_LIG = { 'Türkiye Süper Ligi': 'Türkiye - Süper Lig', 'Türkiye 1. Lig': 'Türkiye - TFF 1. Lig', 'Almanya Bundesliga 2': 'Almanya - 2. Bundesliga',
  'Hollanda 1. Lig': 'Hollanda - 2. Lig', 'Portekiz Premier Lig': 'Portekiz - Primeira Liga', 'Belçika Pro Lig': 'Belçika - 1. Lig A', 'Japonya J Ligi': 'Japonya - Japon 1. Ligi',
  'Macaristan 1. Ligi': 'Macaristan - NB I', 'Avustralya A-Ligi': 'Avustralya - A Lig' };
const NS_COK = ['Güney Kore', 'Suudi Arabistan', 'Kuzey İrlanda', 'Güney Afrika', 'Bosna Hersek', 'Hong Kong', 'El Salvador', 'Çek Cumhuriyeti', 'Birleşik Arap Emirlikleri', 'Afrika (CAF)'];
export function nesineLig(n) {
  n = String(n || '').trim(); if (!n) return ''; if (NS_LIG[n]) return NS_LIG[n];
  const c = NS_COK.find(x => n.startsWith(x + ' ')); if (c) return c + ' - ' + n.slice(c.length + 1);
  const i = n.indexOf(' '); return i > 0 ? n.slice(0, i) + ' - ' + n.slice(i + 1) : n;
}
export function nesineAyikla(j) {
  const lig = new Map((j?.sg?.LA || []).map(l => [String(l.LID), l.N]));
  const out = [];
  for (const e of j?.sg?.EA || []) {
    if (e.TYPE !== 1 || !e.MA || !e.MA.length || !e.HN || !e.AN || !e.ESD) continue;
    const pz = (id, sov) => { const m = e.MA.find(x => x.MTID === id && (sov == null || x.SOV === sov)); if (!m) return null; const o = n => num((m.OCA.find(x => x.N === n) || {}).O); return o; };
    const ms = pz(1), au = pz(12, 2.5), kg = pz(38), i05 = pz(209, 0.5), i15 = pz(14, 1.5), ie05 = pz(455, 0.5), id05 = pz(457, 0.5); // 209 = İY 0.5 A/Ü, 14 = İY 1.5 A/Ü (N1 Alt, N2 Üst) — oran modeliyle doğrulandı
    const v = (f, ns) => { if (!f) return null; const a = ns.map(f); return a.every(Boolean) ? a : null; };
    const ln = nesineLig(lig.get(String(e.LC)));
    out.push({ kod: String(e.C), ko: e.ESD, ev: temiz(e.HN), dep: temiz(e.AN), lig: ln, kisa: ln,
      ms: v(ms, [1, 2, 3]), au: v(au, [2, 1]), kg: v(kg, [1, 2]), iy05: v(i05, [2, 1]), iy15: v(i15, [2, 1]), iyEv05: v(ie05, [2, 1]), iyDep05: v(id05, [2, 1]) }); // 455/457 = İY ev/dep 0.5 A/Ü (modelle doğrulandı) // au/iy = [Üst, Alt], kg = [Var, Yok]
  }
  return out;
}

// ---- takım adı eşleştirme
const KATLA = { 'ş': 's', 'ı': 'i', 'ğ': 'g', 'ü': 'u', 'ö': 'o', 'ç': 'c', 'â': 'a', 'é': 'e', 'á': 'a', 'í': 'i', 'ó': 'o', 'ú': 'u', 'ñ': 'n', 'ã': 'a' };
const DOLGU = new Set(['fc', 'sk', 'fk', 'ac', 'cf', 'sc', 'as', 'afc', 'club', 'kulubu', 'cd', 'ca', 'ud', 'rc', 'sv', 'vfb', 'vfl', 'tsg', 'bk', 'if', 'ff', 'de', 'la', 'the', 'united', 'city', 'utd', 'real', 'sporting', 'athletic', 'atletico', 'st', 'saint', 'al']);
const norm = s => String(s || '').toLowerCase().replace(/[şığüöçâéáíóúñã]/g, c => KATLA[c]).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
function benzer(a, b) {
  const A = norm(a), B = norm(b);
  const As = A.filter(x => !DOLGU.has(x) && x.length >= 3), Bs = B.filter(x => !DOLGU.has(x) && x.length >= 3);
  for (const x of As.length ? As : A) for (const y of Bs.length ? Bs : B) {
    if (x === y) return true;
    if (x.length >= 4 && y.length >= 4 && (x.startsWith(y.slice(0, 5)) || y.startsWith(x.slice(0, 5)))) return true;
  }
  return false;
}

function iyms(iy, ms) {
  const s = x => { const [a, b] = String(x).split('-').map(Number); return a > b ? '1' : a < b ? '2' : 'X'; };
  return iy && ms ? s(iy) + '/' + s(ms) : '';
}

export async function iddaaCalis(kok, now = Date.now()) {
  const kv = path.join(kok, 'kv'), pub = path.join(kok, 'public');
  const oku = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(kv, f), 'utf8')); } catch { return d; } };
  const yaz = (f, v) => fs.writeFileSync(path.join(kv, f), JSON.stringify(v));
  const durum = oku('iddaa_durum.json', { son: 0, log: [] });
  const bugun = istTarih(now), dun = istTarih(now - 864e5);
  const gunler = { [dun]: oku(`iddaa_gun_${dun}.json`, null), [bugun]: oku(`iddaa_gun_${bugun}.json`, null) };
  for (const t of [dun, bugun]) gunler[t] = gunler[t] || { tarih: t, m: {} };
  const hepsi = () => Object.values(gunler).flatMap(g => Object.values(g.m));

  // ne zaman indirilecek: 10 dakikada bir; 15 dk içinde başlayacak maç varsa her turda
  // Maçkolik 403 (engel) verirse 3 saat boyunca yavaş mod: 25 dakikada bir + maça 15 dk kala, en sık 10 dakikada bir
  const yakin = hepsi().some(m => !m.kilit && m.ko - now <= 15 * 60e3 && m.ko > now - 5 * 60e3);
  const yavas = now < (durum.yavasBitis || 0); // yalnız Maçkolik yedeği için
  const aralik = 9.5 * 60e3, enAz = 0;
  let indirildi = false, hata = null;
  if (now - (durum.sonDeneme || 0) >= enAz && (now - durum.son >= aralik || yakin)) {
    durum.sonDeneme = now;
    try {
      let liste = null;
      try {
        const r = await fetch(NESINE, { headers: { 'user-agent': 'PreCision-X veri (github actions)', accept: 'application/json' } });
        if (!r.ok) throw new Error('Nesine HTTP ' + r.status);
        const nj = await r.json(); globalThis.PX_NESINE = nj; // basketbol bülteni de aynı yanıttan (basket.mjs)
        liste = nesineAyikla(nj);
        if (!liste.length) throw new Error('Nesine bülteninde maç bulunamadı');
        durum.kaynak = 'Nesine';
      } catch (eN) {
        if (yavas) throw new Error(String(eN.message || eN) + ' · Maçkolik yedeği yavaş modda');
        const r = await fetch(URL_, { headers: { 'user-agent': UA, 'accept-language': 'tr-TR,tr;q=0.9' } });
        if (!r.ok) throw new Error(String(eN.message || eN) + ' · Maçkolik HTTP ' + r.status);
        liste = ayikla(await r.text());
        if (!liste.length) throw new Error('sayfada maç bulunamadı (yapı değişmiş olabilir)');
        durum.kaynak = 'Maçkolik';
      }
      for (const x of liste) {
        const t = istTarih(x.ko); if (!gunler[t]) gunler[t] = oku(`iddaa_gun_${t}.json`, null) || { tarih: t, m: {} };
        const g = gunler[t], m = g.m[x.kod] || (g.m[x.kod] = { kod: x.kod, d: t, s: istSaat(x.ko), ko: x.ko, ev: x.ev, dep: x.dep, lig: x.lig, kisa: x.kisa });
        if (m.kilit || now >= m.ko) continue;
        if (x.ms) { m.ac = m.ac || x.ms; m.gu = x.ms; m.guZ = now; }
        if (x.au) { m.acAU = m.acAU || x.au; m.guAU = x.au; }
        if (x.kg) { m.acKG = m.acKG || x.kg; m.guKG = x.kg; }
        if (durum.kaynak === 'Nesine') { m.guI05 = x.iy05 || null; m.guI15 = x.iy15 || null; m.guIE05 = x.iyEv05 || null; m.guID05 = x.iyDep05 || null; } // oran alarmı için güncel İY alt/üst
      }
      durum.son = now; indirildi = true;
    } catch (e) { hata = String(e.message || e); if (/Maçkolik HTTP (403|429)/.test(hata)) { durum.yavasBitis = now + 3 * 3600e3; hata += ' (yavaş mod 3 saat)'; } }
  }
  // kapanış kilidi: başlama saati geçince son görülen oran
  for (const m of hepsi()) if (!m.kilit && now >= m.ko) { m.kilit = 1; m.kp = m.gu || null; m.kpAU = m.guAU || null; m.kpKG = m.guKG || null; m.kZ = m.guZ || null; }

  // skorlar: önce Maçkolik (iddaa kodu ile birebir), sonra CortenScore kayıtlarından eşleştir
  for (const g of Object.values(gunler)) {
    const sk = oku(`mk_skor_${g.tarih}.json`, null), skD = oku(`mk_skor_${istTarih(Date.parse(g.tarih) - 864e5 + 12 * 3600e3)}.json`, null);
    if (!sk && !skD) continue;
    for (const m of Object.values(g.m)) {
      if (m.bitti || !m.kilit) continue;
      const k = (sk && sk[m.kod]) || (skD && skD[m.kod]); if (!k) continue;
      m.es = 'Maçkolik #' + m.kod;
      if (k.d === 'iptal') { m.supheli = 'iptal/ertelendi'; continue; }
      if (k.d === 'bitti' && k.ms) { m.iy = k.iy; m.ms = k.ms; m.bitti = 1; if (k.supheli) m.supheli = k.supheli; }
      else if (k.d === 'oynaniyor') { if (k.iy) m.iy = k.iy; }
    }
  }
  for (const g of Object.values(gunler)) {
    const b = oku(`gun_${g.tarih}.json`, null); if (!b) continue;
    const bm = Object.values(b.m);
    for (const m of Object.values(g.m)) {
      if (m.bitti || !m.kilit) continue;
      const k = bm.find(x => Math.abs(x.ko - m.ko) <= 10 * 60e3 && (benzer(x.h, m.ev) || benzer(x.a, m.dep)));
      if (!k) continue;
      m.es = k.h + ' - ' + k.a;
      if (k.supheli) { m.supheli = k.supheli; continue; }
      if (k.bitti && k.iy && k.ms) { m.iy = k.iy; m.ms = k.ms; m.bitti = 1; }
    }
  }
  // arşiv
  const arsiv = oku('iddaa_arsiv.json', []), varK = new Map(arsiv.map((r, i) => [r[0] + r[4] + r[5], i]));
  for (const g of Object.values(gunler)) for (const m of Object.values(g.m)) {
    if (!m.bitti || m.supheli || !m.ac || !m.kp) continue;
    const r = [m.d, m.s, '', m.lig, m.ev, m.dep, m.iy, m.ms, ...m.ac, ...m.kp, iyms(m.iy, m.ms),
      ...(m.acAU || ['', '']), ...(m.kpAU || ['', '']), ...(m.acKG || ['', '']), ...(m.kpKG || ['', ''])];
    const k = r[0] + r[4] + r[5];
    if (varK.has(k)) arsiv[varK.get(k)] = r; else { varK.set(k, arsiv.length); arsiv.push(r); }
  }
  // kaydet
  for (const g of Object.values(gunler)) if (Object.keys(g.m).length) yaz(`iddaa_gun_${g.tarih}.json`, g);
  if (hata) { durum.log.unshift(istTarih(now) + ' ' + istSaat(now) + ' ' + hata); durum.log.length = Math.min(durum.log.length, 30); }
  yaz('iddaa_durum.json', durum); yaz('iddaa_arsiv.json', arsiv);

  const liste = g => ({ tarih: g.tarih, simdi: istSaat(now), maclar: Object.values(g.m).sort((a, b) => a.ko - b.ko).map(m => ({
    kod: m.kod, saat: m.s, ulke: '', lig: m.lig, ev: m.ev, dep: m.dep,
    durum: m.bitti ? 'bitti' : now >= m.ko ? 'basladi' : 'bekliyor',
    acilis: m.ac || null, kapanis: m.kilit ? (m.kp || null) : (m.gu || null), kapanisKilitli: m.kilit ? 1 : 0,
    kapanisSaat: (m.kilit ? m.kZ : m.guZ) ? istSaat(m.kilit ? m.kZ : m.guZ) : null,
    acilisAltUst: m.acAU || null, kapanisAltUst: m.kilit ? (m.kpAU || null) : (m.guAU || null),
    acilisKG: m.acKG || null, kapanisKG: m.kilit ? (m.kpKG || null) : (m.guKG || null),
    guncelIY05: m.kilit ? null : (m.guI05 || null), guncelIY15: m.kilit ? null : (m.guI15 || null),
    guncelIYEv05: m.kilit ? null : (m.guIE05 || null), guncelIYDep05: m.kilit ? null : (m.guID05 || null), ko: m.ko,
    iy: m.iy || null, ms: m.ms || null, iyms: iyms(m.iy, m.ms) || null, supheli: m.supheli || null, eslesme: m.es || null,
  })) });
  fs.writeFileSync(path.join(pub, 'iddaa_bugun.json'), JSON.stringify(liste(gunler[bugun])));
  fs.writeFileSync(path.join(pub, 'iddaa_dun.json'), JSON.stringify(liste(gunler[dun])));
  { const yt = istTarih(now + 864e5), gy = gunler[yt] || oku(`iddaa_gun_${yt}.json`, null); if (gy) fs.writeFileSync(path.join(pub, 'iddaa_yarin.json'), JSON.stringify(liste(gy))); }
  // Arşiv her gün yalnız 00:00 – 07:00 (İstanbul) yayınlanır; gün boyu sitedeki iddaa arşivi sabit kalır
  const arsivIzin = new Date(now + 3 * 3600e3).getUTCHours() < 7;
  if (!arsivIzin && fs.existsSync(path.join(pub, 'iddaa_arsiv.json'))) return { indirildi, hata, mac: Object.keys(gunler[bugun].m).length, arsiv: arsiv.length };
  fs.writeFileSync(path.join(pub, 'iddaa_arsiv.json'), JSON.stringify(arsiv));
  const q = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const csv = tur => '﻿' + ['tarih,ev_sahibi,deplasman,iy_ev_gol,iy_dep_gol,ms_ev_gol,ms_dep_gol,ms1,ms0,ms2,iyms,ust25,alt25,kgvar,kgyok',
    ...arsiv.map(r => { const [ih, ia] = r[6].split('-'), [mh, ma] = r[7].split('-'), k = tur === 'kapanis';
      return [r[0], r[4], r[5], ih, ia, mh, ma, ...(k ? r.slice(11, 14) : r.slice(8, 11)), r[14], ...(k ? r.slice(17, 19) : r.slice(15, 17)), ...(k ? r.slice(21, 23) : r.slice(19, 21))].map(q).join(','); })].join('\n') + '\n';
  fs.writeFileSync(path.join(pub, 'iddaa_arsiv_acilis.csv'), csv('acilis'));
  fs.writeFileSync(path.join(pub, 'iddaa_arsiv_kapanis.csv'), csv('kapanis'));
  return { indirildi, hata, mac: Object.keys(gunler[bugun].m).length, arsiv: arsiv.length };
}
