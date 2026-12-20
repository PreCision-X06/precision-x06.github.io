// Önizleme sayfasının yeni kodlarını (V3 Plus, Klasik Analiz, Prx) gerçek arşivlerle, tarayıcısız çalıştırır.
// Şifre GitHub sırrından (PX_SIFRE) gelir; hiçbir veri yazılmaz, yalnız özet sonuç.
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(process.argv[2] || 'onizleme.html', 'utf8');
const kod = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n;\n');
const deger = { '#q25': '1.70 2.15', '#oaIlk': '1.50 4.20 6.00', '#oaSimdi': '1.42 4.50 7.00', '#q': '1.50 4.20 6.00', '#iy': '' };
const kayit = {};
const P = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === 'length' ? 0 : P, apply: () => P, construct: () => P, set: () => true });
const el = sel => { const t = { value: deger[sel] ?? '', innerHTML: '', textContent: '', checked: false, disabled: false, dataset: {},
  classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, addEventListener() {}, focus() {}, select() {}, scrollIntoView() {}, querySelector: () => null, querySelectorAll: () => [] };
  return kayit[sel] = kayit[sel] || new Proxy(t, { get: (o, k) => k in o ? o[k] : P, set: (o, k, v) => { o[k] = v; return true } }) };
const document = new Proxy({}, { get: (o, k) => k === 'querySelector' ? sel => el(sel) : k === 'querySelectorAll' ? () => [] : k === 'getElementById' ? id => el('#' + id) : P });
const dosyaFetch = async u => { const ad = String(u).split('?')[0].split('/').pop();
  if (/raw\.githubusercontent/.test(String(u)) && fs.existsSync('veri-dal/public/' + ad)) return new Response(fs.readFileSync('veri-dal/public/' + ad));
  if (/^https?:/.test(String(u)) || !fs.existsSync(ad)) return new Response('', { status: 404 });
  return new Response(fs.readFileSync(ad)) };
const ctx = { document, window: null, navigator: {}, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, sessionStorage: { getItem: () => null, setItem() {} },
  location: { reload() {}, search: '', hash: '', href: '' }, history: P, alert() {}, confirm: () => false, Notification: P, Image: P, Audio: P, requestAnimationFrame: () => 0,
  matchMedia: () => ({ matches: false, addEventListener() {} }), getComputedStyle: () => P, Blob, Response, DecompressionStream, CompressionStream, TextDecoder, TextEncoder, crypto: globalThis.crypto,
  atob, btoa, URL, console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, fetch: dosyaFetch, performance, structuredClone, Intl, AbortController, FileReader: P,
  HTMLElement: P, MutationObserver: P, IntersectionObserver: P, ResizeObserver: P, Worker: P, process: { env: { PX_SIFRE: process.env.PX_SIFRE } } };
ctx.require_fs = f => fs.readFileSync(f, 'utf8'); ctx.addEventListener = () => {}; ctx.removeEventListener = () => {}; ctx.dispatchEvent = () => {};
ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
vm.createContext(ctx);
process.on('unhandledRejection',e=>console.log('YAKALANMAYAN HATA:',e&&e.stack||e));process.on('uncaughtException',e=>console.log('YAKALANMAYAN HATA:',e&&e.stack||e));
vm.runInContext(kod, ctx, { filename: 'onizleme.js' });
const test = `(async()=>{const out=[];const ok=(ad,s)=>out.push((s?'✔ ':'✘ ')+ad);
  const cig=await anahtarAc(process.env.PX_SIFRE);ANAHTAR=await crypto.subtle.importKey('raw',cig,'AES-GCM',false,['decrypt']);
  try{await iceriGir(cig,false);await new Promise(r=>setTimeout(r,8000));ok('Giriş (iceriGir) hatasız',true)}catch(e){ok('Giriş HATASI: '+(e&&e.stack||e),false)}
  if(!D)D=await loadDB(DB,DN,N);out.push('D '+D.n);
  await v25Yukle();let say=0;for(let i=0;i<N;i++)if(V25.u[i]>100)say++;out.push('2.5 açılışı olan maç '+say);
  const L=lg25(D);let fin=0;for(let i=0;i<D.n;i++)if(L[i]===L[i])fin++;ok('lg25 sayısı tutarlı ('+fin+')',fin===say);
  for(const [t,au] of [[[1.50,4.20,6.00],[1.70,2.15]],[[1.50,4.20,6.00],[2.30,1.60]],[[2.40,3.20,3.00],[2.05,1.80]]]){
    const r3=v4Hesapla(D,...t),rp=v3PlusHesapla(D,...t,au);
    const f=r=>['ms1','ms25','kg','alti','t21','t12'].map(k=>k+' '+(r.oran[k]*100).toFixed(1)).join(' · ')+' · ne '+r.ne.toFixed(0);
    out.push('oran '+t+' 2.5 '+au);out.push('   V3      : '+f(r3));out.push('   V3 Plus : '+f(rp)+' · havuz '+rp.m);
    out.push('   V3 Plus ilk 3 ikiz: '+rp.liste.slice(0,3).map(i=>D.team[i]+' '+D.S[4*i+2]+'-'+D.S[4*i+3]).join(' | '));
    const h=v4Panel(D,t,'test',null,rp);ok('v4Panel V3 Plus html ('+h.length+')',h.length>1000);}
  // yüksek 2.5 Üst oranı (düşük gol beklentisi) daha az 2.5 Üst vermeli
  const a=v3PlusHesapla(D,1.5,4.2,6,[1.70,2.15]).oran.ms25,b=v3PlusHesapla(D,1.5,4.2,6,[2.30,1.60]).oran.ms25;ok('2.5 yönü doğru (düşük Üst oranı → daha çok 2.5 Üst: '+(a*100).toFixed(1)+' > '+(b*100).toFixed(1)+')',a>b);
  // tam akış: Açılış · V3 Plus
  MACLAR=[];SECKEY='';MODE=0;KAYNAK='b';AC_GORUS='p';await run();let o=document.querySelector('#out').innerHTML;
  ok('Açılış V3 Plus paneli',o.includes('V3 PLUS')&&!o.includes('gerekli'));
  AC_GORUS='b';await run();o=document.querySelector('#out').innerHTML;ok('Klasik Analiz paneli ('+o.length+')',o.length>1000&&!o.includes('Hata:'));
  AC_GORUS='h';await run();o=document.querySelector('#out').innerHTML;ok('V3 paneli',o.length>1000&&!o.includes('Hata:'));
  // lig filtresi + V3 Plus
  await ligYukle();const lk=[...ligSayim(D)].sort((x,y)=>y[1]-x[1])[0][0];const Y=altKume(D,lk);const rl=v3PlusHesapla(Y,1.5,4.2,6,[1.70,2.15]);
  ok('Lig alt kümesi ('+lk+', '+Y.n+' maç) V3 Plus havuz '+(rl&&rl.m),!!rl&&rl.m>50);
  // kapanış: Chrono-X yok, V3
  MODE=1;KP_GORUS='h';await run();o=document.querySelector('#out').innerHTML;ok('Kapanış V3 paneli',o.length>1000&&!o.includes('Hata:')&&!o.includes('Chrono'));
  // Oran Akışı: Panorama ve Prx
  MODE=3;OA_EL=true;OA_GORUS='p';await run();o=document.querySelector('#out').innerHTML;ok('Panorama paneli ('+o.length+')',o.includes('PANORAMA')&&!o.includes('Hata:'));
  const X=await oaYukle();let n25=0;for(let i=0;i<X.n;i++)if(X.L25[i]===X.L25[i])n25++;out.push('Oran Akışı arşivi '+X.n+' · 2.5 açılışlı '+n25);
  const rp0=oaHesapla(X,[1.5,4.2,6],[1.42,4.5,7]),rpx=oaHesapla(X,[1.5,4.2,6],[1.42,4.5,7],[1.7,2.15]);
  const f=r=>['ms1','ms25','kg','alti','t21'].map(k=>k+' '+(r.oran[k]*100).toFixed(1)).join(' · ');out.push('   Panorama: '+f(rp0));out.push('   Prx     : '+f(rpx));
  OA_GORUS='x';await run();o=document.querySelector('#out').innerHTML;ok('Prx paneli',o.includes('PRX')&&o.includes('🧬')&&!o.includes('Hata:')&&!o.includes('gerekli'));
  // Gol Motoru
  MODE=7;KAYNAK='b';SECKEY='';AC_GORUS='h';await run();o=document.querySelector('#out').innerHTML;
  ok('Gol Motoru paneli',o.includes('GOL MOTORU')&&o.includes('0-1 gol')&&o.includes('İY 1.5 Üst')&&!o.includes('Hata:'));
  const g=golDagilim(D,[1.5,4.2,6],[1.7,2.15]),vp=v3PlusHesapla(D,1.5,4.2,6,[1.7,2.15]);let u=0;for(let k=3;k<11;k++)u+=g.P.T[k];
  ok('Gol Motoru 2.5 Üst ile V3 Plus uyumlu ('+(u*100).toFixed(1)+' / '+(vp.oran.ms25*100).toFixed(1)+')',Math.abs(u-vp.oran.ms25)<0.02);
  const toplam=[...g.P.T].reduce((a,b)=>a+b,0);ok('Dağılım toplamı 1 ('+toplam.toFixed(4)+')',Math.abs(toplam-1)<1e-6);
  // gerçek bülten maçıyla (form dahil) panel
  try{const GG=JSON.parse(require_fs('veri-dal/public/gol_gun.json')).mac,B=JSON.parse(require_fs('veri-dal/public/bugun.json')).maclar;
    const mm=B.find(x=>GG[x.ev+'|'+x.dep]&&x.acilis&&x.acilisAltUst);
    if(mm){MACLAR=[{...mm,tarih:'2026-12-20'}];SECKEY=mkey(MACLAR[0]);document.querySelector('#q').value=mm.acilis.join(' ');document.querySelector('#q25').value=mm.acilisAltUst.join(' ');
      await run();o=document.querySelector('#out').innerHTML;ok('Gol Motoru gerçek maç + form ('+mm.ev+' - '+mm.dep+')',o.includes('GÜNCEL FORM · MS')&&!o.includes('Hata:'))}else out.push('form testi: uygun maç yok')}catch(e){out.push('form testi hatası '+e.message)}
  // hafif Seçki çekirdeği = tam çekirdek
  for(const[o,au]of[[[1.5,4.2,6],[1.7,2.15]],[[2.6,3.25,2.5],[1.95,1.85]],[[3.4,3.6,2.05],null]]){
    const h=seckiHizli(D,o,au),t=au?v3PlusHesapla(D,...o,au):v4Hesapla(D,...o);
    ok('seckiHizli = '+(au?'v3PlusHesapla':'v4Hesapla')+' ('+o+')',Math.abs(h.oran.alti-t.oran.alti)<1e-9&&Math.abs(h.oran.t21-t.oran.t21)<1e-9&&Math.abs(h.genel.alti-t.genel.alti)<1e-12)}
  // Seçki ve Radar: bugün eski kural, yarın (21.12) yeni kural (V3 Plus + Nesine süzgeci)
  try{MODE=4;KAYNAK='b';SECKEY='';RD_SEKME='secki';let t0=Date.now();await run();o=document.querySelector('#out').innerHTML;
    ok('Seçki bugün eski kural ('+((Date.now()-t0)/1000).toFixed(1)+' sn)',o.includes('GÜNÜN SEÇKİSİ')&&o.includes('Sadece Chrono-X')&&!o.includes('Hata:'));
    RD_SEKME='ms25';await run();const r0=document.querySelector('#out').innerHTML;
    GUNLER.b.bugun.tarih='2026-12-21';RD_SEKME='secki';t0=Date.now();await run();o=document.querySelector('#out').innerHTML;
    ok('Seçki yeni kural ('+((Date.now()-t0)/1000).toFixed(1)+' sn)',o.includes('V3 Plus')&&o.includes('Nesine')&&!o.includes('Hata:'));
    out.push('  Seçki satırları (yeni): '+(o.match(/<tr>/g)||[]).length+' · '+[...o.matchAll(/<b>([^<]{3,60} - [^<]{3,60})<\\/b>/g)].slice(0,8).map(x=>x[1]).join(' | '));
    RD_SEKME='ms25';await run();const r1=document.querySelector('#out').innerHTML;
    const kad=t=>(t.match(/\(K\)|Kadın|U19|U21/g)||[]).length;
    ok('Radar 2.5 Üst: yeni kuralda kadın/genç maçı yok (eski '+kad(r0)+' → yeni '+kad(r1)+')',kad(r1)===0);
    out.push('  Radar 2.5 Üst (yeni): '+[...r1.matchAll(/<b>([^<]{3,60} - [^<]{3,60})<\\/b>/g)].slice(0,10).map(x=>x[1]).join(' | '))}catch(e){ok('Seçki/Radar hatası '+(e.stack||e),false)}
  out.push('Örnek gol dağılımı (1.50 4.20 6.00 · 2.5 1.70/2.15): '+[...g.P.T].slice(0,7).map((v,k)=>k+':'+(v*100).toFixed(1)).join(' ')+' · İY0.5Ü '+((1-g.P.I[0])*100).toFixed(1));
  return out.join('\\n')})()`;
const sonuc = await vm.runInContext(test, ctx);
console.log(sonuc);
fs.mkdirSync('test_sonuc', { recursive: true }); fs.writeFileSync('test_sonuc/onizleme_test.txt', sonuc + '\n');
try { fs.writeFileSync('test_sonuc/gol_panel.html', kayit['#out'].innerHTML); } catch (e) { console.log('panel yazılamadı', e.message); }
if (sonuc.includes('✘')) process.exitCode = 1;
