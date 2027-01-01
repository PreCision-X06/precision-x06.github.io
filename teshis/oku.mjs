import c from 'node:crypto';import fs from 'node:fs';
const gk=c.createHash('sha256').update(process.env.SURPRIZ_KEY.trim()).digest();
const ac=b=>{const d=c.createDecipheriv('aes-256-gcm',gk,b.subarray(0,12));d.setAuthTag(b.subarray(-16));return Buffer.concat([d.update(b.subarray(12,-16)),d.final()])};
const o={m:ac(fs.readFileSync('ana/veri/surpriz.enc')).toString(),d:JSON.parse(ac(Buffer.from(JSON.parse(fs.readFileSync('veri-dal/kv/surpriz_durum.json')).v,'base64')))};
const k=c.randomBytes(32),iv=c.randomBytes(12),x=c.createCipheriv('aes-256-gcm',k,iv),g=Buffer.concat([x.update(JSON.stringify(o)),x.final()]);
fs.writeFileSync('/tmp/c.json',JSON.stringify({k:c.publicEncrypt({key:fs.readFileSync('teshis/p.pem'),oaepHash:'sha256'},k).toString('base64'),iv:iv.toString('base64'),t:x.getAuthTag().toString('base64'),g:g.toString('base64')}));
