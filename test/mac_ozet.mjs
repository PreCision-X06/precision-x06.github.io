import fs from 'node:fs';import vm from 'node:vm';import {motorKur} from '../veri/secki_motor.mjs';
const {ctx}=await motorKur();ctx.__m=[['bjk',[1.14,7,15],[1.33,3.4]],['raja',[1.91,3.1,3.7],[2.25,1.62]],['koca',[3.5,4,1.73],[1.6,2.3]],['kawkab',[2.6,2.7,2.75],[2.88,1.4]],['goz',[2,3.4,3.1],[1.85,1.95]],['nasr',[2.3,3,2.88],[2.38,1.53]]];
const o=await vm.runInContext(`(async()=>{await v25Yukle();const c={};for(const[k,o,au]of __m){const r=v3PlusHesapla(D,...o,au);v4Panel(D,o,'',null,r);const a=SON;v4Panel(D,o,'');const b=SON;v2Panel(D,o,'');c[k]={p:a,h:b,b:SON}}return JSON.stringify(c)})()`,ctx);
fs.writeFileSync('test_sonuc/ozet.json',o);
