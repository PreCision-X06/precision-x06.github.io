import fs from 'node:fs';import { tablolar } from '../veri/surpriz_motor.mjs';import { execFileSync } from 'node:child_process';
const t=Date.now(),I=JSON.parse(fs.readFileSync('test/isler.json','utf8')),T=await tablolar('veri-dal',I);fs.writeFileSync('test_sonuc/tablo.json',JSON.stringify(T));
const T1=Date.now();await tablolar('veri-dal',I.filter(x=>x.faz==='kp').slice(0,1));const t2=Date.now();
const k=Object.keys(T).find(x=>/Fener/.test(x));fs.writeFileSync('/tmp/j.json',JSON.stringify({...T[k],baslik:'GÜNÜN SÜRPRİZ LİSTESİ · AÇILIŞ',mac:'Fenerbahçe - Erzincanspor',alt:'Türkiye · Ziraat Türkiye Kupası · 20:30'}));
execFileSync('python3',['veri/surpriz_gorsel.py','/tmp/j.json','test_sonuc/gorsel.png']);console.log('hepsi',(T1-t)/1000,'tek kapanis',(t2-T1)/1000);
