// 🔄 Devre arası alarmı (TEST): 1 farkla geride olan takım xG'de önde → beraberlik / dönüş ihtimali. İki tür:
//   favori : geridekinin maç öncesi ihtimali >= .55, xG'si >= .50 ve rakibinden yüksek
//   dengeli: ihtimal .30-.55 (denk takımlar), baskı daha net olmalı: xG >= .60 ve rakibinden en az .30 fazla
//   guclu  : ihtimal >= .65 → xG ARANMAZ, bütün uygun liglerde ve kupalarda (kullanıcı kararı 24.12.2026; arşivde 513 maçın %35'i döndü, %26'sı berabere)
// Yüzdeler 167 bin lig maçının geçmişinden (maç öncesi favori ihtimaline göre). xG'nin eşiği henüz geçmişle ölçülmedi;
// bu yüzden 1 farklı biten bütün devreler (gönderilsin gönderilmesin) canli/devre_<gün>.jsonl'a yazılır, sonradan ölçülür.
import fs from 'node:fs';
import path from 'node:path';
import { kutla } from './yilbasi.mjs';

export const DEVRE = { guclu: 0.65, favori: 0.55, xg: 0.5, denk: 0.30, denkXg: 0.6, denkFark: 0.3 };
const istTarih = ms => new Date(ms + 3 * 3600e3).toISOString().slice(0, 10);
const oranOlas = o => { if (!Array.isArray(o) || o.length !== 3 || !o.every(x => +x > 1)) return null; const i = o.map(x => 1 / x), t = i[0] + i[1] + i[2]; return i.map(x => x / t); };
// geridekinin maç öncesi kazanma ihtimaline göre [beraberlik, dönüş] yüzdesi
export const yuzde = p => p >= 0.75 ? [30, 42] : p >= 0.65 ? [28, 32] : p >= 0.55 ? [30, 23] : p >= 0.45 ? [28, 17] : p >= 0.35 ? [27, 12] : [23, 9];

// Karar (saf fonksiyon). o: maç öncesi 1X2, sk: devre skoru [ev, dep], st: devre istatistiği
export function devreKarar(o, sk, st) {
  const p = oranOlas(o), fark = sk[0] - sk[1]; if (!p || Math.abs(fark) !== 1) return null;
  const g = fark < 0 ? 0 : 1, pg = g === 0 ? p[0] : p[2], x = st && st.xg, kk = (st && st.kk) || [0, 0]; // g: geride olan (0 ev, 1 dep)
  const r = { g, p: Math.round(pg * 1000) / 1000, xg: Array.isArray(x) ? [+x[0] || 0, +x[1] || 0] : null, neden: '' };
  r.tur = pg >= DEVRE.guclu ? 'güçlü' : pg >= DEVRE.favori ? 'favori' : pg >= DEVRE.denk ? 'dengeli' : 'zayıf';
  if (r.tur === 'zayıf') r.neden = 'geride olan zayıf takım';
  else if (r.tur !== 'güçlü' && !r.xg) r.neden = 'xG yok';
  else if ((+kk[g] || 0) > (+kk[1 - g] || 0)) r.neden = 'kırmızı kart';
  else if (r.tur === 'güçlü') r.neden = '';
  else if (r.tur === 'favori' ? r.xg[g] < DEVRE.xg || r.xg[g] <= r.xg[1 - g] : r.xg[g] < DEVRE.denkXg || r.xg[g] - r.xg[1 - g] < DEVRE.denkFark - 1e-9) r.neden = 'xG desteklemiyor';
  r.gonder = !r.neden; return r;
}

// 🔥 güçlü seviyenin geniş taraması: kadın / genç / rezerv / amatör / hazırlık / özel bahis dışındaki bütün ligler ve kupalar
const GENIS_DISI = /Kad[ıi]n|Kraliçe|\bU ?\d\d|Gen[çc]|Rezerv|Primavera|Bahar|Revelacao|Next Gen|Haftal[ıi]k|Profesyonel Geli|Premier Lig 2|Premier Lig Kupas|Feeder|Amat[öo]r|Haz[ıi]rl[ıi]k/i;
export const genisLig = l => !!l && !GENIS_DISI.test(l);

export function devreBaslat(yaz, now, bultenler) {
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
  const oran = m => { const b = bultenler().find(x => String(x.iddaa) === String(m.kod)); return (b && (b.kapanis || b.acilis)) || m.kapanis || m.acilis; };
  return {
    // takımlardan biri maç öncesi >= .65 mi; skor verilirse geride olan o mu
    guclu(m, sk) { const p = oranOlas(oran(m)); if (!p) return false; return sk ? (sk[0] < sk[1] ? p[0] : p[2]) >= DEVRE.guclu : Math.max(p[0], p[2]) >= DEVRE.guclu; },
    bekleyen: kod => Object.values(d.s).some(x => x.genis && !x.bitti && String(x.kod) === String(kod)),
    // devre arasında ve 1 farklı mı (istatistik çekmeye değer mi)
    bak: (m, id, f) => +f.AC === 38 && !d.s[id] && Math.abs((+f.AG || 0) - (+f.AH || 0)) === 1,
    async devre(m, id, f, st, genis) {
      const sk = [+f.AG || 0, +f.AH || 0], k = devreKarar(oran(m), sk, st); if (!k) return;
      const kayit = d.s[id] = { t: now, sk, g: k.g, p: k.p, tur: k.tur, kod: m.kod, ...(genis ? { genis: 1 } : {}) };
      if (k.gonder) {
        const [b, t] = yuzde(k.p), on = k.g === 0 ? '2' : '1', don = k.g === 0 ? '2/1' : '1/2';
        const gc = k.tur === 'güçlü', geri = k.g === 0 ? m.ev : m.dep, ist = [k.xg && `xG ${k.xg[0].toFixed(2)} - ${k.xg[1].toFixed(2)}`, st && st.sut && `Şut ${st.sut.join('-')}${st.isb ? ` (isabetli ${st.isb.join('-')})` : ''}`].filter(Boolean).join(' | ');
        kayit.msg = await gonder(`🧪 TEST · ${gc ? '🔥 GÜÇLÜ GERİ DÖNÜŞ' : '🔄 DEVRE ARASI ALARMI'}\n⚽ ${m.ev} - ${m.dep}\n🏆 ${m.lig || ''}\n⏱ İY ${sk[0]}-${sk[1]} · ${gc ? 'net favori geride' : k.tur === 'favori' ? 'favori geride' : 'dengeli maç, gerideki baskılı'}: ${geri}\n` +
          (ist ? ist + '\n' : '') + `🎯 ${don} ihtimali %${t} · ${on}/X ihtimali %${b}\n\n📊 PreCision-X`);
        kayit.gitti = 1;
      }
      kaydet(); if (k.gonder) fs.writeFileSync('/tmp/px_sinyal', '1');
      log({ olay: 'devre', id, kod: m.kod, mac: `${m.ev} - ${m.dep}`, lig: m.lig, sk, g: k.g, p: k.p, tur: k.tur, xg: k.xg, st, gitti: !!kayit.gitti, neden: k.neden, t: now });
    },
    async bitti(m, id, f) {
      const k = d.s[id]; if (!k || k.bitti) return; const uz = (f.AC === '10' || f.AC === '11') && f.BA != null && f.BC != null; // uzatma / penaltı: 90 dakika skoru
      const ms = uz ? [+f.BA + +f.BC, +f.BB + +f.BD] : [+f.AG || 0, +f.AH || 0], fark = k.g === 0 ? ms[0] - ms[1] : ms[1] - ms[0];
      k.bitti = now; k.ms = ms; kaydet();
      const on = k.g === 0 ? '2' : '1', son = fark > 0 ? (k.g === 0 ? '2/1' : '1/2') : fark === 0 ? on + '/X' : on + '/' + on;
      if (k.gitti) await gonder(`${fark >= 0 ? '✅ TUTTU · ' + son : '❌ Olmadı · ' + son} · MS ${ms[0]}-${ms[1]}\n${m.ev} - ${m.dep}`, k.msg);
      log({ olay: 'sonuc', id, kod: m.kod, sk: k.sk, ms, son, gitti: !!k.gitti, t: now });
    },
    kapat() { let v = 0; for (const [k, x] of Object.entries(d.s)) if (now - x.t > 2 * 864e5) { delete d.s[k]; v = 1; } if (v) kaydet(); },
  };
}
