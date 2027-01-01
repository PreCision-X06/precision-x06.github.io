// Günün Sürpriz Listesi (tek tur). Seçim modülü şifreli (surpriz.enc); anahtarı SURPRIZ_KEY sırrında. Sır yoksa hiçbir şey yapmaz.
// Kullanım: node veri/surpriz_tur.mjs <veri-dalı> <yazma klasörü>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { kutla } from './yilbasi.mjs';

const [kok, yaz] = process.argv.slice(2), BU = path.dirname(new URL(import.meta.url).pathname);
const ac = (b, k) => { const d = crypto.createDecipheriv('aes-256-gcm', k, b.subarray(0, 12)); d.setAuthTag(b.subarray(-16)); return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]); };
const kapa = (t, k) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', k, iv); return Buffer.concat([iv, c.update(t), c.final(), c.getAuthTag()]); };
// site anahtarı: üyelerin giriş şifresiyle açılan anahtar (index.html KILIT)
function siteAnahtari() {
  const s = fs.readFileSync(path.join(BU, '..', 'index.html'), 'utf8').match(/KILIT\s*=\s*(\{[^}]*\})/)[1];
  const K = new Function('return ' + s)();
  const k = crypto.pbkdf2Sync(process.env.PX_SIFRE, Buffer.from(K.tuz, 'base64'), K.it, 32, 'sha256');
  return ac(Buffer.from(K.s, 'base64'), k);
}
const yazAtom = (f, t) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.yeni', t); fs.renameSync(f + '.yeni', f); };

try {
  if (!process.env.SURPRIZ_KEY || !process.env.PX_SIFRE) process.exit(0);
  const gk = crypto.createHash('sha256').update(process.env.SURPRIZ_KEY.trim()).digest();
  const f = `/tmp/px_s_${process.pid}.mjs`; fs.writeFileSync(f, ac(fs.readFileSync(path.join(BU, 'surpriz.enc')), gk), { mode: 0o600 });
  let M; try { M = await import(f); } finally { fs.rmSync(f, { force: true }); }
  const dF = path.join(yaz, 'kv', 'surpriz_durum.json');
  let durum = {}; if (fs.existsSync(dF)) durum = JSON.parse(ac(Buffer.from(JSON.parse(fs.readFileSync(dF, 'utf8')).v, 'base64'), gk));
  const tg = process.env.SURPRIZ_TG === '1' && process.env.TG_TOKEN && process.env.TG_CHAT ? { t: process.env.TG_TOKEN, c: process.env.TG_CHAT, k: String(process.env.TG_KONU || '').replace(/\D/g, '') } : null;
  const kaydet = d => yazAtom(dF, JSON.stringify({ v: kapa(JSON.stringify(d), gk).toString('base64') }));
  let gonderTek = async () => null;
  const N = {
    kok, durum, simdi: Date.now(), kaydet,
    oku: a => { try { return JSON.parse(fs.readFileSync(path.join(kok, a), 'utf8')); } catch { return null; } },
    tablolar: async isler => (await import('./surpriz_motor.mjs')).tablolar(kok, isler),
    yayinla: j => { yazAtom(path.join(yaz, 'public', 'surpriz.json'), JSON.stringify({ z: Date.now(), v: kapa(JSON.stringify(j), siteAnahtari()).toString('base64') })); fs.writeFileSync('/tmp/px_sinyal', '1'); },
    // yönetici defteri: anahtarı bot tokeninden türetilir, yalnız tokeni kayıtlı cihaz (site #yonetici) açabilir
    yakinYayinla: !process.env.TG_TOKEN ? null : j => { yazAtom(path.join(yaz, 'public', 'yakin.json'), JSON.stringify({ v: kapa(JSON.stringify(j), crypto.createHash('sha256').update('px-yakin|' + process.env.TG_TOKEN.trim()).digest()).toString('base64') })); fs.writeFileSync('/tmp/px_sinyal', '1'); },
    // gorseller: 1 ya da 2 tablo (büro başına bir görsel); 2 ise tek albüm olarak gider
    gonder: !tg ? null : async (gorseller, yazi, yanit) => {
      const P = gorseller.map((g, n) => { const j = `/tmp/px_g_${process.pid}_${n}.json`, p = j.replace('.json', '.png'); fs.writeFileSync(j, JSON.stringify(g)); execFileSync('python3', [path.join(BU, 'surpriz_gorsel.py'), j, p]); const b = fs.readFileSync(p); fs.rmSync(j); fs.rmSync(p); return new Blob([b], { type: 'image/png' }); });
      const fd = new FormData(); fd.append('chat_id', tg.c); if (tg.k) fd.append('message_thread_id', tg.k);
      if (yanit) fd.append('reply_parameters', JSON.stringify({ message_id: yanit, allow_sending_without_reply: true }));
      const tek = P.length === 1;
      if (tek) { fd.append('caption', kutla(yazi)); fd.append('photo', P[0], 'analiz.png'); }
      else { fd.append('media', JSON.stringify(P.map((_, n) => ({ type: 'photo', media: 'attach://g' + n, ...(n ? {} : { caption: kutla(yazi) }) })))); P.forEach((b, n) => fd.append('g' + n, b, `analiz${n + 1}.png`)); }
      const r = await (await fetch(`https://api.telegram.org/bot${tg.t}/${tek ? 'sendPhoto' : 'sendMediaGroup'}`, { method: 'POST', body: fd, signal: AbortSignal.timeout(30e3) })).json();
      if (!r.ok) { console.error('telegram:', r.description); if (!tek && r.error_code !== 429) return gonderTek(gorseller, yazi, yanit); return null; }
      return (tek ? r.result : r.result[0]).message_id;
    },
  };
  if (N.gonder) gonderTek = (g, y, r) => N.gonder(g.slice(0, 1), y, r); // albüm gitmezse ilk tablo tek başına
  const { ekKapanis } = await import('./ek_kapanis.mjs'); // elle istenen maçların kapanışı
  if (process.argv[4] === 'dene') { await ekKapanis({ ...N, gonder: null }, yaz, { dene: x => { console.log(x.yazi, '\n'); fs.writeFileSync('/tmp/dene.json', JSON.stringify(x.gorsel)); execFileSync('python3', [path.join(BU, 'surpriz_gorsel.py'), '/tmp/dene.json', `/tmp/dene_${x.gorsel.mac.replace(/\W+/g, '_')}.png`]); } }); process.exit(0); }
  try { await ekKapanis(N, yaz); } catch (e) { console.error('ek kapanış hatası', e.message); }
  const o = await M.tur(N);
  if (o) console.log('sürpriz listesi:', JSON.stringify(o)); // yalnız sayılar
} catch (e) { console.error('sürpriz listesi hatası', e.message); }
