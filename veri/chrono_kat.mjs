// Chrono-X Seçki katları (sitedeki kodla): girdi {ac:[[o1,ox,o2]...], kp:[...]} → {ac:[[alti,t21,t12]...], kp:[...], esik}
import fs from 'node:fs';
const [, , gir, cik] = process.argv;
const s = fs.readFileSync('index.html', 'utf8');
const i = s.indexOf('const CHRONO='), j = s.indexOf('/* ---------- 🎯 Reversal v2', i), k = s.indexOf('const SECKI_ESIK='), l = s.indexOf(';', k);
const C = new Function(s.slice(i, j) + '\n' + s.slice(k, l + 1) + '\nreturn {chronoHesapla, CHRONO, SECKI_ESIK};')();
const B = C.CHRONO.base, G = JSON.parse(fs.readFileSync(gir, 'utf8'));
const kat = (o, kap) => { const r = C.chronoHesapla(o, kap), b6 = kap ? C.CHRONO.baseK6 : B['6']; return [r.kal.alti / b6, r.kal.t21 / B['21'], r.m.t12 / B['12']].map(x => +x.toFixed(5)); };
fs.writeFileSync(cik, JSON.stringify({ ac: G.ac.map(o => kat(o, false)), kp: G.kp.map(o => kat(o, true)), esik: C.SECKI_ESIK }));
console.log('chrono kat', G.ac.length);
