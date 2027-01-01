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
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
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

// Baskı (kart için, sinyal kararını etkilemez): son ~6 dakikada eklenen şut, isabetli şut, büyük fırsat, korner ve xG'nin iki takım arasındaki payı
const AGIR = { sut: 1, isb: 2, bf: 3, krn: 0.5, xg: 4 }, sayi = (st, k, z) => { const v = st && st[k]; return Array.isArray(v) ? +v[z] || 0 : 0; };
const ekl = (a, b, k, z) => Math.max(0, sayi(b, k, z) - sayi(a, k, z)), puan = (a, b, z) => Object.keys(AGIR).reduce((t, k) => t + AGIR[k] * ekl(a, b, k, z), 0);
// gec: aynı maçın önceki kayıtları [{dk, st}], sıralı
export function baskiKarti(m, tur, dk, sk, st, gec) {
  const h = [...gec.filter(x => x.dk < dk && x.st), { dk, st }], on = h.slice(0, -1).filter(x => dk - x.dk >= 5 && dk - x.dk <= 9).pop();
  let q = on || null, p = [0, 1].map(z => puan(q && q.st, st, z)); if (!(p[0] + p[1] > 0)) { q = null; p = [0, 1].map(z => puan(null, st, z)); }
  if (!(p[0] + p[1] > 0)) return null;
  const pay = Math.round(100 * p[0] / (p[0] + p[1])), sat = (ad, k) => [ad, [0, 1].map(z => k === 'xg' ? sayi(st, k, z).toFixed(2) : sayi(st, k, z)), q && k !== 'xg' ? [0, 1].map(z => ekl(q.st, st, k, z)) : null];
  return { baslik: tur === 'A' ? 'İY gol alarmı' : '2. gol alarmı', dk, lig: String(m.lig || '').replace(' - ', ' · '), sk, tk: [m.ev, m.dep], pay: [pay, 100 - pay], pen: q ? dk - q.dk : 0,
    akis: h.map((x, i) => [x.dk, r2(puan(i ? h[i - 1].st : null, x.st, 0)), r2(puan(i ? h[i - 1].st : null, x.st, 1))]).slice(-14),
    satir: [sat('Büyük fırsat', 'bf'), sat('İsabetli şut', 'isb'), sat('Şut', 'sut'), sat('Gol beklentisi (xG)', 'xg')], hedef: tur === 'A' ? 'İY 0.5 Üst' : 'İY 1.5 Üst' };
}
async function kartCiz(g) {
  const j = `/tmp/px_baski_${process.pid}.json`, p = j.replace('.json', '.png');
  try {
    fs.writeFileSync(j, JSON.stringify(g));
    await new Promise((ok, no) => execFile('python3', [path.join(path.dirname(fileURLToPath(import.meta.url)), 'baski_gorsel.py'), j, p], { timeout: 12e3 }, e => e ? no(e) : ok()));
    return fs.readFileSync(p);
  } finally { fs.rmSync(j, { force: true }); fs.rmSync(p, { force: true }); }
}

// 📊 Devre karnesi (1.1.2027): ilk yarı alarmları sonuçlanınca "kaç alarmdan kaçı tuttu" tek mesajda. Saf fonksiyon.
// Açık alarm kalmayınca gider; başka saatin maçı hâlâ sürüyorsa en çok 20 dk beklenir. Yalnız gruba gitmiş alarmlar sayılır.
export function karne(s, now, ad) {
  const K = Object.entries(s), yeni = K.filter(([, k]) => k.bitti && !k.krn && now - k.bitti < 90 * 60e3);
  if (!yeni.length) return null;
  const acik = K.some(([, k]) => !k.bitti && now - (k.ilk || 0) < 2 * 3600e3), B = yeni.map(([, k]) => k.bitti);
  if (now - Math.max(...B) < 45e3 || (acik && now - Math.min(...B) < 20 * 60e3)) return null;
  const al = L => L.flatMap(([id, k]) => k.l.filter(x => x.msg && x.ok != null).map(x => ({ id, ...x }))), say = L => `${L.length} alarmdan ${L.filter(x => x.ok).length} tuttu`;
  const D = al(yeni), gun = istTarih(Math.max(...yeni.map(([, k]) => k.ilk))), G = al(K.filter(([, k]) => k.bitti)).filter(x => istTarih(x.t) === gun), ids = yeni.map(x => x[0]);
  if (!D.length || G.length < 2) return { ids, text: null }; // günün tek alarmı: sonucu zaten yanıt olarak yazıldı
  D.sort((a, b) => b.ok - a.ok || a.t - b.t);
  return { ids, text: `📊 DEVRE KARNESİ\n🎯 ${say(D)}\n\n${D.map(x => `${x.ok ? '✅' : '❌'} ${ad(x)} · İY ${x.iy[0]}-${x.iy[1]} (${x.tur === 'A' ? '0.5' : '1.5'} Üst)`).join('\n')}\n${G.length > D.length ? `\n📅 Bugün toplam: ${say(G)}\n` : ''}\n📊 PreCision-X` };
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

  // alarm kart olarak gider; kart çizilemezse yazı olarak
  async function gonderKart(text, kisa, kart) {
    if (tg && kart) {
      let g = null; try { const v = kart(); if (v) g = await kartCiz(v); } catch (e) { console.error('baskı kartı atlandı', e.message); }
      if (g) try {
        const fd = new FormData(); fd.append('chat_id', tg.c); if (tg.k) fd.append('message_thread_id', tg.k); fd.append('caption', kutla(kisa)); fd.append('photo', new Blob([g], { type: 'image/png' }), 'alarm.png');
        const j = await (await fetch(`https://api.telegram.org/bot${tg.t}/sendPhoto`, { method: 'POST', body: fd, signal: AbortSignal.timeout(15e3) })).json();
        if (j.ok) return j.result.message_id; console.error('telegram:', j.description);
      } catch (e) { console.error('telegram hatası', e.message); if (e.name === 'TimeoutError') return null; } // zaman aşımında mesaj gitmiş olabilir, ikinci kez atılmaz
    }
    return gonder(text);
  }
  const gecmis = (id, f) => {
    try { return fs.readFileSync(path.join(dir, istTarih(now) + '.jsonl'), 'utf8').split('\n').filter(l => l.includes(`"${id}"`)).map(l => JSON.parse(l)).filter(x => x.id === id && x.ac === 12 && x.t < now).map(x => ({ dk: dakika(f, x.t), st: x.st })); } catch { return []; }
  };

  return {
    verildi: (id, f) => !!d.s[id] && d.s[id].l.some(s => s.tur === turu(f)),
    acik: id => !!d.s[id] && !d.s[id].bitti,
    bekleyen: () => Object.values(d.s).some(k => k.bitti ? !k.krn && now - k.bitti < 90 * 60e3 : now - (k.ilk || 0) < 2 * 3600e3),
    async karne() {
      const r = karne(d.s, now, x => { try { return fs.readFileSync(path.join(dir, 'sinyal_' + istTarih(x.t) + '.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).find(y => y.olay === 'sinyal' && y.id === x.id).mac; } catch { return 'Maç'; } });
      if (!r) return;
      if (r.text && tg && !await gonder(r.text) && (d.krnD = (d.krnD || 0) + 1) < 3) return kaydet(); // gitmedi: en çok 3 deneme
      d.krnD = 0; for (const id of r.ids) d.s[id].krn = now;
      kaydet(); if (r.text) { fs.writeFileSync('/tmp/px_sinyal', '1'); log({ olay: 'karne', text: r.text, t: now }); ozet.karne = 1; }
    },
    // her canlı maç için her turda çağrılır. m: iddaa maçı, f: flash feed kaydı, st: maç istatistiği
    async canli(m, id, f, st, sonBak) {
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
          log({ olay: 'gol', id, kod: m.kod, tur: s.tur, dk, sk, t: now, gt: Date.now() });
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
      const kisa = `🧪 TEST · ${baslik}\n⚽ ${m.ev} - ${m.dep}\n⏱ ${dk}' · ${sk[0]}-${sk[1]}\n🎯 ${hedef}\n\n📊 PreCision-X`;
      // göndermeden hemen önce skora son kez bak: gol o anda girdiyse ya da devre bittiyse alarm gitmez, sonraki tur yeni skorla karar verir
      const t = sonBak && await sonBak(); if (t && (t.ac !== 12 || t.sk[0] + t.sk[1] !== sk[0] + sk[1])) return;
      const msg = await gonderKart(text, kisa, () => baskiKarti(m, kr.tur, dk, sk, st, gecmis(id, f)));
      const kayit = d.s[id] = k || { l: [], son: sk, ilk: now };
      kayit.l.push({ tur: kr.tur, dk, sk, v, msg, t: now });
      kaydet(); // hemen yaz: tur yarıda kesilirse aynı sinyal ikinci kez gitmesin
      fs.writeFileSync('/tmp/px_sinyal', '1');
      log({ olay: 'sinyal', id, kod: m.kod, mac: `${m.ev} - ${m.dep}`, lig: m.lig, tur: kr.tur, dk, sk, v, gonderildi: !!msg, t: now, gt: Date.now() });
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
