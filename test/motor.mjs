// Seçki motoru (sunucu): sitenin kodunu (index.html) tarayıcısız çalıştırır; böylece Seçki karnesi sitedeki
// V3 Plus / v68 V3 / Chrono-X kuralıyla birebir aynı hesaplanır. Arşivler repo kökündeki şifreli dosyalardan, şifre PX_SIFRE sırrından.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.join(path.dirname(new URL(import.meta.url).pathname), '..');

export async function motorKur() {
  if (!process.env.PX_SIFRE) throw new Error('PX_SIFRE yok');
  const html = fs.readFileSync(path.join(KOK, process.env.HTML||'index.html'), 'utf8');
  const kod = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n;\n');
  const P = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === 'length' ? 0 : P, apply: () => P, construct: () => P, set: () => true });
  const el = () => new Proxy({ value: '', innerHTML: '', textContent: '', dataset: {}, classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
    addEventListener() {}, focus() {}, querySelector: () => null, querySelectorAll: () => [] }, { get: (o, k) => k in o ? o[k] : P, set: (o, k, v) => { o[k] = v; return true; } });
  const document = new Proxy({}, { get: (o, k) => k === 'querySelector' || k === 'getElementById' ? () => el() : k === 'querySelectorAll' ? () => [] : P });
  const yerel = async u => { const ad = String(u).split('?')[0].split('/').pop(), f = path.join(KOK, ad);
    if (/^https?:/.test(String(u)) || !fs.existsSync(f)) return new Response('', { status: 404 }); return new Response(fs.readFileSync(f)); };
  const ctx = { document, navigator: {}, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, sessionStorage: { getItem: () => null, setItem() {} },
    location: { reload() {}, search: '', hash: '', href: '', pathname: '/' }, history: P, alert() {}, confirm: () => false, Notification: P, Image: P, Audio: P,
    requestAnimationFrame: () => 0, matchMedia: () => ({ matches: false, addEventListener() {} }), getComputedStyle: () => P, Blob, Response, DecompressionStream, CompressionStream,
    TextDecoder, TextEncoder, crypto: globalThis.crypto, atob, btoa, URL, console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {},
    fetch: yerel, performance, structuredClone, Intl, AbortController, FileReader: P, HTMLElement: P, MutationObserver: P, IntersectionObserver: P, ResizeObserver: P, Worker: P,
    addEventListener() {}, removeEventListener() {}, dispatchEvent() {}, __sifre: process.env.PX_SIFRE };
  ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
  /*BUROYAMA*/ const kod2=kod.replace('return{D:D_,D2:D2_,','return{RAW:{A,S0,TEAM,tm0,n,fl,ia,ik,LIGAD,lg0},D:D_,D2:D2_,'); if(kod2===kod) throw new Error('yama');
  vm.createContext(ctx);
  vm.runInContext(kod2, ctx, { filename: 'index.js' });
  await vm.runInContext(`(async()=>{const c=await anahtarAc(__sifre);ANAHTAR=await crypto.subtle.importKey('raw',c,'AES-GCM',false,['decrypt']);D=await loadDB(DB,DN,N);AKTIF='b';KAYNAK='b'})()`, ctx);
  return { ctx, vm };
}
