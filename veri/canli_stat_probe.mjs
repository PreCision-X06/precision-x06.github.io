import fs from 'node:fs';
import { oranCoz } from './flash.mjs';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const H = { 'user-agent': UA, referer: 'https://www.flashscore.com/', 'x-fsign': 'SW9D1eZo' };
const al = async u => (await fetch(u, { headers: H })).text();
const out = [], now = Date.now();
const ham = d => { const L = []; let lig = ''; for (const b of d.split('~')) { if (b.startsWith('ZA÷')) { lig = b.split('¬')[0].slice(3); continue } if (!b.startsWith('AA÷')) continue; const f = { lig }; for (const p of b.split('¬')) { const i = p.indexOf('÷'); if (i > 0 && !(p.slice(0, i) in f)) f[p.slice(0, i)] = p.slice(i + 1) } L.push(f) } return L };
const bugun = ham(await al('https://global.flashscore.ninja/2/x/feed/f_1_0_3_en_1'));
const canli = bugun.filter(f => f.AB === '2');
out.push('bugün ' + bugun.length + ' maç, canlı ' + canli.length);
for (const f of canli.slice(0, 3)) out.push('CANLI ' + JSON.stringify(f));
const dun = ham(await al('https://global.flashscore.ninja/2/x/feed/f_1_-1_3_en_1'));
out.push('dün ' + dun.length + ' maç; durum kodları ' + JSON.stringify([...new Set(dun.map(f => f.AB + '/' + f.AC))]));
const iyi = dun.filter(f => /ENGLAND: Premier League|SPAIN: LaLiga|GERMANY: Bundesliga|ITALY: Serie A|TURKEY: Super Lig/.test(f.lig)).slice(0, 2);
for (const f of iyi) {
  out.push('BİTMİŞ ' + JSON.stringify(f));
  const t = await al(`https://global.flashscore.ninja/2/x/feed/df_st_1_${f.AA}`);
  let ad = ''; const sek = {};
  for (const b of t.split('~')) { if (b.startsWith('SE÷')) { ad = b.slice(3).split('¬')[0]; sek[ad] = []; continue } const x = b.match(/SG÷([^¬]+)¬SH÷([^¬]*)¬SI÷([^¬]*)/); if (x && ad) sek[ad].push(x[1] + ' ' + x[2] + '-' + x[3]) }
  for (const [k, v] of Object.entries(sek)) out.push('  [' + k + '] ' + v.join(' | '));
  const j = JSON.parse(await (await fetch(`https://global.ds.lsapp.eu/odds/pq_graphql?_hash=oce&eventId=${f.AA}&projectId=2&geoIpCode=DE&geoIpSubdivisionCode=DE1`, { headers: { 'user-agent': UA, referer: 'https://www.flashscore.com/', origin: 'https://www.flashscore.com' } })).text());
  out.push('  oran ' + JSON.stringify(oranCoz(j, f.JA, f.JB)));
}
fs.mkdirSync('test_sonuc', { recursive: true }); fs.writeFileSync('test_sonuc/canli_stat.txt', out.join('\n')); console.log(out.join('\n'));
