// ================================================================
//  DO‘KON MA’LUMOTLARI — shu yerni o‘zgartiring (bitta joyda).
//  Сведения о магазине — меняйте здесь, всё остальное подтянется само:
//  подвал сайта, кнопки звонка, AI-консультант, страница доставки.
// ================================================================
export const SITE = {
  name: 'AVTOBREND',
  phone: '+998 71 200 00 00',            // asosiy telefon (ko‘rinadigan ko‘rinishda)
  address: {
    uz: 'Toshkent, Mustaqillik shourumi',
    ru: 'Ташкент, шоурум на Мустакиллик',
    en: 'Tashkent, Mustaqillik showroom',
  },
  hours: { uz: 'Har kuni 9:00–21:00', ru: 'Ежедневно 9:00–21:00', en: 'Daily 9:00–21:00' },
  telegram: '',      // masalan: 'https://t.me/avtobrend'  (bo‘sh bo‘lsa — ko‘rsatilmaydi)
  instagram: '',     // masalan: 'https://instagram.com/avtobrend'
  bot: '',           // masalan: 'https://t.me/avtobrend_bot'
  email: '',         // masalan: 'info@avtobrend.uz'
  usdRateFallback: 11974, // agar Markaziy bank kursi olinmasa — shu kurs ishlatiladi
}

export const telHref = (p = SITE.phone) => 'tel:' + String(p).replace(/[^\d+]/g, '')
