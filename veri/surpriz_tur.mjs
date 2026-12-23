// Günün Sürpriz Listesi (tek tur). Seçim modülü şifreli (surpriz.enc); anahtarı SURPRIZ_KEY sırrında. Sır yoksa hiçbir şey yapmaz.
// Kullanım: node veri/surpriz_tur.mjs <veri-dalı> <yazma klasörü>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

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
  const o = await M.tur({
    kok, durum, simdi: Date.now(), kaydet,
    oku: a => { try { return JSON.parse(fs.readFileSync(path.join(kok, a), 'utf8')); } catch { return null; } },
    tablolar: async isler => (await import('./surpriz_motor.mjs')).tablolar(kok, isler),
    yayinla: j => { yazAtom(path.join(yaz, 'public', 'surpriz.json'), JSON.stringify({ z: Date.now(), v: kapa(JSON.stringify(j), siteAnahtari()).toString('base64') })); fs.writeFileSync('/tmp/px_sinyal', '1'); },
    gonder: !tg ? null : async (gorsel, yazi, yanit) => {
      const j = `/tmp/px_g_${process.pid}.json`, p = `/tmp/px_g_${process.pid}.png`; fs.writeFileSync(j, JSON.stringify(gorsel));
      execFileSync('python3', [path.join(BU, 'surpriz_gorsel.py'), j, p]);
      const fd = new FormData(); fd.append('chat_id', tg.c); if (tg.k) fd.append('message_thread_id', tg.k); fd.append('caption', yazi);
      if (yanit) fd.append('reply_parameters', JSON.stringify({ message_id: yanit, allow_sending_without_reply: true }));
      fd.append('photo', new Blob([fs.readFileSync(p)], { type: 'image/png' }), 'analiz.png');
      const r = await (await fetch(`https://api.telegram.org/bot${tg.t}/sendPhoto`, { method: 'POST', body: fd, signal: AbortSignal.timeout(30e3) })).json();
      fs.rmSync(j, { force: true }); fs.rmSync(p, { force: true });
      if (!r.ok) { console.error('telegram:', r.description); return null; }
      return r.result.message_id;
    },
  });
  if (o) console.log('sürpriz listesi:', JSON.stringify(o)); // yalnız sayılar
} catch (e) { console.error('sürpriz listesi hatası', e.message); }
