// Geçici teşhis: Nesine herkese açık iddaa bültenine GitHub sunucusundan erişim testi (kullanıcı onaylı, 19.12.2026)
const URL_ = 'https://cdnbulten.nesine.com/api/bulten/getprebultenfull';
try {
  const r = await fetch(URL_, { headers: { 'user-agent': 'PreCision-X veri (github actions)', accept: 'application/json' } });
  const t = await r.text();
  console.log(`HTTP ${r.status} · ${t.length} bayt · ${r.headers.get('content-type')}`);
  let j; try { j = JSON.parse(t); } catch { console.log('JSON değil:', t.slice(0, 300)); process.exit(0); }
  console.log('üst anahtarlar:', Object.keys(j));
  const ev = j?.sg?.EA || [];
  console.log('futbol etkinliği:', ev.length);
  for (const e of ev.slice(0, 3)) console.log(JSON.stringify(e).slice(0, 1500));
} catch (e) { console.log('HATA', e.message); }
