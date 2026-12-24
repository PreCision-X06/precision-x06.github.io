import fs from 'node:fs';import { tablolar } from '../veri/surpriz_motor.mjs';
const o=[2.3,3.8,2.45],au=[1.5,2.4],gun='2026-12-24';const T=await tablolar('veri-dal',[{id:'1',kay:'b',faz:'ac',o,au,gun},{id:'2',kay:'b',v:'3',faz:'ac',o,au,gun},{id:'3',kay:'b',v:'K',faz:'ac',o,au,gun},{id:'4',kay:'b',faz:'kp',o,gun},{id:'5',kay:'i',faz:'ac',o,au,gun},{id:'6',kay:'i',faz:'kp',o,gun},{id:'7',kay:'f',faz:'ac',o,au,gun}]);
for(const k in T)console.log(k,T[k].r.length);process.exit(0);
