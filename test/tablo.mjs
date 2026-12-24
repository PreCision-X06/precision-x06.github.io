import fs from 'node:fs';import { tablolar } from '../veri/surpriz_motor.mjs';
const gun='2026-12-24',B={o:[3.5,4,1.73],au:[1.6,2.3],gun},I={o:[3.57,3.36,1.49],au:[1.38,1.9],gun};
const T=await tablolar('veri-dal',[{id:'365 V3Plus',kay:'b',faz:'ac',...B},{id:'365 V3',kay:'b',v:'3',faz:'ac',...B},{id:'365 Klasik',kay:'b',v:'K',faz:'ac',...B},{id:'iddaa V3',kay:'i',faz:'ac',...I},{id:'365 kapanis',kay:'b',faz:'kp',o:[5.75,4.33,1.48],gun},{id:'iddaa kapanis',kay:'i',faz:'kp',o:[4.96,3.94,1.26],gun}]);
for(const k in T)console.log(k,'6+',T[k].r.filter(r=>r[4]).length,'donus',T[k].r.filter(r=>r[3]==='1/2'||r[3]==='2/1').length,'|',T[k].r.map(r=>r[2]).join(' '));process.exit(0);
