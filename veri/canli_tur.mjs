// Canlı gol botunun tek turu. veri.yml arka planda ~30 sn'de bir çağırır, ana veri döngüsünü beklemez.
// Kullanım: node veri/canli_tur.mjs <veri-dalı> <yazma klasörü>
import { canliCalis } from './canli.mjs';
try {
  const o = await canliCalis(process.argv[2], process.argv[3]);
  if (!o.atlandi && o.aday) console.log('canlı:', JSON.stringify(o));
} catch (e) { console.error('canlı tur hatası', e.message); }
