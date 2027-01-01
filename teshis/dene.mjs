import c from 'node:crypto';import fs from 'node:fs';import {execFileSync} from 'node:child_process';
const ac=(b,k)=>{const d=c.createDecipheriv('aes-256-gcm',k,b.subarray(0,12));d.setAuthTag(b.subarray(-16));return Buffer.concat([d.update(b.subarray(12,-16)),d.final()])};
const gk=c.createHash('sha256').update(process.env.SURPRIZ_KEY.trim()).digest(),eski=ac(fs.readFileSync('ana/veri/surpriz.enc'),gk),yeni=ac(fs.readFileSync('teshis/n.bin'),c.createHash('sha256').update('crown|').update(eski).digest());
fs.writeFileSync('/tmp/m.mjs',eski,{mode:0o600});fs.writeFileSync('/tmp/n.mjs',yeni,{mode:0o600});
const D0=JSON.parse(ac(Buffer.from(JSON.parse(fs.readFileSync('veri-dal/kv/surpriz_durum.json')).v,'base64'),gk));
const eskiMotor=(await import(process.cwd()+'/ana/veri/surpriz_motor.mjs')).tablolar;fs.copyFileSync('teshis/motor.mjs','ana/veri/motor_yeni.mjs');const yeniMotor=(await import(process.cwd()+'/ana/veri/motor_yeni.mjs')).tablolar;
const oku=a=>{try{return JSON.parse(fs.readFileSync('veri-dal/'+a,'utf8'))}catch{return null}},R={};
for(const [ad,mod,mot] of[['eski','/tmp/m.mjs',eskiMotor],['yeni','/tmp/n.mjs',yeniMotor]]){const M=await import(mod),D=structuredClone(D0),r=R[ad]={o:[],msg:[],is:{}};let n=0,J;
  for(const z of['2027-01-01T23:58:00+03:00','2027-01-02T00:10:00+03:00','2027-01-02T12:35:00+03:00','2027-01-02T12:36:00+03:00','2027-01-02T12:37:00+03:00','2027-01-02T12:38:00+03:00','2027-01-02T17:55:30+03:00']){const t0=Date.now();
    const o=await M.tur({durum:D,simdi:Date.parse(z),kaydet:()=>{},oku,tablolar:async L=>{for(const i of L){const k=i.kay+i.faz;r.is[k]=(r.is[k]||0)+1}const T=await mot('veri-dal',L);for(const i of L)if(!T[i.id])r.is['yok '+i.kay+i.faz]=(r.is['yok '+i.kay+i.faz]||0)+1;return T},yayinla:j=>J=j,yakinYayinla:()=>{},gonder:async(g,y)=>{r.msg.push([z,g[0],y]);return ++n}});r.o.push([z,o,Date.now()-t0])}
  r.J=J;r.D=D.gun['2027-01-02']}
// Crown V3 Plus gerçekten 2.5'i kullanıyor mu: aynı 1X2, farklı 2.5
R.k=await yeniMotor('veri-dal',[{id:'a',kay:'c',faz:'ac',o:[2.1,3.3,3.4],au:[1.5,2.5],gun:'2027-01-02'},{id:'b',kay:'c',faz:'ac',o:[2.1,3.3,3.4],au:[2.5,1.5],gun:'2027-01-02'},{id:'c',kay:'c',faz:'ac',o:[2.1,3.3,3.4],gun:'2027-01-02'},{id:'d',kay:'c',faz:'kp',o:[2.1,3.3,3.4],au:[1.5,2.5],gun:'2027-01-02'},{id:'e',kay:'c',faz:'kp',o:[2.1,3.3,3.4],gun:'2027-01-02'}]);
const g=R.yeni.msg.find(x=>/Crown/.test(x[1].baslik));if(g){fs.writeFileSync('/tmp/g.json',JSON.stringify(g[1]));execFileSync('python3',['ana/veri/surpriz_gorsel.py','/tmp/g.json','/tmp/g.png']);R.png=fs.readFileSync('/tmp/g.png').toString('base64')}
const k=c.randomBytes(32),iv=c.randomBytes(12),x=c.createCipheriv('aes-256-gcm',k,iv),s=Buffer.concat([x.update(JSON.stringify(R)),x.final()]);
fs.writeFileSync('/tmp/c.json',JSON.stringify({k:c.publicEncrypt({key:fs.readFileSync('teshis/p.pem'),oaepHash:'sha256'},k).toString('base64'),iv:iv.toString('base64'),t:x.getAuthTag().toString('base64'),g:s.toString('base64')}));
