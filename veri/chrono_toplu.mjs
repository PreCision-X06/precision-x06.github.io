// Chrono-X modelini (index.html'deki kodun birebir aynısı) toplu çalıştırır.
// Girdi: JSON [[o1,ox,o2],...]  Çıktı: her maç için [t21,t12,alti,ms25,kg,iy15,iyKume, HF(9), MS skor(50), İY skor(17)]
import fs from 'node:fs';
import vm from 'node:vm';
const [, , girdi, cikti, html = 'index.html'] = process.argv;
const src = fs.readFileSync(html, 'utf8');
const a = src.indexOf('const CHRONO='), b = src.indexOf('// Chrono-X ikizleri');
if (a < 0 || b < 0) throw new Error('Chrono-X kodu bulunamadı');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(src.slice(a, b) + '\nglobalThis.chronoHesapla=chronoHesapla;globalThis.CXK=CX.K;', ctx);
const O = JSON.parse(fs.readFileSync(girdi, 'utf8')), K = ctx.CXK, out = [];
for (const o of O) {
  const r = ctx.chronoHesapla(o, false);
  const PH = new Float64Array(K * K), PF = new Float64Array(K * K);
  for (const [s, v] of r.iy) { const [i, j] = s.split('-').map(Number); PH[i * K + j] = v; }
  for (const [s, v] of r.ms) { const [i, j] = s.split('-').map(Number); PF[i * K + j] = v; }
  const kume = PH[2 * K + 1] + PH[1 * K + 2] + PH[2 * K + 2];
  const hf = new Array(9).fill(0); // sıra: (iy+1)*3+(ms+1), iy/ms: -1 dep, 0 X, 1 ev; HF: c*3+f, c/f: 0 ev, 1 X, 2 dep
  for (let c = 0; c < 3; c++) for (let f = 0; f < 3; f++) hf[(2 - c) * 3 + (2 - f)] = r.HF[c * 3 + f];
  const ms = new Array(50).fill(0), iy = new Array(17).fill(0);
  for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) {
    ms[i <= 6 && j <= 6 ? i * 7 + j : 49] += PF[i * K + j];
    iy[i <= 3 && j <= 3 ? i * 4 + j : 16] += PH[i * K + j];
  }
  out.push([r.kal.t21, r.m.t12, r.kal.alti, r.m.ms25, r.m.kg, r.m.iy15, kume, ...hf, ...ms, ...iy].map(x => +x.toFixed(7)));
}
fs.writeFileSync(cikti, JSON.stringify(out));
console.log('chrono', out.length);
