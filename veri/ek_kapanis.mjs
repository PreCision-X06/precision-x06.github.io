// Elle istenen maçların kapanışı gruba (ek_kapanis.json: gün → ["Ev|Dep"]). Son 10 dakikada taze kapanış oranıyla, maç başına bir kez.
// Tablo, 1/2-2/1'i 6+ ile birlikte gösteren bürodan (sıra: Bet365, iddaa, Crown); hiçbiri göstermiyorsa Bet365. Diğerleri "destekliyor" diye yazılır.
import fs from 'node:fs';
import path from 'node:path';
const BU = path.dirname(new URL(import.meta.url).pathname), DK = 60e3;
const AD = { b: 'Bet365', i: 'iddaa', c: 'Crown' }, TUR = [['1/2', r => r[3] === '1/2'], ['2/1', r => r[3] === '2/1'], ['6+', r => r[4] === 1]];
const gecerli = (o, n) => Array.isArray(o) && o.length === n && o.every(x => +x > 1), f2 = o => o.map(x => (+x).toFixed(2)).join(' / ');
const say = t => Object.fromEntries(TUR.map(([a, f]) => [a, t.r.filter(f).length]));

export function mesaj(m, T, oran) {
  const K = ['b', 'i', 'c'].filter(k => T[k]), S = Object.fromEntries(K.map(k => [k, say(T[k])])), don = k => S[k]['1/2'] + S[k]['2/1'] > 0;
  const k = K.find(x => don(x) && S[x]['6+']) || K.find(don) || K[0], var_ = TUR.map(t => t[0]).filter(a => S[k][a]);
  const des = K.filter(x => x !== k).map(x => [AD[x], var_.filter(a => S[x][a])]).filter(x => x[1].length), o = oran[k];
  const yazi = [`🔒 KAPANIŞ · ${m.h} - ${m.a}`, `🕒 ${m.s} · ${m.l}`, `${AD[k]}: ${f2(o.o)}${o.au ? ` · 2.5 Ü/A ${f2(o.au)}` : ''}`,
    var_.length ? `🔥 Tabloda: ${var_.map(a => `${a} (${S[k][a]} maç)`).join(' · ')}` : 'Tabloda 1/2, 2/1 ya da 6+ yok',
    ...des.map(([a, v]) => `🤝 ${a} ${a === 'Bet365' ? 'de' : 'da'} gösteriyor: ${v.join(' · ')}`), '', '📊 PreCision-X'].join('\n');
  return { k, yazi, gorsel: { ...T[k], baslik: `Kapanış · ${AD[k]}`, mac: `${m.h} - ${m.a}`, alt: `${m.s} · ${m.l} · ${f2(o.o)}` } };
}

export async function ekKapanis(N, yaz, { dene = false } = {}) {
  let P = {}; try { P = JSON.parse(fs.readFileSync(path.join(BU, 'ek_kapanis.json'), 'utf8')); } catch { return; }
  const gun = new Date(N.simdi + 3 * 3600e3).toISOString().slice(0, 10), L = P[gun]; if (!L || !L.length || (!N.gonder && !dene)) return;
  const dF = path.join(yaz, 'kv', 'ek_kapanis.json'); let D = {};
  for (const f of [dF, path.join(N.kok, 'kv', 'ek_kapanis.json')]) try { D = JSON.parse(fs.readFileSync(f, 'utf8')); break; } catch {}
  const g = N.oku(`kv/gun_${gun}.json`), ib = N.oku('public/iddaa_bugun.json'); if (!g) return;
  const IM = ib ? ib.maclar || Object.values(ib).find(Array.isArray) || [] : [], is = [], M = [];
  for (const id of L) {
    const m = g.m[id], an = gun + '|' + id, kal = m ? m.ko - N.simdi : 0;
    if (!m || m.iptal || D[an]) continue;
    if (!dene && (kal > 10 * DK || kal < -2 * DK)) continue;
    if (!dene && kal > 5 * DK && m.ko - (m.fsGuZ || 0) > 10.6 * DK) continue; // son 10 dakikanın taze oranı gelsin
    const o = m.kp || m.gu, oran = gecerli(o, 3) ? { b: { o, au: [m.kpAU, m.guAU].find(x => gecerli(x, 2)) } } : {}, i = IM.find(x => String(x.iddaa || x.kod || '') === String(m.iddaa)) || IM.find(x => x.saat === m.s && (x.ev === m.h || x.dep === m.a));
    if (i && gecerli(i.kapanis, 3)) oran.i = { o: i.kapanis.map(Number), au: gecerli(i.kapanisAltUst, 2) ? i.kapanisAltUst : null };
    const c = m.cr && (m.cr.kp || m.cr.gu); if (gecerli(c, 3)) oran.c = { o: c, au: [m.cr.kpAU, m.cr.guAU].find(x => gecerli(x, 2)) };
    if (!Object.keys(oran).length) continue; // hiçbir büroda oran yok
    M.push({ m, an, oran }); for (const k of Object.keys(oran)) is.push({ id: an + '#' + k, kay: k, faz: 'kp', o: oran[k].o.map(Number), au: oran[k].au || null, gun });
  }
  if (!M.length) return;
  const T = await N.tablolar(is);
  for (const { m, an, oran } of M) {
    const t = Object.fromEntries(Object.keys(oran).map(k => [k, T[an + '#' + k]]).filter(x => x[1] && x[1].r.length >= 5)); if (!Object.keys(t).length) { console.error('ek kapanış: tablo yok'); continue; }
    const x = mesaj(m, t, oran);
    if (dene) { dene(x); continue; }
    const r = await N.gonder([x.gorsel], x.yazi); if (!r) continue;
    D[an] = { t: Date.now(), r }; fs.mkdirSync(path.dirname(dF), { recursive: true }); fs.writeFileSync(dF + '.yeni', JSON.stringify(D)); fs.renameSync(dF + '.yeni', dF); fs.writeFileSync('/tmp/px_sinyal', '1');
  }
  console.log('ek kapanış:', M.length, 'maç işlendi');
}
