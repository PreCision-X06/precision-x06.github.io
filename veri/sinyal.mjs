// 🚨 Canlı İLK YARI gol sinyali — TEST sürümü (21.12.2026, Telegram secret'ları eklendi)
// canli.mjs her turda canlı maçın istatistiğini buraya verir. Yalnız onemli.mjs'deki ligler (Avrupa 1.-2. ligleri + kupalar + UEFA). İki sinyal türü, maç başına en fazla birer kez:
//   A) İY GOL ALARMI  : 20'–32' arası, skor 0-0, baskı var  -> hedef İY 0.5 Üst
//   B) 2. GOL ALARMI  : 12'–30' arası, tek gol olmuş, ataklar sürüyor -> hedef İY 1.5 Üst
// Devre bitince sonuç (✅/❌) sinyal mesajına yanıt olarak yazılır.
// Her sinyal ve sonucu <veri-dal>/canli/sinyal_<gün>.jsonl'e kaydedilir (karne için).
// Telegram: TG_TOKEN + TG_CHAT (+ isteğe bağlı TG_KONU) secret'ları yoksa hiçbir şey gönderilmez, yalnız kayıt tutulur (kuru mod).
// Eşikler ilk 68 maçlık ön bakışla seçildi; henüz kanıtlanmış değil — bu hafta test.
import fs from 'node:fs';
import path from 'node:path';
import { onemliMac } from './onemli.mjs';
import { kutla } from './yilbasi.mjs';

const TZ = 3 * 3600e3;
const istTarih = ms => new Date(ms + TZ).toISOString().slice(0, 10);
const top = (st, k) => { const v = st && st[k]; return Array.isArray(v) ? (+v[0] || 0) + (+v[1] || 0) : 0; };
const r2 = x => Math.round(x * 100) / 100;

export const ESIK = {
  // isabetli şut tek başına yetmez: yanında en az isbXg kadar xG olmalı (21.12: Trabzon 0.23 xG ile gitti, tutmadı).
  // Maçta xG verisi hiç yoksa sinyal verilmez (23.12: xG'siz 2 sinyalin 2'si de tutmadı).
  A: { dkMin: 20, dkMax: 32, xg: 0.6, isb: 3, isbXg: 0.35, bf: 2 },
  B: { dkMin: 12, dkMax: 30, xg: 1.0, isb: 5, isbXg: 0.8, bf: 3 },
};

// Sinyal kararı (saf fonksiyon, test edilebilir)
export function karar(dk, sk, st) {
  const gol = (sk[0] || 0) + (sk[1] || 0);
  const v = { xg: r2(top(st, 'xg')), sut: top(st, 'sut'), isb: top(st, 'isb'), bf: top(st, 'bf'), krn: top(st, 'krn') };
  if (!Array.isArray(st && st.xg)) return null;
  const ok = e => v.xg >= e.xg || v.bf >= e.bf || (v.isb >= e.isb && v.xg >= e.isbXg);
  if (gol === 0 && dk >= ESIK.A.dkMin && dk <= ESIK.A.dkMax && ok(ESIK.A)) return { tur: 'A', v };
  if (gol === 1 && dk >= ESIK.B.dkMin && dk <= ESIK.B.dkMax && ok(ESIK.B)) return { tur: 'B', v };
  return null;
}

const dakika = (f, now) => Math.floor((now / 1000 - (+f.ADE || +f.AD)) / 60) + 1;
const turu = f => { const g = (+f.AG || 0) + (+f.AH || 0); return g === 0 ? 'A' : g === 1 ? 'B' : null; };
// Maç şu an bir sinyalin dakika/skor penceresinde mi (istatistik çekmeye değer mi)
// İlk yarı gol sinyali bu günlerde kapalı (İstanbul günü; gece 00:00'da kendiliğinden açılır). Devre arası alarmı (devre.mjs) etkilenmez
const ILK_YARI_KAPALI = ['2026-12-26'];
export function pencerede(f, now) {
  const e = ESIK[turu(f)], dk = dakika(f, now);
  return !!e && +f.AC === 12 && dk >= e.dkMin && dk <= e.dkMax;
}

export function sinyalBaslat(kok, now = Date.now()) {
  const kv = path.join(kok, 'kv'), dir = path.join(kok, 'canli');
  const dF = path.join(kv, 'sinyal_durum.json');
  let d = { s: {} }; try { d = { ...d, ...JSON.parse(fs.readFileSync(dF, 'utf8')) }; } catch {}
  const tg = process.env.TG_TOKEN && process.env.TG_CHAT ? { t: process.env.TG_TOKEN, c: process.env.TG_CHAT, k: String(process.env.TG_KONU || '').replace(/\D/g, '') } : null;
  const ozet = { yeni: 0, sonuc: 0, kuru: !tg };
  const log = x => fs.appendFileSync(path.join(dir, 'sinyal_' + istTarih(now) + '.jsonl'), JSON.stringify(x) + '\n');

  const kaydet = () => { fs.mkdirSync(kv, { recursive: true }); fs.writeFileSync(dF + '.yeni', JSON.stringify(d)); fs.renameSync(dF + '.yeni', dF); };

  async function gonder(text, yanit) {
    if (!tg) return null;
    try {
      const body = { chat_id: tg.c, text: kutla(text), disable_web_page_preview: true };
      if (tg.k) body.message_thread_id = +tg.k;
      if (yanit) body.reply_parameters = { message_id: yanit, allow_sending_without_reply: true };
      const r = await fetch(`https://api.telegram.org/bot${tg.t}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json(); return j.ok ? j.result.message_id : (console.error('telegram:', j.description), null);
    } catch (e) { console.error('telegram hatası', e.message); return null; }
  }

  return {
    verildi: (id, f) => !!d.s[id] && d.s[id].l.some(s => s.tur === turu(f)),
    bekleyen: () => Object.values(d.s).some(k => !k.bitti && now - (k.ilk || 0) < 2 * 3600e3),
    // her canlı maç için her turda çağrılır. m: iddaa maçı, f: flash feed kaydı, st: maç istatistiği
    async canli(m, id, f, st) {
      const ac = +f.AC, sk = [+f.AG || 0, +f.AH || 0];
      const k = d.s[id];
      // sonuç: sinyal verilmiş maç ilk yarıdan çıktıysa
      if (k && !k.bitti && ac !== 12) {
        const iy = f.BA != null && f.BB != null ? [+f.BA, +f.BB] : (ac === 38 ? sk : k.son);
        if (iy) {
          for (const s of k.l) {
            const hedef = s.tur === 'A' ? 1 : 2, tuttu = iy[0] + iy[1] >= hedef;
            s.ok = tuttu; s.iy = iy;
            // gol anında "TUTTU" gittiyse devrede tekrar yazma; gol sonradan iptal edildiyse (VAR) düzelt
            if (!s.gol) await gonder(`${tuttu ? '✅ TUTTU' : '❌ Olmadı'} · İY ${iy[0]}-${iy[1]}\n${m.ev} - ${m.dep}`, s.msg);
            else if (!tuttu) await gonder(`❌ Düzeltme: gol iptal edildi, olmadı · İY ${iy[0]}-${iy[1]}\n${m.ev} - ${m.dep}`, s.msg);
            log({ olay: 'sonuc', id, kod: m.kod, tur: s.tur, ok: tuttu, iy, t: now });
            ozet.sonuc++;
          }
          k.bitti = now; kaydet();
        }
        return;
      }
      if (ac !== 12) return;
      if (!onemliMac(m)) return; // yalnız önemli maçlar (onemli.mjs)
      const dk = dakika(f, now);
      if (k) {
        k.son = sk;
        // beklenen gol geldiyse devreyi bekleme, hemen yaz
        for (const s of k.l) if (!s.gol && sk[0] + sk[1] >= (s.tur === 'A' ? 1 : 2)) {
          const g = await gonder(`✅ TUTTU · GOL ${dk > 45 ? '45+' : dk + "'"} · ${sk[0]}-${sk[1]}\n${m.ev} - ${m.dep}`, s.msg);
          if (tg && !g) continue; // gönderilemedi: sonraki turda yeniden denenir, olmazsa devrede yazılır
          s.gol = { dk, sk }; kaydet(); fs.writeFileSync('/tmp/px_sinyal', '1');
          log({ olay: 'gol', id, kod: m.kod, tur: s.tur, dk, sk, t: now });
        }
      }
      if (!st) return; // istatistik çekilmedi (hızlı tur)
      const kr = karar(dk, sk, st);
      if (!kr || (k && k.l.some(s => s.tur === kr.tur))) return;
      const v = kr.v;
      const baslik = kr.tur === 'A' ? '🚨 İY GOL ALARMI' : '🚨 2. GOL ALARMI';
      const hedef = kr.tur === 'A' ? 'İY 0.5 Üst' : 'İY 1.5 Üst';
      const text = `🧪 TEST · ${baslik}\n⚽ ${m.ev} - ${m.dep}\n🏆 ${m.lig || ''}\n⏱ ${dk}' · ${sk[0]}-${sk[1]}\n` +
        `xG ${v.xg.toFixed(2)} | Şut ${v.sut} (isabetli ${v.isb}) | Büyük fırsat ${v.bf} | Korner ${v.krn}\n🎯 ${hedef}\n\n📊 PreCision-X`;
      if (ILK_YARI_KAPALI.includes(new Date(now + 3 * 3600e3).toISOString().slice(0, 10))) return; // yeni sinyal yok; gitmiş sinyalin sonucu yine yazılır
      const msg = await gonder(text);
      const kayit = d.s[id] = k || { l: [], son: sk, ilk: now };
      kayit.l.push({ tur: kr.tur, dk, sk, v, msg, t: now });
      kaydet(); // hemen yaz: tur yarıda kesilirse aynı sinyal ikinci kez gitmesin
      fs.writeFileSync('/tmp/px_sinyal', '1');
      log({ olay: 'sinyal', id, kod: m.kod, mac: `${m.ev} - ${m.dep}`, lig: m.lig, tur: kr.tur, dk, sk, v, gonderildi: !!msg, t: now });
      ozet.yeni++;
    },
    // canlı listesinde görünmeyen ama sinyali olan maçlar (bitti / HT verisi kaçtıysa) için son skorla kapanış
    async bitti(m, id, f) { if (d.s[id] && !d.s[id].bitti) await this.canli(m, id, f, {}); },
    kapat() {
      for (const [k, v] of Object.entries(d.s)) if (now - (v.ilk || 0) > 2 * 864e5) delete d.s[k];
      kaydet();
      return ozet;
    },
  };
}
