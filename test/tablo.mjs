import fs from 'node:fs';import { tablolar } from '../veri/surpriz_motor.mjs';import { execFileSync } from 'node:child_process';
const t=Date.now(),I=JSON.parse(fs.readFileSync('test/isler.json','utf8')),T=await tablolar('veri-dal',I);fs.writeFileSync('test_sonuc/tablo.json',JSON.stringify(T));

console.log((Date.now()-t)/1000);process.exit(0);
