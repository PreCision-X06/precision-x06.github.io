import fs from 'node:fs';import vm from 'node:vm';import {motorKur} from '../veri/secki_motor.mjs';
const {ctx}=await motorKur();ctx.__v=JSON.parse(fs.readFileSync('/tmp/sd/public/surpriz.json','utf8')).v;
console.log(await vm.runInContext("(async()=>{const v=b64u(__v);return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:v.slice(0,12)},ANAHTAR,v.slice(12)))})()",ctx));
