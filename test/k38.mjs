import fs from 'node:fs';import {tablolar} from '../veri/surpriz_motor.mjs';
const T=await tablolar('veri-dal',JSON.parse(fs.readFileSync('test/isler.json'))),o={};for(const k in T)o[k]=[T[k].r.filter(x=>x[4]).length,T[k].r.filter(x=>x[3]==='1/2'||x[3]==='2/1').length];
fs.writeFileSync('test_sonuc/k38.json',JSON.stringify(o));console.log('ok',Object.keys(o).length);process.exit(0)
