// 🚨 Canlı gol botunun izlediği "önemli maçlar" (iddaa bülteni lig adına göre)
// Kapsam (21.12.2026): Avrupa (UEFA) ülkelerinin 1. ve 2. ligleri + bu ülkelerin kupaları + UEFA kulüp turnuvaları.
// Kadın / genç (U19, U21, U23, Primavera...) / özel bahis ligleri dışarıda.
// Lig eklemek: EKLE listesine bültendeki tam adı yaz. Çıkarmak: CIKAR listesine yaz.
export const EKLE = ['İngiltere - 1. Lig'];
export const CIKAR = [];
// Tek maç eklemek (ligi kapsamda olmasa da): bültendeki maç kodu
export const EKLE_MAC = ['3466183', '3466188', '3466178', '3466193']; // 23.12.2026 Japonya İmparatorluk Kupası
export const onemliMac = m => onemliMi(m.lig) || EKLE_MAC.includes(String(m.kod));

const ULKE = ['Almanya', 'Andorra', 'Arnavutluk', 'Avusturya', 'Azerbaycan', 'Belarus', 'Beyaz Rusya', 'Belçika', 'Bosna Hersek', 'Bosna-Hersek', 'Bulgaristan',
  'Cebelitarık', 'Çek Cumhuriyeti', 'Çekya', 'Danimarka', 'Ermenistan', 'Estonya', 'Faroe Adaları', 'Finlandiya', 'Fransa', 'Galler', 'Gürcistan', 'Hollanda',
  'Hırvatistan', 'İngiltere', 'İrlanda', 'İrlanda Cumhuriyeti', 'Kuzey İrlanda', 'İskoçya', 'İspanya', 'İsrail', 'İsveç', 'İsviçre', 'İtalya', 'İzlanda',
  'Karadağ', 'Kazakistan', 'Kosova', 'Kıbrıs', 'Letonya', 'Lihtenştayn', 'Litvanya', 'Lüksemburg', 'Macaristan', 'Makedonya', 'Kuzey Makedonya', 'Malta',
  'Moldova', 'Norveç', 'Polonya', 'Portekiz', 'Romanya', 'Rusya', 'San Marino', 'Sırbistan', 'Slovakya', 'Slovenya', 'Türkiye', 'Ukrayna', 'Yunanistan'];
// "1. Lig" adının en üst lig olduğu ülkeler: burada "2. Lig" de 2. seviyedir
const BIR_LIG_UST = ['Romanya', 'Makedonya', 'Kuzey Makedonya', 'Karadağ', 'Slovenya', 'Kıbrıs', 'Bulgaristan', 'Litvanya', 'Bosna Hersek', 'Bosna-Hersek'];
// "2. Lig" adının 2. seviye olduğu diğer ülkeler
const IKI_LIG_IKINCI = ['İspanya', 'Portekiz', 'Hollanda', 'Slovakya', 'Avusturya', ...BIR_LIG_UST];
// numaralı liglerin 3.–4. seviye olduğu ülkeler (İngiltere League One/Two, İskoçya League One/Two)
const NUMARASIZ = ['İngiltere', 'İskoçya'];

const DISLA = /Kad[ıi]n|U ?1\d|U ?2\d|Gen[çc]|Primavera|Revelacao|Next Gen|Haftal[ıi]k|B[öo]lgesel|Feeder|Ulusal Lig|Trophy|Premier Lig 2|Premier Lig Kupas|Kraliçe|Profesyonel Geli|Rezerv|Amat[öo]r|Play-?off|Bahar/i;
const UST = /S[üu]per ?Lig|Superliga|Superleague|Premier Lig|Premiership|Premier Division|Ekstraklasa|Eredivisie|Eerste Divisie|Bundesliga|Serie [AB]\b|La Liga|Ligue [12]\b|Primeira Liga|Liga Portugal|Eliteserien|OBOS|1\. Divisjon|Allsvenskan|Superettan|Veikkausliiga|Ykk[öo]nen|Championship|NB I|HNL|Challenge Lig|Czech Liga|FNL|Erovnuli|Parva|Virsliga|A Lyga|Meistriliiga|Besta|Urvalsdeild|Divizia|Prva|Ligat|Leumit|Superlig/i;

function ayir(lig) {
  let s = String(lig || '').replace(/\s+/g, ' ').trim();
  s = s.replace(/^G[üu]ney - K[ıi]br[ıi]s/, 'Kıbrıs -');
  const i = s.indexOf(' - '); if (i < 0) return [s, ''];
  return [s.slice(0, i).trim(), s.slice(i + 3).trim()];
}

export function onemliMi(lig) {
  if (!lig) return false;
  const tam = String(lig).replace(/\s+/g, ' ').trim();
  if (CIKAR.includes(tam)) return false;
  if (EKLE.includes(tam)) return true;
  if (DISLA.test(tam)) return false;
  const [ulke, ad] = ayir(tam);
  // UEFA kulüp turnuvaları
  if (/^(Avrupa|UEFA)$/i.test(ulke)) return /Şampiyonlar Ligi|Avrupa Ligi|Konferans Ligi|Süper Kupa/i.test(ad);
  if (!ULKE.includes(ulke)) return false;
  // kupalar (lig kupası, kral kupası, süper kupa dahil)
  if (/Kupa/i.test(ad)) return true;
  // İngiltere / İskoçya: yalnız ilk iki lig (numaralı ligler ve "… Premier Ligi" adlı alt ligler 3. seviye ve aşağısı)
  if (NUMARASIZ.includes(ulke)) return /^(Premier Lig|Premiership|Championship)$/i.test(ad);
  if (UST.test(ad)) return true;
  if (/(^|\s)1\. ?Lig/i.test(ad)) return true;
  if (/(^|\s)2\. ?Lig(?! B)/i.test(ad)) return IKI_LIG_IKINCI.includes(ulke);
  return false;
}
