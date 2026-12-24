// 🎄 Yılbaşı: 01.01.2027 11:00'e (İstanbul) kadar grup mesajlarının altına kutlama satırı; sonra kendiliğinden kapanır
const BIT = Date.parse('2027-01-01T11:00:00+03:00'), YIL = Date.parse('2027-01-01T00:00:00+03:00');
export const kutla = (s, t = Date.now()) => t < BIT && typeof s === 'string' ? s.replace(/📊 PreCision-X[^\n]*/, m => `${m}\n🎄 ${t < YIL ? 'Mutlu yıllar!' : 'Hoş geldin 2027!'}`).replace(/^✅ TUTTU/, '🎄 ✅ TUTTU') : s;
