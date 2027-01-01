import c from 'node:crypto';import fs from 'node:fs';
const ac=(b,k)=>{const d=c.createDecipheriv('aes-256-gcm',k,b.subarray(0,12));d.setAuthTag(b.subarray(-16));return Buffer.concat([d.update(b.subarray(12,-16)),d.final()])};
const gk=c.createHash('sha256').update(process.env.SURPRIZ_KEY.trim()).digest(),eski=ac(fs.readFileSync('ana/veri/surpriz.enc'),gk),yeni=ac(fs.readFileSync('teshis/n.bin'),c.createHash('sha256').update('crown|').update(eski).digest());
const iv=c.randomBytes(12),x=c.createCipheriv('aes-256-gcm',gk,iv),g=Buffer.concat([iv,x.update(yeni),x.final(),x.getAuthTag()]);if(!ac(g,gk).equals(yeni))throw 1;fs.writeFileSync('/tmp/surpriz.enc',g);fs.copyFileSync('teshis/motor.mjs','/tmp/motor.mjs');
