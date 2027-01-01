import { feedHam } from './veri/canli.mjs';
const H={'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',referer:'https://www.flashscore.com/','x-fsign':'SW9D1eZo'};
const B='https://global.flashscore.ninja/2/x/feed/',S=ms=>new Promise(r=>setTimeout(r,ms)),T=()=>new Date(Date.now()+108e5).toISOString().slice(11,19);
const al=async u=>{const r=await fetch(B+u,{headers:H,signal:AbortSignal.timeout(10e3)});return{s:r.status,h:Object.fromEntries(r.headers),t:await r.text()}};
const bas=h=>JSON.stringify(Object.fromEntries(Object.entries(h).filter(([k])=>/age|cache|date|etag|modified|expires|via/i.test(k))));
const f0=await al('f_1_0_3_en_1');console.log('liste',f0.s,f0.t.length,bas(f0.h));
const canli=feedHam(f0.t).filter(f=>f.AB==='2');console.log('canli mac',canli.length);
const sec=canli.filter(f=>f.AC==='12'||f.AC==='13').slice(0,10);if(!sec.length)process.exit(0);
const id0=sec[0].AA;
for(const u of[`dc_1_${id0}`,`df_sui_1_${id0}`,`df_st_1_${id0}`,`df_scr_1_${id0}`,`df_hh_1_${id0}`.slice(0,0)||`g_1_${id0}_3_en_1`,'u_1_1','u_0_1','u_1_0_3_en_1','r_1_1','r_1_0_3_en_1'])try{const x=await al(u);console.log('ORNEK',u,x.s,x.t.length,bas(x.h),x.t.slice(0,500).replace(/\n/g,' '));await S(300)}catch(e){console.log('ORNEK',u,e.message)}
const gor={},yaz=(id,k,v)=>{const g=gor[id]=gor[id]||{};if(g[k]!==v){if(g[k]!==undefined)console.log('DEGISTI',T(),id,k,g[k],'->',v);g[k]=v}};
const son=Date.now()+15*60e3;let tur=0;
while(Date.now()<son){const b=Date.now();tur++;
  try{const x=await al('f_1_0_3_en_1');if(tur%8===1)console.log('liste basliklari',T(),bas(x.h));for(const f of feedHam(x.t))if(sec.some(s=>s.AA===f.AA))yaz(f.AA,'liste',`${f.AG||0}-${f.AH||0}`)}catch(e){console.log('liste hata',e.message)}
  for(const s of sec){await S(150);
    try{const x=await al('dc_1_'+s.AA),g=k=>(x.t.match(new RegExp('(?:^|¬|~)'+k+'÷([^¬]*)'))||[])[1];yaz(s.AA,'detay',`${g('DE')}-${g('DF')}`);if(x.s!==200)console.log('dc',x.s)}catch(e){console.log('dc hata',e.message)}
    try{const x=await al('df_sui_1_'+s.AA);const n=(x.t.match(/IK÷(Goal|Penalty|Own goal)¬/g)||[]).length,o=[...x.t.matchAll(/INX÷(\d+)¬IOX÷(\d+)/g)].pop();yaz(s.AA,'olay',`${n} gol ${o?o[1]+'-'+o[2]:''}`)}catch(e){console.log('sui hata',e.message)}
    try{const x=await al('df_st_1_'+s.AA);const m=x.t.match(/Shots on target¬SH÷(\d+)¬SI÷(\d+)/);yaz(s.AA,'isabetli',m?m[1]+'-'+m[2]:'yok')}catch(e){console.log('st hata',e.message)}}
  await S(Math.max(1000,15000-(Date.now()-b)))}
for(const s of sec)console.log('SON',s.AA,s.AE,'-',s.AF,JSON.stringify(gor[s.AA]));
