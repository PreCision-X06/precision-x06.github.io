import { feedHam } from './canli.mjs';
const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const t=await (await fetch('https://www.flashscore.com/team/brentford/xYe7DwID/results/',{headers:{'user-agent':UA,referer:'https://www.flashscore.com/','x-fsign':'SW9D1eZo'}})).text();
const L=feedHam(t);console.log('uzunluk',t.length,'maç',L.length);for(const f of L.slice(0,4))console.log(f.lig,f.AE,f.AF,f.AB,f.AC,f.AG,f.AH,f.BC,f.BD,new Date(+f.AD*1000).toISOString().slice(0,10));
