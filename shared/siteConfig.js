// ================================================================
//  DO‘KON MA’LUMOTLARI — shu yerni o‘zgartiring (bitta joyda).
//  Сведения о магазине — меняйте здесь, всё остальное подтянется само:
//  подвал сайта, кнопки звонка, AI-консультант, страница доставки.
// ================================================================
export const SITE = {
  name: 'AVTOBREND',
  phone: '+998 90 914 14 41',            // asosiy telefon (ko‘rinadigan ko‘rinishda)
  phones: ['+998 90 914 14 41', '+998 93 599 99 12', '+998 77 401 03 30'], // barcha raqamlar (pastki qismda ko‘rinadi)
  address: {
    uz: 'Toshkent, Kichik Halqa yo‘li, 165',
    ru: 'Ташкент, Малая кольцевая дорога, 165',
    en: 'Tashkent, Kichik Halqa road, 165',
  },
  hours: { uz: 'Har kuni 9:00–21:00', ru: 'Ежедневно 9:00–21:00', en: 'Daily 9:00–21:00' },
  telegram: '',      // masalan: 'https://t.me/avtobrend'  (bo‘sh bo‘lsa — ko‘rsatilmaydi)
  instagram: 'https://www.instagram.com/avto_brend_777',
  bot: '',           // masalan: 'https://t.me/avtobrend_bot'
  email: '',         // masalan: 'info@avtobrend.uz'
  usdRateFallback: 11974, // agar Markaziy bank kursi olinmasa — shu kurs ishlatiladi
}

export const telHref = (p = SITE.phone) => 'tel:' + String(p).replace(/[^\d+]/g, '')
