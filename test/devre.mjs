import fs from 'node:fs';import {devreTablo} from '../veri/devre_tablo.mjs';const t=Date.now();
const so=[1.17,7,13];
const o=await devreTablo('veri-dal',[{kay:'b',o:[5,3.2,1.66],iy:[2,0],gun:'2026-12-24'},{kay:'b',o:so,iy:[0,1],gun:'2026-12-22'},{kay:'i',o:[3.81,2.93,1.55],iy:[2,0],gun:'2026-12-24'}]);
fs.writeFileSync('test_sonuc/devre.json',JSON.stringify(o));const vm=await import('node:vm');console.log(o[1].r.filter(r=>/Sporting/.test(r[0])).join(' ; '));console.log('sure sn',(Date.now()-t)/1e3,'sporting',so,JSON.stringify(process.memoryUsage().rss/1e6|0),'MB');process.exit(0)
