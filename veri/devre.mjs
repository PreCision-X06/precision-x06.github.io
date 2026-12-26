// 🔄 Devre arası alarmı (TEST): geride olan takım için dönüş / beraberlik ihtimali. Seviyeler (geridekinin maç öncesi kazanma ihtimali):
//   güçlü  : >= .65, favori: >= .535 → 1 ya da 2 gol geride; xG ARANMAZ, bütün uygun lig ve kupalarda (kullanıcı kararı 24.12.2026)
//   dengeli: .30-.535, yalnız 1 gol geride ve kapsamdaki liglerde; xG >= .60 ve rakibinden en az .30 fazla
// Yüzdeler lig maçlarının geçmişinden. 1-2 farklı incelenen devreler (gönderilsin gönderilmesin) canli/devre_<gün>.jsonl'a yazılır, sonradan ölçülür.
import fs from 'node:fs';
import path from 'node:path';
import { kutla } from './yilbasi.mjs';

export const DEVRE = { guclu: 0.65, favori: 0.535, denk: 0.30, denkXg: 0.6, denkFark: 0.3 };
const istTarih = ms => new Date(ms + 3 * 3600e3).toISOString().slice(0, 10);
const oranOlas = o => { if (!Array.isArray(o) || o.length !== 3 || !o.every(x => +x > 1)) return null; const i = o.map(x => 1 / x), t = i[0] + i[1] + i[2]; return i.map(x => x / t); };
// geridekinin maç öncesi kazanma ihtimaline göre [beraberlik, dönüş] yüzdesi
export const yuzde = (p, n = 1) => n === 2 ? (p >= 0.75 ? [25, 26] : p >= 0.65 ? [19, 15] : [16, 8])
  : p >= 0.75 ? [30, 43] : p >= 0.65 ? [29, 32] : p >= 0.535 ? [29, 23] : p >= 0.45 ? [28, 17] : p >= 0.35 ? [27, 12] : [23, 9];

// İdeal gol tarafı: devreden sonra KG Var ve üst çizgisi ihtimali (ikinci yarı golleri: Poisson, 59.668 maç; 2025-10 sonrası ayrı sınandı: ideal >= .60 tahmin %74, gerçek %75)
// o: maç öncesi 1X2, au: [2.5 üst, alt], sk: devre skoru, g: geride olan → {kg|null, cizgi, ust, ideal:'KG Var'|'2.5 Üst'...|null, y} | null
const IG = [[-0.2297, 0.3189, -0.0345, 0.9334, -0.4226, 0.0357, -0.0429, -0.0023, -0.0261], [-0.3512, 0.4083, -0.0161, -0.8026, -0.1996, 0.0234, -0.0082, 0.0128, -0.0235]];
export function devreIdeal(o, au, sk, g) {
  const p = oranOlas(o); if (!p || !Array.isArray(au) || au.length !== 2 || !au.every(x => +x > 1)) return null;
  const q = (1 / au[0]) / (1 / au[0] + 1 / au[1]), lo = Math.log(q / (1 - q)), f = g === 0 ? p[0] - p[2] : p[2] - p[0], iki = Math.abs(sk[0] - sk[1]) === 2 ? 1 : 0, t = sk[0] + sk[1];
  const [lg, ll] = IG.map(k => Math.exp([1, lo, lo * lo, f, f * f, iki, iki * f, Math.min(t, 5), g === 0 ? 1 : 0].reduce((a, x, i) => a + x * k[i], 0)));
  const L = Math.max(2, t), l = lg + ll; let c = 0, e = Math.exp(-l); for (let k = 0; k <= L - t; k++) { c += e; e *= l / (k + 1); }
  const kg = sk[g] > 0 ? null : 1 - Math.exp(-lg), ust = 1 - c, kgIyi = kg != null && kg >= ust, y = kgIyi ? kg : ust; // öndeki zaten gol attı
  return { kg, cizgi: L + 0.5, ust, ideal: y >= 0.6 ? (kgIyi ? 'KG Var' : `${L}.5 Üst`) : null, y };
}
export const idealTuttu = (ad, ms) => ad === 'KG Var' ? ms[0] > 0 && ms[1] > 0 : ms[0] + ms[1] > parseFloat(ad);

// Karar (saf fonksiyon). o: maç öncesi 1X2, sk: devre skoru [ev, dep], st: devre istatistiği
export function devreKarar(o, sk, st) {
  const p = oranOlas(o), fark = sk[0] - sk[1], n = Math.abs(fark); if (!p || n < 1 || n > 2) return null;
  const g = fark < 0 ? 0 : 1, pg = g === 0 ? p[0] : p[2], x = st && st.xg, kk = (st && st.kk) || [0, 0]; // g: geride olan (0 ev, 1 dep)
  const r = { g, n, p: Math.round(pg * 1000) / 1000, xg: Array.isArray(x) ? [+x[0] || 0, +x[1] || 0] : null, neden: '' };
  r.tur = pg >= DEVRE.guclu ? 'güçlü' : pg >= DEVRE.favori ? 'favori' : pg >= DEVRE.denk && n === 1 ? 'dengeli' : 'zayıf';
  if (r.tur === 'zayıf') r.neden = n === 2 ? '2 gol geride, favori değil' : 'geride olan zayıf takım';
  else if (r.tur === 'dengeli' && !r.xg) r.neden = 'xG yok';
  else if ((+kk[g] || 0) > (+kk[1 - g] || 0)) r.neden = 'kırmızı kart';
  else if (r.tur === 'dengeli' && (r.xg[g] < DEVRE.denkXg || r.xg[g] - r.xg[1 - g] < DEVRE.denkFark - 1e-9)) r.neden = 'xG desteklemiyor';
  r.gonder = !r.neden; return r;
}

// güçlü ve favori seviyelerinin geniş taraması: kadın / genç / rezerv / amatör / hazırlık / özel bahis dışındaki bütün ligler ve kupalar
const GENIS_DISI = /Kad[ıi]n|Kraliçe|\bU ?\d\d|Gen[çc]|Rezerv|Primavera|Bahar|Revelacao|Next Gen|Haftal[ıi]k|Profesyonel Geli|Premier Lig 2|Premier Lig Kupas|Feeder|Amat[öo]r|Haz[ıi]rl[ıi]k/i;
export const genisLig = l => !!l && !GENIS_DISI.test(l);

export function devreBaslat(yaz, now, bultenler, kok) {
  const bas = Date.now(); // bir turda görsellere ayrılan süre sınırlı (aşılırsa alarm yazı olarak gider)
  const dF = path.join(yaz, 'kv', 'devre_durum.json');
  let d = { s: {} }; try { d = { ...d, ...JSON.parse(fs.readFileSync(dF, 'utf8')) }; } catch {}
  const kaydet = () => { fs.writeFileSync(dF + '.yeni', JSON.stringify(d)); fs.renameSync(dF + '.yeni', dF); };
  const log = x => fs.appendFileSync(path.join(yaz, 'canli', 'devre_' + istTarih(now) + '.jsonl'), JSON.stringify(x) + '\n');
  const tg = process.env.TG_TOKEN && process.env.TG_CHAT ? { t: process.env.TG_TOKEN, c: process.env.TG_CHAT, k: String(process.env.TG_KONU || '').replace(/\D/g, '') } : null;
  async function gonder(text, yanit) {
    if (!tg) return null;
    try {
      const body = { chat_id: tg.c, text: kutla(text), disable_web_page_preview: true }; if (tg.k) body.message_thread_id = +tg.k;
      if (yanit) body.reply_parameters = { message_id: yanit, allow_sending_without_reply: true };
      const j = await (await fetch(`https://api.telegram.org/bot${tg.t}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();
      return j.ok ? j.result.message_id : (console.error('telegram:', j.description), null);
    } catch (e) { console.error('telegram hatası', e.message); return null; }
  }
  // alarm + Canlı sekmesi tablosu tek mesaj; görsel hazırlanamazsa yazı olarak gider
  async function gonderTablolu(text, is, bilgi) {
    if (tg && kok && Date.now() - bas < 45e3) try {
      const { devreGorsel } = await import('./devre_tablo.mjs'), g = await devreGorsel(kok, is, bilgi);
      if (g) {
        const fd = new FormData(); fd.append('chat_id', tg.c); if (tg.k) fd.append('message_thread_id', tg.k); fd.append('caption', kutla(text)); fd.append('photo', new Blob([g], { type: 'image/png' }), 'tablo.png');
        const j = await (await fetch(`https://api.telegram.org/bot${tg.t}/sendPhoto`, { method: 'POST', body: fd, signal: AbortSignal.timeout(20e3) })).json();
        if (j.ok) return j.result.message_id; console.error('telegram:', j.description);
      }
    } catch (e) { console.error('devre tablosu atlandı', e.message); if (e.name === 'TimeoutError') return null; } // zaman aşımında mesaj gitmiş olabilir, ikinci kez atılmaz
    return gonder(text);
  }
  // yalnız Bet365 (kullanıcı kararı 25.12.2026): Bet365 oranı yoksa alarm yok, İddaa oranına düşülmez
  const b365 = m => bultenler().find(x => String(x.iddaa) === String(m.kod) && (x.kapanis || x.acilis)), oran = m => { const b = b365(m); return b ? b.kapanis || b.acilis : null; };
  return {
    // takımlardan biri maç öncesi favori eşiğini geçiyor mu; skor verilirse geride olan o mu
    guclu(m, sk) { const p = oranOlas(oran(m)); if (!p) return false; return sk ? (sk[0] < sk[1] ? p[0] : p[2]) >= DEVRE.favori : Math.max(p[0], p[2]) >= DEVRE.favori; },
    bekleyen: kod => Object.values(d.s).some(x => x.genis && !x.bitti && String(x.kod) === String(kod)),
    // devre arasında ve 1-2 farklı mı (istatistik çekmeye değer mi)
    bak: (m, id, f) => +f.AC === 38 && !d.s[id] && [1, 2].includes(Math.abs((+f.AG || 0) - (+f.AH || 0))) && !!oranOlas(oran(m)),
    async devre(m, id, f, st, genis) {
      const sk = [+f.AG || 0, +f.AH || 0], k = devreKarar(oran(m), sk, st); if (!k) return;
      const kayit = d.s[id] = { t: now, sk, g: k.g, p: k.p, tur: k.tur, kod: m.kod, ...(genis ? { genis: 1 } : {}) };
      if (k.gonder) {
        const [b, t] = yuzde(k.p, k.n), on = k.g === 0 ? '2' : '1', don = k.g === 0 ? '2/1' : '1/2';
        const gc = k.tur === 'güçlü', geri = k.g === 0 ? m.ev : m.dep, ist = [k.xg && `xG ${k.xg[0].toFixed(2)} - ${k.xg[1].toFixed(2)}`, st && st.sut && `Şut ${st.sut.join('-')}${st.isb ? ` (isabetli ${st.isb.join('-')})` : ''}`].filter(Boolean).join(' | ');
        const bm = b365(m), o = oran(m), id2 = devreIdeal(o, bm.kapanisAltUst || bm.acilisAltUst, sk, k.g), yz = x => '%' + Math.round(x * 100);
        if (id2 && id2.ideal) kayit.ideal = id2.ideal;
        const cift = id2 ? [id2.kg != null && ['KG Var', id2.kg], [`${id2.cizgi} Üst`, id2.ust]].filter(Boolean).sort((a, b) => b[1] - a[1]).map(([a, x]) => `${a} ${yz(x)}`).join(' · ') : '';
        const idY = cift ? `${id2.ideal ? '⭐ İdeal:' : '⚽'} ${cift}\n` : '';
        kayit.msg = await gonderTablolu(`🧪 TEST · ${gc ? '🔥 GÜÇLÜ GERİ DÖNÜŞ' : k.tur === 'favori' ? '🔄 GERİ DÖNÜŞ ADAYI' : '🔄 DEVRE ARASI ALARMI'}\n⚽ ${m.ev} - ${m.dep}\n🏆 ${m.lig || ''}\n⏱ İY ${sk[0]}-${sk[1]} · ${gc ? 'net favori geride' : k.tur === 'favori' ? 'favori geride' : 'dengeli maç, gerideki baskılı'}${k.n === 2 ? ' (2 gol)' : ''}: ${geri}\n` +
          (ist ? ist + '\n' : '') + `🎯 ${don} ihtimali %${t} · ${on}/X ihtimali %${b}\n${idY}\n📊 PreCision-X`,
          { kay: 'b', o: o.map(Number), iy: sk, gun: istTarih(now) }, { baslik: gc ? 'GÜÇLÜ GERİ DÖNÜŞ' : k.tur === 'favori' ? 'GERİ DÖNÜŞ ADAYI' : 'DEVRE ARASI ALARMI', mac: [m.ev, m.dep], geri, skor: sk.join('-'), alt: `${m.lig || ''} · ${o.map(x => (+x).toFixed(2)).join('  ')}` });
        kayit.gitti = 1;
      }
      kaydet(); if (k.gonder) fs.writeFileSync('/tmp/px_sinyal', '1');
      log({ olay: 'devre', id, kod: m.kod, mac: `${m.ev} - ${m.dep}`, lig: m.lig, sk, g: k.g, p: k.p, tur: k.tur, ideal: kayit.ideal || null, xg: k.xg, st, gitti: !!kayit.gitti, neden: k.neden, t: now });
    },
    async bitti(m, id, f) {
      const k = d.s[id]; if (!k || k.bitti) return; const uz = (f.AC === '10' || f.AC === '11') && f.BA != null && f.BC != null; // uzatma / penaltı: 90 dakika skoru
      const ms = uz ? [+f.BA + +f.BC, +f.BB + +f.BD] : [+f.AG || 0, +f.AH || 0], fark = k.g === 0 ? ms[0] - ms[1] : ms[1] - ms[0];
      k.bitti = now; k.ms = ms; kaydet();
      const on = k.g === 0 ? '2' : '1', son = fark > 0 ? (k.g === 0 ? '2/1' : '1/2') : fark === 0 ? on + '/X' : on + '/' + on;
      if (k.gitti) await gonder(`${fark >= 0 ? '✅ TUTTU · ' + son : '❌ Olmadı · ' + son} · MS ${ms[0]}-${ms[1]}\n${k.ideal ? `⭐ İdeal ${k.ideal} ${idealTuttu(k.ideal, ms) ? '✅' : '❌'}\n` : ''}${m.ev} - ${m.dep}`, k.msg);
      log({ olay: 'sonuc', id, kod: m.kod, sk: k.sk, ms, son, ideal: k.ideal ? [k.ideal, idealTuttu(k.ideal, ms)] : null, gitti: !!k.gitti, t: now });
    },
    kapat() { let v = 0; for (const [k, x] of Object.entries(d.s)) if (now - x.t > 2 * 864e5) { delete d.s[k]; v = 1; } if (v) kaydet(); },
  };
}
