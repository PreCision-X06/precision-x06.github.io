// PreCision-X veri Worker'\u0131
// CortenScore (MCP) \u2192 g\u00fcn\u00fcn ma\u00e7lar\u0131, Bet365 a\u00e7\u0131l\u0131\u015f / g\u00fcncel / kapan\u0131\u015f 1X2, \u0130Y/MS skorlar\u0131
// Ba\u011flant\u0131lar (Cloudflare panelinden):
//   KV namespace  : PX
//   Secret        : CS_KEY1 (zorunlu), CS_KEY2, CS_KEY3 (iste\u011fe ba\u011fl\u0131), ADMIN (elle \u00e7al\u0131\u015ft\u0131rma \u015fifresi)
//   Cron trigger  : */5 * * * *

const CS_URL = 'https://mcp.cortenscore.com/mcp';
const TZ_OFF = 3 * 3600e3;          // \u0130stanbul = UTC+3 (yaz saati yok)
const BUTCE = 40;                   // bir \u00e7al\u0131\u015fmada en fazla ara\u00e7 \u00e7a\u011fr\u0131s\u0131 (\u00fccretsiz planda 50 alt istek s\u0131n\u0131r\u0131)
const ANAHTAR_LIMIT = 490;          // anahtar ba\u015f\u0131na g\u00fcnl\u00fck \u00e7a\u011fr\u0131 (panelde 500)
const GUNCEL_DK = 20;               // ma\u00e7a bu kadar dakika kala g\u00fcncel (kapan\u0131\u015f aday\u0131) oran \u00e7ekilir
const KILIT_DK = 3;                 // ba\u015flama saatinden bu kadar dakika sonra kapan\u0131\u015f kilitlenir
const YENILE_DK = 30;               // kilitlenene kadar kapanış (güncel) oranı bu aralıkla yenilenir
const YENILE_PENCERE_SAAT = 6;      // yenileme, başlamaya bu kadar saat kalan maçlar için yapılır
const YENILE_TAVAN = 600;           // günlük toplam çağrı bu sayıya ulaşınca 30 dk yenilemesi durur (kilit/sonuç için pay kalır)
const SONUC_DK = 115;               // ba\u015flama saatinden bu kadar dakika sonra skor aran\u0131r
const SONUC_ARALIK_DK = 30;         // ayn\u0131 \u00fclke i\u00e7in skor arama aral\u0131\u011f\u0131
const IY_BEKLE_SAAT = 6;            // \u0130Y skoru gelmezse bu kadar saat bekle
const VAZGEC_SAAT = 14;             // skor hi\u00e7 gelmezse ma\u00e7\u0131 b\u0131rak
const IKINCI_TARAMA_SAAT = 12;      // g\u00fcn i\u00e7inde eklenen ma\u00e7lar i\u00e7in ikinci tarama

// list_matches aramalar\u0131 (\u00fclke etiketi metni)
const ARAMALAR = ['Turkey', 'England', 'Spain', 'Italy', 'Germany', 'France', 'Greece', 'Austria',
  'Netherlands', 'Scotland', 'Saudi Arabia', 'Australia', 'Brazil', 'Argentina', 'USA', 'Poland', 'Norway', 'Finland', 'Hungary', 'Japan', 'Mexico', 'South Korea',
  'Europe', 'Asia', 'Africa', 'South America', 'North & Central America', 'World', 'Friendly',
  'Switzerland', 'Belgium', 'Portugal', 'Denmark', 'Sweden']; // yeni ülkeler sona eklenir: günün taraması kaldığı yerden devam ettiği için bugün de taranır

// \u00dclke ligleri: [\u00fclke etiketi, lig ad\u0131 kal\u0131b\u0131]
const LIGLER = [
  ['England', /^(premier league|championship|league one|league two)$/i],
  ['Spain', /^(laliga|laliga2|laliga hypermotion|laliga ea sports)$/i],
  ['Italy', /^serie [ab]$/i],
  ['Germany', /^((2\. )?bundesliga|3\. liga)$/i],
  ['France', /^(ligue [12]|national)$/i],
  ['Turkey', /^(super lig|s\u00fcper lig|1\. lig)$/i],
  ['Greece', /^super league( 1| 2)?$/i],
  ['Austria', /^(bundesliga|2\. liga)$/i],
  ['Netherlands', /^(eredivisie|eerste divisie|keuken kampioen divisie)$/i],
  ['Scotland', /^(premiership|championship)$/i],
  ['Saudi Arabia', /^(saudi professional league|professional league|roshn saudi league)$/i],
  ['Australia', /^a-league( men)?$/i],
  ['Brazil', /^(serie a|serie b|brasileirao)/i],
  ['Argentina', /^(liga profesional|torneo betano|copa de la liga)/i],
  ['USA', /^mls$/i],
  ['Poland', /^(ekstraklasa|1\. liga|i liga)$/i],
  ['Norway', /^(eliteserien|obos-ligaen|1\. division)$/i],
  ['Finland', /^veikkausliiga$/i],
  ['Hungary', /^(nb i\.?|otp bank liga)$/i],
  ['Japan', /^j1 league$/i],
  ['Mexico', /^liga mx\b/i],
  ['South Korea', /^k league 1\b/i],
  ['Switzerland', /^super league$/i],
  ['Belgium', /^jupiler pro league$/i],
  ['Portugal', /^(liga portugal( betclic)?|primeira liga)$/i],
  ['Denmark', /^(3f )?superliga$/i],
  ['Sweden', /^(allsvenskan|superettan)$/i],
];
// K\u0131ta / d\u00fcnya etiketleri: kad\u0131n-altya\u015f-rezerv hari\u00e7 her \u015fey (CL, EL, ECL, AFC, CAF, Libertadores, milli ma\u00e7lar...)
const KITALAR = /^(europe|asia|africa|south america|north & central america|world|australia & oceania)$/i;
const DISLA = /(\bW\b|women|female|\bU-?\d{2}\b|youth|reserve|amateur|futsal|beach)/i;
const REZERV = /(\bII\b|\sB$|\s2$)/i; // sadece takım adlarında
const HAZIRLIK = /friendly/i;
const MILLI = /international|nations|world cup|euro|qualif|copa america|asian cup|africa cup|gold cup/i;

// ---------------------------------------------------------------- yard\u0131mc\u0131lar
const ist = ms => new Date(ms + TZ_OFF);
const istTarih = ms => ist(ms).toISOString().slice(0, 10);
const istSaat = ms => ist(ms).toISOString().slice(11, 16);
const ayAnahtar = d => 'arsiv:' + d.slice(0, 7);
function baslama(d, s) {
  const [y, mo, da] = d.split('-').map(Number), [h, mi] = (s || '00:00').split(':').map(Number);
  return Date.UTC(y, mo - 1, da, h, mi) - TZ_OFF;
}
async function kvJson(env, k) { const v = await env.PX.get(k); return v ? JSON.parse(v) : null; }

// Güne özel eklenen maçlar: kapsam dışı ligden olsa da o gün çekilir (t: İstanbul tarihi, q: arama metni)
const OZEL = [
  { t: '2026-12-15', q: 'Coppa Italia', h: /bologna/i, a: /palermo/i },
  { t: '2026-12-15', q: 'EFL Cup', h: /manchester city|man\.? city/i, a: /bradford/i },
  // lig: verilirse o günkü o kupanın tüm maçları alınır
  { t: '2026-12-16', q: 'Coppa Italia', lig: /coppa italia/i },
  { t: '2026-12-16', q: 'EFL Cup', lig: /efl cup|carabao|league cup/i },
  { t: '2026-12-16', q: 'Champions League Women', lig: /champions league women|women.*champions league/i, kadin: true },
  { t: '2026-12-16', q: "Women's Champions League", lig: /champions league women|women.*champions league|uwcl/i, kadin: true },
  { t: '2026-12-16', q: 'UEFA Women', lig: /champions league women|women.*champions league|uwcl/i, kadin: true },
  { t: '2026-12-16', q: 'Europe', lig: /champions league women|women.*champions league|uwcl/i, kadin: true },
  { t: '2026-12-16', q: 'Barcelona', lig: /champions league women|women.*champions league|uwcl/i, kadin: true },
  { t: '2026-12-16', q: 'Arsenal', lig: /champions league women|women.*champions league|uwcl/i, kadin: true },
];
const ozelMi = m => OZEL.some(o => o.t === m.date && (o.lig
  ? o.lig.test(m.league || '') && (o.kadin || !/women|u\d\d|primavera/i.test(m.league || ''))
  : o.h.test(m.homeTeam || '') && o.a.test(m.awayTeam || '')));

function kapsam(m, takimlar) {
  if (ozelMi(m)) return 1;
  const c = m.country || '', l = m.league || '', h = m.homeTeam || '', a = m.awayTeam || '';
  const ulkeLigi = LIGLER.some(([ulke, re]) => c === ulke && re.test(l));
  if (DISLA.test(l) || DISLA.test(h) || DISLA.test(a)) return 0;
  if (!ulkeLigi && (REZERV.test(h) || REZERV.test(a))) return 0; // 3. Liga'daki Dortmund II gibi lig maçları kalır
  if (HAZIRLIK.test(l) && !MILLI.test(l)) {               // kul\u00fcp haz\u0131rl\u0131k ma\u00e7\u0131
    return (takimlar.has(h) || takimlar.has(a)) ? 2 : 0; // tak\u0131mlardan biri kapsamdaki liglerden olmal\u0131
  }
  if (KITALAR.test(c)) return 1;
  for (const [ulke, re] of LIGLER) if (c === ulke && re.test(l)) return 1;
  return 0;
}

function oranlar(r) {
  const g = k => (r.markets || []).find(x => x.market === k) || {};
  const f = (faz, ks = ['ft_1', 'ft_x', 'ft_2']) => { const v = ks.map(k => g(k)[faz]); return v.every(x => typeof x === 'number' && x > 1) ? v : null; };
  const AU = ['over_25', 'under_25'], KG = ['bts_yes', 'bts_no'];
  return { ac: f('opening'), kp: f('closing'), acAU: f('opening', AU), kpAU: f('closing', AU), acKG: f('opening', KG), kpKG: f('closing', KG) };
}

// ---------------------------------------------------------------- MCP istemcisi
class Butce extends Error {}
class CsHata extends Error { constructor(kod, mesaj, ek) { super(kod + ': ' + mesaj); this.kod = kod; this.ek = ek || {}; } }

// Sıra: önce yeni anahtarlar (CS_KEY3, CS_KEY4), sonra eskiler. Reddedilen anahtar 15 dk beklemeye alınır.
function anahtarlar(env) { return [env.CS_KEY3, env.CS_KEY4, env.CS_KEY1, env.CS_KEY2].map(x => (x || '').trim()).filter(Boolean); }

async function rpc(env, key, body, sid, pv) {
  const h = { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: 'Bearer ' + key };
  if (sid) h['mcp-session-id'] = sid;
  if (pv) h['mcp-protocol-version'] = pv;
  const r = await fetch(env.CS_URL || CS_URL, { method: 'POST', headers: h, body: JSON.stringify(body) });
  const yeniSid = r.headers.get('mcp-session-id');
  const metin = await r.text();
  let msg = null;
  if ((r.headers.get('content-type') || '').includes('event-stream')) {
    for (const satir of metin.split(/\r?\n/)) {
      if (!satir.startsWith('data:')) continue;
      try { const j = JSON.parse(satir.slice(5).trim()); if (body.id === undefined || j.id === body.id) { msg = j; if (j.id === body.id) break; } } catch (_) {}
    }
  } else if (metin.trim()) { try { msg = JSON.parse(metin); } catch (_) {} }
  return { durum: r.status, sid: yeniSid, msg, metin: metin.slice(0, 300) };
}

async function oturumAc(ctx, i) {
  const key = ctx.keys[i];
  const r = await rpc(ctx.env, key, { jsonrpc: '2.0', id: 1, method: 'initialize', params: {
    protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'precision-x-worker', version: '1.0' } } });
  if (r.durum === 401 || r.durum === 403) throw new CsHata('YETKI', `anahtar ${i + 1} reddedildi (HTTP ${r.durum})`, { anahtar: i });
  if (!r.msg || r.msg.error) throw new CsHata('BAGLANTI', `initialize ba\u015far\u0131s\u0131z (HTTP ${r.durum}) ${r.metin}`);
  const pv = (r.msg.result && r.msg.result.protocolVersion) || '2025-06-18';
  await rpc(ctx.env, key, { jsonrpc: '2.0', method: 'notifications/initialized' }, r.sid, pv);
  ctx.durum.oturum[i] = { sid: r.sid || '', pv };
  ctx.altIstek += 2;
}

function anahtarSec(ctx) {
  const say = ctx.sayac;
  for (let k = 0; k < ctx.keys.length; k++) {
    const i = (ctx.durum.anahtar + k) % ctx.keys.length;
    if ((ctx.durum.bekle || {})[i] > ctx.now) continue; // CortenScore günlük sınır: söylediği süre dolana kadar bekle
    if ((say[i] || 0) < ANAHTAR_LIMIT) { ctx.durum.anahtar = i; return i; }
  }
  return -1;
}

async function arac(ctx, ad, args) {
  if (ctx.butce <= 0) throw new Butce();
  for (let deneme = 0; deneme < 4; deneme++) {
    const i = anahtarSec(ctx);
    if (i < 0) { ctx.butce = 0; ctx.not('G\u00fcnl\u00fck anahtar kotas\u0131 doldu'); throw new Butce(); }
    try {
      if (!ctx.durum.oturum[i]) await oturumAc(ctx, i);
    } catch (e) {
      if (e.kod === 'YETKI') { ctx.durum.bekle = ctx.durum.bekle || {}; ctx.durum.bekle[i] = ctx.now + 15 * 60e3; ctx.not(e.message + ', 15 dk sonra yeniden'); continue; }
      throw e;
    }
    const o = ctx.durum.oturum[i];
    const id = ++ctx.rpcId;
    const r = await rpc(ctx.env, ctx.keys[i], { jsonrpc: '2.0', id, method: 'tools/call', params: { name: ad, arguments: args } }, o.sid, o.pv);
    ctx.altIstek++;
    if ((r.durum === 400 || r.durum === 404) && o.sid) { delete ctx.durum.oturum[i]; continue; } // oturum d\u00fc\u015ft\u00fc
    if (r.durum === 401 || r.durum === 403) { delete ctx.durum.oturum[i]; ctx.durum.bekle = ctx.durum.bekle || {}; ctx.durum.bekle[i] = ctx.now + 15 * 60e3; ctx.not(`anahtar ${i + 1} HTTP ${r.durum} (yetki), 15 dk sonra yeniden`); continue; }
    ctx.sayac[i] = (ctx.sayac[i] || 0) + 1; ctx.butce--; ctx.kullanilan++;
    if (!r.msg) throw new CsHata('BAGLANTI', `yan\u0131t okunamad\u0131 (HTTP ${r.durum}) ${r.metin}`);
    if (r.msg.error) throw new CsHata('RPC', r.msg.error.message || JSON.stringify(r.msg.error));
    const res = r.msg.result || {};
    const metin = (res.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    let veri; try { veri = JSON.parse(metin); } catch (_) { veri = null; }
    if (res.isError || (veri && veri.error)) {
      const kod = (veri && veri.error) || 'HATA', mesaj = (veri && veri.message) || metin.slice(0, 200);
      if (kod === 'RATE_LIMITED') {
        const sn = (veri && veri.retryAfterSeconds) || 60;
        if (sn > 600) { ctx.durum.bekle = ctx.durum.bekle || {}; ctx.durum.bekle[i] = ctx.now + sn * 1000; ctx.not(`anahtar ${i + 1} g\u00fcnl\u00fck s\u0131n\u0131rda, ${Math.round(sn / 60)} dk sonra yeniden`); continue; }
        if (sn <= 65 && (ctx.bekleme || 0) < +(ctx.env.BEKLEME_MAX || 240)) { ctx.bekleme = (ctx.bekleme || 0) + sn + 1; await new Promise(r => setTimeout(r, (sn + 1) * 1000)); deneme--; continue; }
        ctx.butce = 0; ctx.not(`dakikal\u0131k s\u0131n\u0131r, ${sn} sn`); throw new Butce();
      }
      if (kod === 'TOO_MANY_CONCURRENT') { ctx.butce = 0; throw new Butce(); }
      throw new CsHata(kod, mesaj);
    }
    if (!veri) throw new CsHata('BAGLANTI', 'JSON olmayan yan\u0131t: ' + metin.slice(0, 200));
    return veri;
  }
  throw new CsHata('ANAHTAR', 'kullan\u0131labilir anahtar yok');
}

// ---------------------------------------------------------------- i\u015f ak\u0131\u015f\u0131
async function oranCek(ctx, m) {
  try { return oranlar(await arac(ctx, 'get_match_odds', { match: m.id })); }
  catch (e) {
    if (e instanceof Butce) throw e;
    if (e.kod === 'NOT_FOUND') { m.yok = (m.yok || 0) + 1; if (m.yok >= 2) m.iptal = 'token ge\u00e7ersiz'; return null; }
    if (e.kod === 'INVALID_INPUT') { m.iptal = 'ge\u00e7ersiz token'; return null; }
    throw e;
  }
}

// Ülke listesi 100 maçta kesilebiliyor (İtalya, İspanya, İngiltere... alt ligler yüzünden).
// Kesilmeye karşı büyük ülkelerin ana ligleri ayrıca lig adıyla aranır (her tarama turunda bir kez).
const EK_ARAMALAR = ['Serie A', 'Serie B', 'Coppa Italia', 'LaLiga', 'LaLiga2', 'Copa del Rey',
  'Premier League', 'Championship', 'League One', 'League Two', 'FA Cup', 'EFL Cup',
  'Bundesliga', '3. Liga', 'DFB Pokal', 'Ligue 1', 'Ligue 2', 'National', 'Coupe de France'];

function listeIsle(ctx, g, r, q) {
  const tarih = g.tarih;
  for (const x of r.matches || []) {
    if (x.date !== tarih) continue;
    const lk = `${x.country} | ${x.league}`;
    const k = kapsam(x, ctx.takimlar);
    ctx.durum.ligler[lk] = k ? 1 : 0;
    if (!k) continue;
    if (k === 1 && !KITALAR.test(x.country)) { ctx.takimlar.add(x.homeTeam); ctx.takimlar.add(x.awayTeam); ctx.takimDegisti = true; }
    const anahtar = x.homeTeam + '|' + x.awayTeam;
    if (g.m[anahtar]) { const m0 = g.m[anahtar]; m0.id = x.match; if (x.status === 'finished' && ctx.now < m0.ko + 90 * 60e3 && !m0.supheli) { m0.supheli = 'erken bitti'; ctx.kirli.add(g.tarih); } continue; }
    g.m[anahtar] = { id: x.match, d: x.date, s: x.time, ko: baslama(x.date, x.time), c: x.country, l: x.league,
      h: x.homeTeam, a: x.awayTeam, q, hz: k === 2 ? 1 : 0, ac: null, gu: null, guZ: 0, kp: null, kilit: 0, iy: null, ms: null, st: x.status };
    if (x.status === 'finished' && ctx.now < baslama(x.date, x.time) + 90 * 60e3) g.m[anahtar].supheli = 'erken bitti';
  }
}

async function tara(ctx, g, alan) {
  const tarih = g.tarih;
  while ((g[alan] || 0) < ARAMALAR.length) {
    const q = ARAMALAR[g[alan] || 0];
    const r = await arac(ctx, 'list_matches', { date: tarih, days: 1, status: 'all', limit: 100, search: q });
    if (r.capped) ctx.not(`${tarih} "${q}" listesi 100'de kesildi`);
    listeIsle(ctx, g, r, q);
    g[alan] = (g[alan] || 0) + 1; ctx.kirli.add(g.tarih);
  }
  const ek = alan + 'E';
  while ((g[ek] || 0) < EK_ARAMALAR.length) {
    const q = EK_ARAMALAR[g[ek] || 0];
    const r = await arac(ctx, 'list_matches', { date: tarih, days: 1, status: 'all', limit: 100, search: q });
    listeIsle(ctx, g, r, q);
    g[ek] = (g[ek] || 0) + 1; ctx.kirli.add(g.tarih);
  }
}

function iyms(iy, ms) {
  const s = x => { const [a, b] = String(x).split('-').map(Number); return a > b ? '1' : a < b ? '2' : 'X'; };
  return iy && ms ? s(iy) + '/' + s(ms) : '';
}

function ekPazar(m, o, kapanisDa) {
  if (!o) return;
  m.acAU = m.acAU || o.acAU; m.acKG = m.acKG || o.acKG;
  if (kapanisDa) { m.kpAU = o.kpAU; m.kpKG = o.kpKG; } else { m.guAU = o.kpAU; m.guKG = o.kpKG; }
}

function arsivSatiri(m) {
  return [m.d, m.s, m.c, m.l, m.h, m.a, m.iy, m.ms, ...m.ac, ...m.kp, iyms(m.iy, m.ms),
    ...(m.acAU || ['', '']), ...(m.kpAU || ['', '']), ...(m.acKG || ['', '']), ...(m.kpKG || ['', ''])];
}

async function calis(env, simdi) {
  const now = simdi || Date.now();
  const durum = (await kvJson(env, 'durum')) || {};
  durum.oturum = durum.oturum || {}; durum.ligler = durum.ligler || {}; durum.log = durum.log || []; durum.anahtar = durum.anahtar || 0;
  const bugun = istTarih(now), dun = istTarih(now - 864e5);
  // CortenScore kotası UTC gününe göre sıfırlanır: sayaç UTC tarihine bağlı (v2)
  const gunUTC = new Date(now).toISOString().slice(0, 10);
  if (!durum.sayac || durum.sayac.v !== 3) { durum.bekle = {}; durum.oturum = {}; } // anahtar sırası değişti (v3): eski oturum/bekleme sıfırla
  if (!durum.sayac || durum.sayac.tarih !== gunUTC || durum.sayac.v !== 3) durum.sayac = { tarih: gunUTC, v: 3, k: {} };
  const ctx = {
    env, durum, now, keys: anahtarlar(env), sayac: durum.sayac.k, butce: +(env.BUTCE || BUTCE), kullanilan: 0, altIstek: 0, rpcId: 1,
    kirli: new Set(), takimlar: new Set((await kvJson(env, 'takimlar')) || []), takimDegisti: false,
    not: t => { durum.log.unshift(istTarih(now) + ' ' + istSaat(now) + ' ' + t); durum.log.length = Math.min(durum.log.length, 40); ctx.logDegisti = true; },
  };
  if (!ctx.keys.length) return { hata: 'CS_KEY1 secret tan\u0131ml\u0131 de\u011fil' };

  const gunler = {};
  for (const t of [dun, bugun]) gunler[t] = await kvJson(env, 'gun:' + t);
  if (!gunler[bugun]) { gunler[bugun] = { tarih: bugun, m: {}, tarama: 0, tarama2: 0, sonucZ: {} }; ctx.kirli.add(bugun); }
  const hepsi = () => Object.values(gunler).filter(Boolean).flatMap(g => Object.values(g.m).map(m => [g, m]));
  const arsivEk = {}, arsivSil = {};

  try {
    // 1) Kapan\u0131\u015f\u0131 kilitle (ba\u015flama + KILIT_DK)
    for (const [g, m] of hepsi().filter(([, m]) => !m.kilit && !m.iptal && now >= m.ko + KILIT_DK * 60e3).sort((a, b) => a[1].ko - b[1].ko)) {
      const o = await oranCek(ctx, m); ctx.kirli.add(g.tarih);
      if (m.iptal) continue;
      if (o) { m.ac = m.ac || o.ac; m.kp = o.kp; ekPazar(m, o, true); }
      m.kilit = 1; m.kZ = now;
    }
    // 2) G\u00fcncel (kapan\u0131\u015f aday\u0131) oran: ma\u00e7a GUNCEL_DK kala bir kez + kilitlenene kadar YENILE_DK aral\u0131\u011f\u0131nda
    const sonGun = m => !m.guTam && m.ko - now <= GUNCEL_DK * 60e3;
    const yenile = m => m.ac && m.ko - now <= YENILE_PENCERE_SAAT * 3600e3 && now - (m.guZ || 0) >= (YENILE_DK - 1) * 60e3;
    const gunToplam = () => Object.values(ctx.sayac).reduce((t, v) => t + (v || 0), 0);
    for (const [g, m] of hepsi().filter(([, m]) => !m.kilit && !m.iptal && m.ko > now && (sonGun(m) || yenile(m))).sort((a, b) => a[1].ko - b[1].ko)) {
      const son = sonGun(m);
      if (!son && gunToplam() >= YENILE_TAVAN) continue;
      const o = await oranCek(ctx, m); ctx.kirli.add(g.tarih);
      if (o) { m.ac = m.ac || o.ac; m.gu = o.kp; m.guZ = now; ekPazar(m, o, false); }
      else if (!son) m.guZ = now;
      if (son) m.guTam = 1;
    }
    // 3) Tarama: 00:01'den itibaren g\u00fcn\u00fcn ma\u00e7lar\u0131, \u00f6\u011flen bir kez daha (sonradan eklenenler)
    const gb = gunler[bugun];
    await tara(ctx, gb, 'tarama');
    if (ist(now).getUTCHours() >= IKINCI_TARAMA_SAAT) await tara(ctx, gb, 'tarama2');
    // 3b) Güne özel maçlar: günün taraması bitmiş olsa da bir kez ayrıca aranır
    gb.ozelQ = gb.ozelQ || [];
    for (const q of [...new Set(OZEL.filter(o => o.t === bugun).map(o => o.q))]) {
      if (gb.ozelQ.includes(q)) continue;
      const r = await arac(ctx, 'list_matches', { date: bugun, days: 1, status: 'all', limit: 100, search: q });
      listeIsle(ctx, gb, r, q);
      ctx.not(`Ozel arama "${q}": ${(r.matches || []).length} mac, uyan ${(r.matches || []).filter(ozelMi).length}`);
      gb.ozelQ.push(q); ctx.kirli.add(bugun);
    }
    // 4) A\u00e7\u0131l\u0131\u015f oran\u0131 (her ma\u00e7 i\u00e7in bir kez)
    for (const [g, m] of hepsi().filter(([, m]) => !m.ac && !m.acDene && !m.kilit && !m.iptal).sort((a, b) => a[1].ko - b[1].ko)) {
      const o = await oranCek(ctx, m); ctx.kirli.add(g.tarih);
      if (o) { m.ac = o.ac; m.gu = o.kp; m.guZ = now; ekPazar(m, o, false); }
      m.acDene = 1;
    }
    // 5) Skorlar (\u00fclke baz\u0131nda toplu)
    for (const g of Object.values(gunler).filter(Boolean)) {
      const bekleyen = Object.values(g.m).filter(m => m.kilit && !m.bitti && !m.iptal && !m.supheli && now >= m.ko + SONUC_DK * 60e3);
      for (const m of bekleyen) if (now > m.ko + VAZGEC_SAAT * 3600e3) { m.iptal = 'skor gelmedi'; ctx.kirli.add(g.tarih); }
      const gruplar = [...new Set(bekleyen.filter(m => !m.iptal).map(m => m.q))];
      g.sonucZ = g.sonucZ || {};
      for (const q of gruplar) {
        if (now - (g.sonucZ[q] || 0) < SONUC_ARALIK_DK * 60e3) continue;
        const r = await arac(ctx, 'list_matches', { date: g.tarih, days: 1, status: 'finished', limit: 100, search: q });
        g.sonucZ[q] = now; ctx.kirli.add(g.tarih);
        for (const x of r.matches || []) {
          const m = g.m[x.homeTeam + '|' + x.awayTeam];
          if (!m || m.bitti || !x.ftScore) continue;
          if (now < m.ko + 90 * 60e3) { m.supheli = 'erken bitti'; continue; }
          m.ms = x.ftScore; m.iy = x.htScore || m.iy; m.st = 'finished';
          if (m.iy || now > m.ko + IY_BEKLE_SAAT * 3600e3) m.bitti = 1;
        }
      }
    }
    // 6) Ertesi sabah skor teyidi (CortenScore sonradan duzeltmis olabilir)
    const gd = gunler[dun];
    if (gd && !gd.teyit && ist(now).getUTCHours() >= 9) {
      const qs = [...new Set(Object.values(gd.m).filter(m => m.bitti && !m.supheli).map(m => m.q))];
      gd.teyitQ = gd.teyitQ || [];
      for (const q of qs) {
        if (gd.teyitQ.includes(q)) continue;
        const r = await arac(ctx, 'list_matches', { date: gd.tarih, days: 1, status: 'finished', limit: 100, search: q });
        for (const x of r.matches || []) {
          const m = gd.m[x.homeTeam + '|' + x.awayTeam];
          if (!m || !m.bitti || !x.ftScore) continue;
          const iy = x.htScore || m.iy;
          if (x.ftScore !== m.ms || iy !== m.iy) { ctx.not(`skor duzeltildi ${m.h}-${m.a}: ${m.iy}/${m.ms} -> ${iy}/${x.ftScore}`); m.ms = x.ftScore; m.iy = iy; m.arsiv = 0; }
        }
        gd.teyitQ.push(q); ctx.kirli.add(gd.tarih);
      }
      gd.teyit = 1; ctx.kirli.add(gd.tarih);
    }
  } catch (e) {
    if (!(e instanceof Butce)) ctx.not('HATA ' + (e.message || e));
  }

  // Ar\u015five aktar: a\u00e7\u0131l\u0131\u015f + kapan\u0131\u015f + \u0130Y + MS tam olanlar
  for (const g of Object.values(gunler).filter(Boolean)) for (const m of Object.values(g.m)) {
    if (m.supheli && m.arsiv === 1) { (arsivSil[ayAnahtar(m.d)] = arsivSil[ayAnahtar(m.d)] || []).push(m.d + m.h + m.a); m.arsiv = -2; ctx.kirli.add(g.tarih); }
    if (m.bitti && !m.arsiv) {
      m.arsiv = (m.ac && m.kp && m.iy && m.ms && !m.supheli) ? 1 : -1;
      if (m.arsiv === 1) (arsivEk[ayAnahtar(m.d)] = arsivEk[ayAnahtar(m.d)] || []).push(arsivSatiri(m));
      ctx.kirli.add(g.tarih);
    }
  }

  // Kaydet (sadece de\u011fi\u015fen anahtarlar \u2014 KV \u00fccretsiz yazma s\u0131n\u0131r\u0131 g\u00fcnde 1000)
  for (const k of new Set([...Object.keys(arsivEk), ...Object.keys(arsivSil)])) {
    const sil = new Set(arsivSil[k] || []), yeni = arsivEk[k] || [], yeniK = new Set(yeni.map(r => r[0] + r[4] + r[5]));
    const eski = ((await kvJson(env, k)) || []).filter(r => !sil.has(r[0] + r[4] + r[5]) && !yeniK.has(r[0] + r[4] + r[5]));
    for (const r of yeni) eski.push(r);
    await env.PX.put(k, JSON.stringify(eski));
    const ix = (await kvJson(env, 'arsiv:aylar')) || [];
    if (!ix.includes(k)) { ix.push(k); ix.sort(); await env.PX.put('arsiv:aylar', JSON.stringify(ix)); }
  }
  for (const t of ctx.kirli) if (gunler[t]) await env.PX.put('gun:' + t, JSON.stringify(gunler[t]), { expirationTtl: 40 * 86400 });
  if (ctx.takimDegisti) await env.PX.put('takimlar', JSON.stringify([...ctx.takimlar]));
  if (ctx.kullanilan || ctx.logDegisti || ctx.kirli.size) {
    durum.son = { zaman: istTarih(now) + ' ' + istSaat(now), cagri: ctx.kullanilan };
    await env.PX.put('durum', JSON.stringify(durum));
  }
  return { cagri: ctx.kullanilan, kalanButce: ctx.butce, gunler: Object.keys(gunler), arsiv: Object.values(arsivEk).reduce((s, x) => s + x.length, 0) };
}

// ---------------------------------------------------------------- HTTP u\u00e7lar\u0131
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, OPTIONS' };
const json = (v, ek = {}) => new Response(typeof v === 'string' ? v : JSON.stringify(v), { headers: { 'content-type': 'application/json; charset=utf-8', ...CORS, ...ek } });

const buroAlan = (m, b, kz) => b ? { acilis: b.ac || null, kapanis: m.kilit ? (b.kp || null) : (b.gu || null),
  kapanisSaat: m.kilit ? istSaat(b.kZ || m.ko) : b.guZ ? istSaat(b.guZ) : null, kontrolSaat: !m.kilit && kz ? istSaat(kz) : null,
  acilisAltUst: b.acAU || null, kapanisAltUst: m.kilit ? (b.kpAU || null) : (b.guAU || null),
  acilisKG: b.acKG || null, kapanisKG: m.kilit ? (b.kpKG || null) : (b.guKG || null) } : null;
function gunListesi(g, now) {
  return Object.values(g.m).filter(m => !m.iptal && (g.tarih < '2026-12-17' || m.ac || (m.bw && m.bw.ac) || (m.bf && m.bf.ac) || (m.pn && m.pn.ac) || (m.cr && m.cr.ac))).sort((a, b) => a.ko - b.ko || a.l.localeCompare(b.l)).map(m => ({
    saat: m.s, ulke: m.c, lig: m.l, ev: m.h, dep: m.a, hazirlik: m.hz || 0, fs: m.fsAd || null, ligFs: m.fsL || null, ligTt: m.ttL || null, // lig adı kaynak dilinde (site lig filtresi)
    durum: m.bitti ? 'bitti' : now >= m.ko ? 'basladi' : 'bekliyor',
    acilis: m.ac, kapanis: m.kilit ? m.kp : m.gu, kapanisKilitli: m.kilit ? 1 : 0,
    kapanisSaat: m.kilit ? istSaat(m.kZ || m.ko) : m.guZ ? istSaat(m.guZ) : null, kontrolSaat: !m.kilit && m.fsGuZ ? istSaat(m.fsGuZ) : null,
    acilisAltUst: m.acAU || null, kapanisAltUst: m.kilit ? (m.kpAU || null) : (m.guAU || null),
    acilisKG: m.acKG || null, kapanisKG: m.kilit ? (m.kpKG || null) : (m.guKG || null),
    acilisKaynak: m.acKaynak || null, iddaa: m.iddaa || null, // iddaa (Nesine) kodu: Radar/Seçki yalnız Nesine bültenindeki maçları alır
    bwin: buroAlan(m, m.bw, m.fsGuZ), betfair: buroAlan(m, m.bf, m.fsGuZ), pinnacle: buroAlan(m, m.pn, m.ttGuZ), crown: buroAlan(m, m.cr, m.ttGuZ), williamhill: buroAlan(m, m.wh, m.fsGuZ),
    iy: m.iy, ms: m.ms, iyms: iyms(m.iy, m.ms) || null, supheli: m.supheli || null,
  }));
}

async function arsivMetni(env) {
  const aylar = (await kvJson(env, 'arsiv:aylar')) || [];
  const parcalar = [];
  for (const k of aylar) { const v = await env.PX.get(k); if (v && v.length > 2) parcalar.push(v.slice(1, -1)); }
  return '[' + parcalar.join(',') + ']';
}

function csv(satirlar, tur) {
  const bas = tur === 'tam'
    ? 'tarih,saat,ulke,lig,ev_sahibi,deplasman,iy_skor,ms_skor,iy_ev_gol,iy_dep_gol,ms_ev_gol,ms_dep_gol,acilis_1,acilis_x,acilis_2,kapanis_1,kapanis_x,kapanis_2,iyms,acilis_25ust,acilis_25alt,kapanis_25ust,kapanis_25alt,acilis_kgvar,acilis_kgyok,kapanis_kgvar,kapanis_kgyok'
    : 'tarih,ev_sahibi,deplasman,iy_ev_gol,iy_dep_gol,ms_ev_gol,ms_dep_gol,ms1,msx,ms2,iyms,ust25,alt25,kgvar,kgyok';
  const q = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const out = [bas];
  for (const r of satirlar) {
    const [d, s, c, l, h, a, iy, ms, a1, ax, a2, k1, kx, k2, , aU = '', aA = '', kU = '', kA = '', aV = '', aY = '', kV = '', kY = ''] = r;
    const [ih, ia] = iy.split('-'), [mh, ma] = ms.split('-'), hf = iyms(iy, ms);
    if (tur === 'tam') out.push([d, s, c, l, h, a, iy, ms, ih, ia, mh, ma, a1, ax, a2, k1, kx, k2, hf, aU, aA, kU, kA, aV, aY, kV, kY].map(q).join(','));
    else { const kap = tur === 'kapanis', o = kap ? [k1, kx, k2, hf, kU, kA, kV, kY] : [a1, ax, a2, hf, aU, aA, aV, aY]; out.push([d, h, a, ih, ia, mh, ma, ...o].map(q).join(',')); }
  }
  return '\ufeff' + out.join('\n') + '\n';
}

const worker = {
  async scheduled(event, env, ctx) { ctx.waitUntil(calis(env)); },

  async fetch(req, env, ctx) {
    const url = new URL(req.url), p = url.pathname.replace(/\/+$/, '') || '/', now = Date.now();
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...CORS, 'access-control-allow-headers': '*' } });
    try {
      if (p === '/bugun' || p === '/gun') {
        const t = url.searchParams.get('tarih') || istTarih(now);
        const g = await kvJson(env, 'gun:' + t);
        return json({ tarih: t, simdi: istSaat(now), maclar: g ? gunListesi(g, now) : [] }, { 'cache-control': 'public, max-age=60' });
      }
      if (p === '/arsiv' || p === '/arsiv.csv') {
        const cache = caches.default, ck = new Request(url.toString());
        const hit = await cache.match(ck); if (hit) return hit;
        const metin = await arsivMetni(env);
        let res;
        if (p === '/arsiv') res = json(metin, { 'cache-control': 'public, max-age=600' });
        else {
          const tur = ['acilis', 'kapanis', 'tam'].includes(url.searchParams.get('tur')) ? url.searchParams.get('tur') : 'tam';
          res = new Response(csv(JSON.parse(metin), tur), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="cortenscore_${tur}.csv"`, 'cache-control': 'public, max-age=600', ...CORS } });
        }
        ctx.waitUntil(cache.put(ck, res.clone()));
        return res;
      }
      if (p === '/calistir') {
        if (!env.ADMIN || url.searchParams.get('sifre') !== env.ADMIN) return json({ hata: 'yetkisiz' }, {});
        return json(await calis(env));
      }
      if (p === '/' || p === '/durum') {
        const d = (await kvJson(env, 'durum')) || {};
        const g = (await kvJson(env, 'gun:' + istTarih(now))) || { m: {} };
        const ms = Object.values(g.m);
        const aylar = (await kvJson(env, 'arsiv:aylar')) || [];
        return json({
          simdi: istTarih(now) + ' ' + istSaat(now), son_calisma: d.son || null,
          anahtar_sayisi: anahtarlar(env).length, bugunku_cagri: d.sayac && d.sayac.tarih === new Date(now).toISOString().slice(0, 10) ? d.sayac.k : {}, bekleme: d.bekle || {},
          bugun: { mac: ms.length, acilisli: ms.filter(m => m.ac).length, kapanis_kilitli: ms.filter(m => m.kilit).length, biten: ms.filter(m => m.bitti).length, iptal: ms.filter(m => m.iptal).length },
          arsiv_aylari: aylar, kayit: d.log || [],
          ligler_alinan: Object.keys(d.ligler || {}).filter(k => d.ligler[k]).sort(),
          ligler_alinmayan: Object.keys(d.ligler || {}).filter(k => !d.ligler[k]).sort(),
        });
      }
      return json({ hata: 'bilinmeyen yol', yollar: ['/durum', '/bugun', '/arsiv', '/arsiv.csv?tur=acilis|kapanis|tam'] });
    } catch (e) { return json({ hata: String(e.message || e) }); }
  },
};

worker._test = { calis, kapsam, oranlar, baslama, istTarih };
export default worker;
