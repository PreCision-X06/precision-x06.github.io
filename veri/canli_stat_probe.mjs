// Şu an oynanan maçların Flashscore canlı istatistik adlarını listeler (tek seferlik keşif)
import fs from 'node:fs';
import { feedAyristir } from './flash.mjs';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const H = { 'user-agent': UA, referer: 'https://www.flashscore.com/', 'x-fsign': 'SW9D1eZo' };
const al = async u => (await fetch(u, { headers: H })).text();
const now = Date.now(), out = [];
const L = feedAyristir(await al('https://global.flashscore.ninja/2/x/feed/f_1_0_3_en_1')).filter(m => m.ko < now - 10 * 60e3 && m.ko > now - 95 * 60e3);
out.push('şu an oynanan aday maç: ' + L.length);
for (const m of L.slice(0, 4)) {
  const t = await al(`https://global.flashscore.ninja/2/x/feed/df_st_1_${m.id}`);
  out.push(`\n=== ${m.ev} - ${m.dep} (${Math.round((now - m.ko) / 60e3)}. dk civarı) · ${m.lig}`);
  let ad = '';
  for (const b of t.split('~')) {
    if (b.startsWith('SE÷')) { ad = b.slice(3).split('¬')[0]; continue; }
    const x = b.match(/SG÷([^¬]+)¬SH÷([^¬]*)¬SI÷([^¬]*)/);
    if (x && ad === 'Match') out.push(`  ${x[1]}: ${x[2]} - ${x[3]}`);
  }
  await new Promise(r => setTimeout(r, 500));
}
fs.mkdirSync('test_sonuc', { recursive: true }); fs.writeFileSync('test_sonuc/canli_stat.txt', out.join('\n')); console.log(out.join('\n'));
