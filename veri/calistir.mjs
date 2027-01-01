// PreCision-X06 veri calistirici
// GitHub Actions çalıştırıcısı: worker.js mantığını dosya tabanlı depo ile çalıştırır,
// sitenin okuyacağı public/*.json ve CSV dosyalarını üretir.
// Kullanım: node veri/calistir.mjs <veri-dalı-klasörü>
import fs from 'node:fs';
import path from 'node:path';
import worker from './worker.js';
import { iddaaCalis } from './iddaa.mjs';
import { mackolikCalis } from './mackolik.mjs';
import { flashCalis } from './flash.mjs';
import { titanCalis } from './titan.mjs';
import { canliCalis } from './canli.mjs';
import { basketCalis } from './basket.mjs';
import { basket365Calis } from './basket365.mjs';
import { iymsCalis, pazarCalis } from './iyms.mjs';
import { rotaCalis, rotaHavuz } from './rota.mjs';
import { tumCalis } from './tum_oran.mjs';

const kok = path.resolve(process.argv[2] || 'veri-dal');
const kvDir = path.join(kok, 'kv'), pubDir = path.join(kok, 'public');
fs.mkdirSync(kvDir, { recursive: true }); fs.mkdirSync(pubDir, { recursive: true });
const dosya = k => path.join(kvDir, k.replace(/[^A-Za-z0-9._-]/g, '_') + '.json');

const env = {
  CS_KEY1: process.env.CS_KEY1, CS_KEY2: process.env.CS_KEY2, CS_KEY3: process.env.CS_KEY3, CS_KEY4: process.env.CS_KEY4,
  BUTCE: process.env.BUTCE || 300, BEKLEME_MAX: process.env.BEKLEME_MAX || 600,
  PX: {
    get: async k => { try { return fs.readFileSync(dosya(k), 'utf8'); } catch { return null; } },
    put: async (k, v) => { fs.writeFileSync(dosya(k), v); },
  },
};
globalThis.caches = { default: { match: async () => null, put: async () => {} } };

// CS_KAPALI=1 ise CortenScore'a hiç istek atılmaz (anahtarlar 401 — 17.12.2026'da durduruldu).
// Mevcut arşiv/gün dosyaları yine yayınlanır, iddaa (Maçkolik) çalışmaya devam eder.
const csKapali = String(process.env.CS_KAPALI || '') === '1';
const sonuc = csKapali ? { kapali: 'CortenScore veri çekme kapalı (CS_KAPALI=1)' } : await worker._test.calis(env);
console.log('çalışma:', JSON.stringify(sonuc));

// CortenScore kapalıyken Bet365 maç listesi + skorlar Maçkolik'ten (oransız)
if (csKapali) { try { console.log('maçkolik:', JSON.stringify(await mackolikCalis(kok))); } catch (e) { console.error('maçkolik hatası', e); } }
// Bet365 açılış + kapanış (1X2, 2.5/3.5 Alt-Üst, KG) Flashscore'dan otomatik; AiScore elle girişi öncelikli
if (csKapali) { try { console.log('flashscore:', JSON.stringify(await flashCalis(kok))); } catch (e) { console.error('flashscore hatası', e); } }
// Pinnacle + Crown (Titan007)
if (csKapali) { try { console.log('titan:', JSON.stringify(await titanCalis(kok))); } catch (e) { console.error('titan hatası', e); } }

// Siteye açık dosyalar
const uc = async p => (await worker.fetch(new Request('https://yerel' + p), env, { waitUntil() {} })).text();
const T = worker._test, simdi = Date.now();
fs.writeFileSync(path.join(pubDir, 'bugun.json'), await uc('/bugun'));
fs.writeFileSync(path.join(pubDir, 'dun.json'), await uc('/bugun?tarih=' + T.istTarih(simdi - 864e5)));
fs.writeFileSync(path.join(pubDir, 'yarin.json'), await uc('/bugun?tarih=' + T.istTarih(simdi + 864e5))); // site 23:00'ten sonra yarının bültenini gösterir
// Arşiv her gün yalnız 00:00 – 07:00 (İstanbul) yayınlanır: önceki günün maçları gece eklenir, 07:00'den sonra
// sitedeki arşiv gün boyu sabit kalır (sabah ve akşam analizi aynı sonucu versin).
const arsivIzin = new Date(simdi + 3 * 3600e3).getUTCHours() < 7;
if (arsivIzin || !fs.existsSync(path.join(pubDir, 'arsiv.json'))) {
  fs.writeFileSync(path.join(pubDir, 'arsiv.json'), await uc('/arsiv'));
  for (const tur of ['acilis', 'kapanis', 'tam']) fs.writeFileSync(path.join(pubDir, `arsiv_${tur}.csv`), await uc('/arsiv.csv?tur=' + tur));
}
fs.writeFileSync(path.join(pubDir, 'durum.json'), await uc('/durum'));

// İddaa (Maçkolik)
try { console.log('iddaa:', JSON.stringify(await iddaaCalis(kok))); } catch (e) { console.error('iddaa hatası', e); }
// 🧭 Rota: ara oranlar (açılıştan kapanışa her değişim) kv/rota_<tarih>.json dosyasında birikir; ek istek yok
try { console.log('rota:', JSON.stringify(rotaCalis(kok))); } catch (e) { console.error('rota hatası', e); }
try { console.log('rota havuzu:', JSON.stringify(rotaHavuz(kok))); } catch (e) { console.error('rota havuzu hatası', e); }
try { console.log('basketbol:', JSON.stringify(await basketCalis(kok, globalThis.PX_NESINE))); } catch (e) { console.error('basketbol hatası', e); }
try { console.log('basketbol bet365:', JSON.stringify(await basket365Calis(kok))); } catch (e) { console.error('basketbol bet365 hatası', e); }
try { console.log('iy/ms oran arşivi:', JSON.stringify(iymsCalis(kok, globalThis.PX_NESINE))); } catch (e) { console.error('iy/ms arşiv hatası', e); }
if (globalThis.PX_NESINE) try { console.log('bütün pazarlar:', JSON.stringify(tumCalis(kok, globalThis.PX_NESINE))); } catch (e) { console.error('bütün pazarlar hatası', e); }
try { console.log('sürpriz pazarları:', JSON.stringify(pazarCalis(kok, globalThis.PX_NESINE))); } catch (e) { console.error('sürpriz pazarı hatası', e); }
// Canlı istatistik kaydı + gol sinyali: veri.yml'de ayrı ve hızlı döngüde (canli_tur.mjs) çalışır; CANLI_AYRI=1 değilse burada
if (process.env.CANLI_AYRI !== '1') { try { console.log('canlı kayıt:', JSON.stringify(await canliCalis(kok))); } catch (e) { console.error('canlı kayıt hatası', e); } }

// Maça 12 dk'dan az kalan (kilitlenmemiş) maç varsa döngü 1 dk'da bir döner (son 10 dk kontrolü hızlı yayınlansın)
try { const b = JSON.parse(fs.readFileSync(path.join(pubDir, 'bugun.json'), 'utf8')); const g = JSON.parse(fs.readFileSync(path.join(kvDir, 'gun_' + T.istTarih(simdi) + '.json'), 'utf8'));
  const yakin = Object.values(g.m || {}).some(m => !m.iptal && !m.kilit && m.ko > simdi && m.ko - simdi <= 12 * 60e3);
  if (yakin) fs.writeFileSync('/tmp/px_yakin', '1'); else fs.rmSync('/tmp/px_yakin', { force: true }); } catch { fs.rmSync('/tmp/px_yakin', { force: true }); }

// 40 günden eski gün dosyalarını temizle
const sinir = T.istTarih(simdi - 40 * 864e5);
for (const f of fs.readdirSync(kvDir)) { const m = f.match(/^(?:iddaa_gun_|gun_|mk_skor_)(\d{4}-\d{2}-\d{2})\.json$/); if (m && m[1] < sinir) fs.unlinkSync(path.join(kvDir, f)); }
if (sonuc && sonuc.hata) { console.error(sonuc.hata); process.exitCode = 1; }
