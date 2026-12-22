import { motorKur } from './motor.mjs';
const {ctx,vm}=await motorKur();
console.log(await vm.runInContext(`(async()=>{const m={ev:'Ath. Bilbao',dep:'Real Betis',acilis:[2,3.6,3.4],kapanis:[1.85,3.8,3.9],acilisAltUst:[1.73,2.1]};MACLAR=[m];SECKEY=mkey(m);MODE=3;OA_GORUS='x';
 const a=await oaCalis();OA_GORUS='p';const b=await oaCalis();const t=h=>h.replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ');
 return 'PRX '+a.length+' NaN:'+/NaN|undefined/.test(a)+'\\n'+t(a).slice(0,1700)+'\\nPANORAMA '+b.length+' NaN:'+/NaN|undefined/.test(b)+'\\n'+t(b).slice(0,700)})()`,ctx));
