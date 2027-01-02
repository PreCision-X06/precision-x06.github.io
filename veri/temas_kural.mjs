// 🧵 Fikstür teması yöntemleri (RiskBudur panelindeki yöntemlerin bizim verimize uyarlanmış hali) + "önündeki takımın izi".
// Maç: [gün, lig, ev, dep, iyEv, iyDep, msEv, msDep]  (gün = 1970'ten beri gün, takım = "ülke|ad"). Sürpriz = 1/2, 2/1 ya da 6+ gol.
export const YONTEM = {
  FS: ['Fikstür Şikesi (Full Eşleşme)', 'iki takım da geçen sezon ligin aynı haftasında sürpriz yaptı'],
  HT: ['Hafta Tekerrürü', 'takım, ligin aynı haftasında en az 2 geçmiş sezonda sürpriz yaptı'],
  TT: ['Tarih Tekerrürü', 'takım geçen yıl aynı gün sürpriz yaptı'],
  OK: ['Ortak Takım Kümesi', 'son 6 maçta en az 4 ortak rakip, en az biriyle sürpriz var'],
  RZ: ['Rakip Öncesi Zinciri', 'son rakibi bir sonraki maçında sürpriz yaptı'],
  UC: ['Üçgen A→B→C→A', 'ikisi de yakında aynı takımla sürprizli maç oynadı'],
  RS: ['Rakip Sürpriz', 'aralarındaki son maç sürpriz bitti'],
  SF: ['Sezonlar Arası Fikstür Zinciri', 'aynı rakip sırası geçmiş sezonda da oldu ve o maç sürprizdi'],
  FT: ['Fikstür Teması', 'iki takımın da son rakibi o maça sürprizden gelmişti'],
  IS: ['İç Saha / Deplasman Sırası', 'ligdeki aynı sıradaki iç saha / deplasman maçı en az 2 sezonda sürprizdi'],
  SH: ['Skor Hafızası', 'son rakibiyle aynı skoru geçmişte de aldı, ardından sürpriz gelmişti'],
  U3: ['3-3 Zinciri', 'son maçı 3-3 bitti'],
  I2: ['2-2 / 4-1 Takibi', 'son iki maçı 2-2 ve 4-1'],
};
const sg = (a, b) => Math.sign(a - b);
export const donus = m => sg(m[4], m[5]) * sg(m[6], m[7]) === -1, alti = m => m[6] + m[7] >= 6, sur = m => donus(m) || alti(m);
const ACIK = 250;
// uzun ara tek başına yeni sezon değildir (kış arası): sezon başı 270 günden eski olmalı ya da ara yaz aylarına denk gelmeli
const yeniSezon = (s, g) => { const f = g - s.son; if (f <= 45) return false; if (!s.L.length || g - s.L.at(-1).b > 270) return true; const ay = new Date(g * 864e5).getUTCMonth() + 1; return f > 55 && ay >= 6 && ay <= 9; };
export class Temas {
  constructor() { this.T = new Map(); this.S = new Map(); }
  liste(t) { return this.T.get(t) || []; }
  // sezon içi lig sırası
  sezon(t, lig) { const k = t + '#' + lig; let s = this.S.get(k); if (!s) this.S.set(k, s = { L: [], son: -1e9 }); return s; }
  ekle(m) {
    for (const [t, ev] of [[m[2], 1], [m[3], 0]]) {
      let L = this.T.get(t); if (!L) this.T.set(t, L = []); L.push(m); if (L.length > 260) L.splice(0, 40);
      if (m[1]) { const s = this.sezon(t, m[1]); if (yeniSezon(s, m[0])) s.L.push({ b: m[0], a: [], e: [], d: [] }); s.son = m[0]; const q = s.L.at(-1); q.a.push(m); (ev ? q.e : q.d).push(m); if (s.L.length > 6) s.L.shift(); }
    }
  }
  // maç öncesi: g günü, lig, ev, dep -> { y: [[kod, açıklama]], iz }
  bak(g, lig, h, a) {
    const y = [], ek = (k, d) => { if (!y.some(x => x[0] === k && x[1] === d)) y.push([k, d]); }, ad = t => t.split('|').slice(1).join('|');
    const rk = (m, t) => m[2] === t ? m[3] : m[2], yaz = m => `${ad(m[2])} ${m[6]}-${m[7]} ${ad(m[3])}${donus(m) ? (sg(m[4], m[5]) > 0 ? ' (1/2)' : ' (2/1)') : alti(m) ? ' (6+)' : ''}`;
    const tr = n => new Date(n * 864e5).toISOString().slice(0, 10).split('-').reverse().join('.');
    const A = this.liste(h).filter(m => m[0] < g), B = this.liste(a).filter(m => m[0] < g), a8 = A.filter(m => g - m[0] <= ACIK).slice(-8), b8 = B.filter(m => g - m[0] <= ACIK).slice(-8);
    const C = [[h, a, A, a8, 1], [a, h, B, b8, 0]]; let fs = [], ft = [];
    for (const [t, o, L, k8, ev] of C) {
      // lig haftası
      if (lig) { const s = this.S.get(t + '#' + lig); if (s && s.L.length) {
        const yeni = yeniSezon(s, g), n = yeni ? 0 : s.L.at(-1).a.length, ne = yeni ? 0 : (ev ? s.L.at(-1).e : s.L.at(-1).d).length, gec = (yeni ? s.L : s.L.slice(0, -1)).filter(q => q.a.length >= 16);
        const H = gec.map(q => q.a[n]).filter(m => m && sur(m)), I = gec.map(q => (ev ? q.e : q.d)[ne]).filter(m => m && sur(m)), son = gec.at(-1)?.a[n];
        if (H.length >= 2) ek('HT', `${ad(t)} · ${n + 1}. hafta: ${H.map(yaz).join(' ve ')}`);
        if (I.length >= 2) ek('IS', `${ad(t)} · ${ne + 1}. ${ev ? 'iç saha' : 'deplasman'}: ${I.map(yaz).join(' ve ')}`);
        if (son && sur(son)) fs.push(`${ad(t)} ${n + 1}. hafta: ${yaz(son)}`);
      } }
      const ty = L.find(m => { const f = g - m[0]; return f >= 364 && f <= 366 && sur(m); }); if (ty) ek('TT', `${tr(ty[0])}: ${yaz(ty)}`);
      const s1 = k8.at(-1); if (!s1 || g - s1[0] > 60) continue;
      const r = rk(s1, t), R = this.liste(r), i = R.lastIndexOf(s1);
      const sn = i >= 0 ? R[i + 1] : null, on = i > 0 ? R[i - 1] : null;
      if (sn && sn[0] < g && sur(sn) && rk(sn, r) !== o) ek('RZ', `${ad(t)} → ${ad(r)} ile oynadı; ardından ${yaz(sn)}`);
      if (on && s1[0] - on[0] <= 60 && sur(on)) ft.push(`${ad(r)}: ${yaz(on)}`);
      const sk = m => [m[6], m[7]].sort().join('-');
      if (sk(s1) === '3-3') ek('U3', yaz(s1));
      const s2 = k8.at(-2); if (s2 && ((sk(s1) === '2-2' && sk(s2) === '1-4') || (sk(s1) === '1-4' && sk(s2) === '2-2'))) ek('I2', `${yaz(s2)}, ${yaz(s1)}`);
      // sezonlar arası aynı rakip sırası / skor hafızası
      const gs = (m, t) => m[2] === t ? m[6] + '-' + m[7] : m[7] + '-' + m[6];
      for (let z = L.length - 1; z >= 1; z--) { const m = L[z]; if (g - m[0] < ACIK) continue; if (g - m[0] > 1300) break;
        if (sur(m) && rk(L[z - 1], t) === r) {
          if (s2 && z >= 2 && rk(m, t) === o && rk(L[z - 2], t) === rk(s2, t)) ek('SF', `${ad(t)}, ${tr(m[0])}: ${yaz(m)}`);
          if (gs(L[z - 1], t) === gs(s1, t) && m[0] - L[z - 1][0] <= 30) ek('SH', `${ad(t)} ${gs(s1, t)} ${ad(r)}; geçmişte de öyleydi, sonra ${yaz(m)}`);
        } }
    }
    if (fs.length === 2) ek('FS', fs.join(' · ')); if (ft.length === 2) ek('FT', ft.join(' · '));
    const ra = a8.slice(-6), rb = b8.slice(-6), oa = new Set(ra.map(m => rk(m, h))), or = [...new Set(rb.map(m => rk(m, a)))].filter(x => oa.has(x));
    if (or.length >= 4) { const v = [...ra.filter(m => or.includes(rk(m, h))), ...rb.filter(m => or.includes(rk(m, a)))].find(sur); if (v) ek('OK', `${or.length} ortak: ${or.map(ad).join(', ')} · ${yaz(v)}`); }
    for (const m of a8.slice(-5)) if (sur(m)) { const n = b8.slice(-5).find(q => rk(q, a) === rk(m, h) && sur(q)); if (n) { ek('UC', `${yaz(m)} · ${yaz(n)}`); break; } }
    const arl = A.filter(m => rk(m, h) === a && g - m[0] <= 800).at(-1); if (arl && sur(arl)) ek('RS', `${tr(arl[0])}: ${yaz(arl)}`);
    // 👣 önündeki takımın izi: t, başka bir takımın (x) rakip sırasını bir maç geriden izliyor ve x bu rakiple 6+ oynadı
    let iz = null;
    for (const [t, , , k8, ] of C) { const o = t === h ? a : h, q = (t === h ? b8 : a8).at(-1); if (!q || g - q[0] > 60 || !alti(q)) continue;
      const x = rk(q, o); if (x === t) continue; const X = this.liste(x).filter(m => m[0] < q[0]).slice(-3), K = k8.slice(-3); if (X.length < 3 || K.length < 3) continue;
      const u = K.filter((m, i) => rk(m, t) === rk(X[i], x)).length; if (u >= 2) iz = { t: ad(t), x: ad(x), m: yaz(q), u }; }
    return { y, iz };
  }
}
