import { tgLang } from './telegram'
import { createContext, useContext, useEffect, useState } from 'react'

// Все тексты сайта на трёх языках. Добавить фразу = добавить ключ во все три блока.
const DICT = {
  ru: {
    langName: 'Русский',
    gateTitle: 'Выберите язык',
    gateSub: 'Tilni tanlang · Choose your language',
    nav: { home: 'Главная', catalog: 'Каталог', delivery: 'Доставка', compare: 'Сравнение', fav: 'Избранное', add: 'Добавить авто' },
    hero: {
      kicker: 'Автомобили Узбекистана · с доставкой',
      t1: 'Машина',
      t2: 'приедет',
      t3: 'к вашему дому',
      sub: 'Выберите авто, отметьте точку на карте — и мы привезём его на эвакуаторе и поставим ровно там, где вы сказали.',
      cta: 'Смотреть каталог',
      cta2: 'Как работает доставка',
      search: 'Марка, модель…',
      stat1: 'авто в каталоге',
      stat2: 'регионов доставки',
      stat3: 'дней на возврат',
    },
    sec: {
      catalog: 'Каталог',
      catalogSub: 'Все машины проверены по 120 пунктам и готовы к выезду',
      how: 'Доставка к дому',
      howSub: 'Четыре шага — и машина стоит у вашего подъезда',
      calc: 'Калькулятор рассрочки',
      calcSub: 'Посчитайте платёж до визита в салон',
      faq: 'Частые вопросы',
      reviews: 'Отзывы',
    },
    how: [
      ['Выберите авто', 'В каталоге или через поиск'],
      ['Отметьте точку', 'Ставите метку на карте — где припарковать машину'],
      ['Выберите время', 'Удобный день и часовой интервал'],
      ['Следите онлайн', 'Видите эвакуатор на карте до самой парковки'],
    ],
    filters: { all: 'Все', sedan: 'Седан', hatchback: 'Хэтчбек', suv: 'Кроссовер', coupe: 'Купе', sort: 'Сортировка', cheap: 'Сначала дешевле', exp: 'Сначала дороже', new: 'Сначала новее', nothing: 'Ничего не найдено' },
    car: {
      stock: 'В наличии', year: 'Год', mileage: 'Пробег', km: 'км', engine: 'Двигатель', hp: 'л.с.', fuel: 'Топливо', gear: 'КПП', body: 'Кузов', color: 'Цвет',
      petrol: 'Бензин', gas: 'Метан/бензин', diesel: 'Дизель', electric: 'Электро', auto: 'Автомат', manual: 'Механика',
      sedan: 'Седан', hatchback: 'Хэтчбек', suv: 'Кроссовер', coupe: 'Купе',
      black: 'Чёрный', white: 'Белый', silver: 'Серебро', red: 'Красный', blue: 'Синий', green: 'Зелёный',
      buy: 'Купить с доставкой', details: 'Подробнее', edit: 'Изменить', del: 'Удалить', compare: 'Сравнить', inCompare: 'В сравнении', confirmDel: 'Удалить машину из каталога?', back: '← Назад в каталог', perMonth: 'в месяц от',
    },
    calc: { price: 'Цена авто', down: 'Первый взнос', term: 'Срок', months: 'мес.', rate: 'Ставка', monthly: 'Ежемесячный платёж', total: 'Переплата', note: 'Расчёт справочный, точные условия — у банка-партнёра.' },
    del: {
      title: 'Доставка к дому',
      step1: 'Где поставить машину?',
      step1hint: 'Нажмите на карту — поставьте метку точно у подъезда или во дворе. Метку можно перетаскивать.',
      myLoc: 'Моё местоположение',
      searchAddr: 'Найти адрес…',
      find: 'Найти',
      address: 'Адрес',
      entrance: 'Подъезд / ориентир',
      entranceHint: 'Напр.: двор, у второго подъезда, под деревом',
      step2: 'Когда привезти?',
      date: 'Дата',
      slot: 'Время',
      step3: 'Контакты',
      name: 'Имя',
      phone: 'Телефон',
      comment: 'Комментарий водителю',
      distance: 'Расстояние',
      cost: 'Доставка',
      free: 'Бесплатно',
      carPrice: 'Автомобиль',
      total: 'Итого',
      order: 'Оформить доставку',
      needPoint: 'Поставьте метку на карте',
      needContacts: 'Заполните имя и телефон',
      freeNote: 'Бесплатно до 20 км от шоурума, дальше — $0.8/км',
      loading: 'Определяем адрес…',
    },
    track: {
      title: 'Отслеживание доставки',
      order: 'Заказ',
      eta: 'Прибытие через',
      min: 'мин',
      arrived: 'Машина на месте!',
      s: ['Заказ принят', 'Подготовка авто', 'Погрузка на эвакуатор', 'В пути', 'Паркуем у дома'],
      driver: 'Водитель',
      call: 'Позвонить',
      demo: 'Демо-режим: движение ускорено',
      done: 'Готово! Машина стоит в отмеченной точке. Ключи передаст водитель.',
      myOrders: 'Мои доставки',
      none: 'Доставок пока нет',
      open: 'Открыть',
    },
    cmp: { title: 'Сравнение', empty: 'Добавьте машины в сравнение кнопкой «Сравнить» в каталоге', clear: 'Очистить', best: 'Лучше' },
    fav: { title: 'Избранное', empty: 'Нажмите ♥ на карточке, чтобы сохранить машину' },
    add: {
      title: 'Новый автомобиль', editTitle: 'Редактирование', photo: 'Фото', upload: 'Загрузить с компьютера', orUrl: 'или ссылка на фото', brand: 'Марка', model: 'Модель', price: 'Цена, $', desc: 'Описание', save: 'Сохранить в каталог', saved: 'Сохранено!', required: 'Заполните марку, модель и цену',
    },
    faq: [
      ['Сколько стоит доставка?', 'Бесплатно в радиусе 20 км от шоурума в Ташкенте. Дальше — $0.8 за километр, по всем регионам Узбекистана.'],
      ['Можно ли осмотреть машину перед оплатой?', 'Да. Водитель ждёт до 30 минут, пока вы осматриваете авто. Оплата — после осмотра.'],
      ['Что если машина не понравится?', 'Есть 7 дней на возврат, если пробег после покупки меньше 300 км.'],
      ['Помогаете с оформлением?', 'Да: договор купли-продажи, перерегистрация и страховка — в день доставки.'],
    ],
    reviews: [
      ['Азиз, Чиланзар', 'Отметил точку прямо у гаража — эвакуатор поставил Gentra сантиметр в сантиметр. Смотрел за ним на карте весь путь.'],
      ['Мадина, Самарканд', 'Заказала из другого города, привезли за день. Удобно, что сайт на узбекском.'],
      ['Ольга, Юнусабад', 'Калькулятор рассрочки сразу показал платёж — пришла в банк уже с цифрами.'],
    ],
    footer: { rights: 'Каталог автомобилей с доставкой к дому', address: 'Ташкент, Малая кольцевая дорога, 165', lang: 'Язык' },
    toast: { favAdd: 'Добавлено в избранное', favDel: 'Удалено из избранного', cmpFull: 'Можно сравнить до 3 машин', ordered: 'Доставка оформлена!' },
  },

  uz: {
    langName: "O‘zbekcha",
    gateTitle: 'Tilni tanlang',
    gateSub: 'Выберите язык · Choose your language',
    nav: { home: 'Bosh sahifa', catalog: 'Katalog', delivery: 'Yetkazish', compare: 'Taqqoslash', fav: 'Sevimlilar', add: "Avto qo‘shish" },
    hero: {
      kicker: "O‘zbekiston avtomobillari · yetkazib berish bilan",
      t1: 'Mashina',
      t2: 'uyingiz',
      t3: 'oldiga keladi',
      sub: "Avtomobilni tanlang, xaritada nuqtani belgilang — biz uni evakuatorda olib kelib, aynan siz aytgan joyga qo‘yamiz.",
      cta: "Katalogni ko‘rish",
      cta2: 'Yetkazish qanday ishlaydi',
      search: 'Marka, model…',
      stat1: 'katalogdagi avto',
      stat2: 'yetkazish hududi',
      stat3: 'kun qaytarish',
    },
    sec: {
      catalog: 'Katalog',
      catalogSub: "Barcha mashinalar 120 band bo‘yicha tekshirilgan",
      how: 'Uyga yetkazish',
      howSub: "To‘rt qadam — va mashina eshigingiz oldida",
      calc: "Muddatli to‘lov kalkulyatori",
      calcSub: "Salonga kelishdan oldin to‘lovni hisoblang",
      faq: 'Ko‘p beriladigan savollar',
      reviews: 'Fikrlar',
    },
    how: [
      ['Avtoni tanlang', 'Katalogda yoki qidiruv orqali'],
      ['Nuqtani belgilang', "Xaritada mashinani qayerga qo‘yishni belgilaysiz"],
      ['Vaqtni tanlang', "Qulay kun va soat oralig‘i"],
      ['Onlayn kuzating', "Evakuatorni xaritada to‘xtash joyigacha ko‘rasiz"],
    ],
    filters: { all: 'Hammasi', sedan: 'Sedan', hatchback: 'Xetchbek', suv: 'Krossover', coupe: 'Kupe', sort: 'Saralash', cheap: 'Avval arzon', exp: 'Avval qimmat', new: 'Avval yangi', nothing: 'Hech narsa topilmadi' },
    car: {
      stock: 'Mavjud', year: 'Yil', mileage: 'Yurgan', km: 'km', engine: 'Dvigatel', hp: 'o.k.', fuel: "Yoqilg‘i", gear: 'Uzatma', body: 'Kuzov', color: 'Rang',
      petrol: 'Benzin', gas: 'Metan/benzin', diesel: 'Dizel', electric: 'Elektr', auto: 'Avtomat', manual: 'Mexanika',
      sedan: 'Sedan', hatchback: 'Xetchbek', suv: 'Krossover', coupe: 'Kupe',
      black: 'Qora', white: 'Oq', silver: 'Kumush', red: 'Qizil', blue: "Ko‘k", green: 'Yashil',
      buy: 'Yetkazish bilan sotib olish', details: 'Batafsil', edit: "O‘zgartirish", del: "O‘chirish", compare: 'Taqqoslash', inCompare: 'Taqqoslashda', confirmDel: "Mashinani katalogdan o‘chirasizmi?", back: '← Katalogga qaytish', perMonth: 'oyiga',
    },
    calc: { price: 'Avto narxi', down: "Boshlang‘ich to‘lov", term: 'Muddat', months: 'oy', rate: 'Stavka', monthly: "Oylik to‘lov", total: "Ortiqcha to‘lov", note: "Hisob taxminiy, aniq shartlar — hamkor bankda." },
    del: {
      title: 'Uyga yetkazish',
      step1: "Mashinani qayerga qo‘yamiz?",
      step1hint: "Xaritani bosing — podyezd yoki hovli oldiga belgi qo‘ying. Belgini surish mumkin.",
      myLoc: 'Mening joylashuvim',
      searchAddr: 'Manzilni topish…',
      find: 'Topish',
      address: 'Manzil',
      entrance: "Podyezd / mo‘ljal",
      entranceHint: 'Masalan: hovli, ikkinchi podyezd oldida',
      step2: 'Qachon olib kelamiz?',
      date: 'Sana',
      slot: 'Vaqt',
      step3: 'Aloqa',
      name: 'Ism',
      phone: 'Telefon',
      comment: 'Haydovchiga izoh',
      distance: 'Masofa',
      cost: 'Yetkazish',
      free: 'Bepul',
      carPrice: 'Avtomobil',
      total: 'Jami',
      order: 'Yetkazishni rasmiylashtirish',
      needPoint: "Xaritada belgi qo‘ying",
      needContacts: "Ism va telefonni to‘ldiring",
      freeNote: '20 km gacha bepul, keyin — $0.8/km',
      loading: 'Manzil aniqlanmoqda…',
    },
    track: {
      title: 'Yetkazishni kuzatish',
      order: 'Buyurtma',
      eta: 'Yetib kelish',
      min: 'daq',
      arrived: 'Mashina joyida!',
      s: ['Buyurtma qabul qilindi', 'Avto tayyorlanmoqda', 'Evakuatorga yuklash', "Yo‘lda", "Uy oldiga qo‘yilmoqda"],
      driver: 'Haydovchi',
      call: "Qo‘ng‘iroq",
      demo: 'Demo rejim: harakat tezlashtirilgan',
      done: "Tayyor! Mashina belgilangan joyda. Kalitlarni haydovchi topshiradi.",
      myOrders: 'Mening buyurtmalarim',
      none: "Hozircha buyurtmalar yo‘q",
      open: 'Ochish',
    },
    cmp: { title: 'Taqqoslash', empty: "Katalogda «Taqqoslash» tugmasi bilan mashinalarni qo‘shing", clear: 'Tozalash', best: 'Yaxshiroq' },
    fav: { title: 'Sevimlilar', empty: "Saqlash uchun kartochkadagi ♥ ni bosing" },
    add: {
      title: 'Yangi avtomobil', editTitle: 'Tahrirlash', photo: 'Rasm', upload: 'Kompyuterdan yuklash', orUrl: 'yoki rasm havolasi', brand: 'Marka', model: 'Model', price: 'Narx, $', desc: 'Tavsif', save: 'Katalogga saqlash', saved: 'Saqlandi!', required: "Marka, model va narxni to‘ldiring",
    },
    faq: [
      ['Yetkazish qancha turadi?', "Toshkentdagi shourumdan 20 km radiusda bepul. Undan keyin — kilometriga $0.8, O‘zbekistonning barcha hududlariga."],
      ["To‘lovdan oldin ko‘rish mumkinmi?", "Ha. Haydovchi 30 daqiqagacha kutadi. To‘lov — ko‘rikdan keyin."],
      ["Mashina yoqmasa-chi?", "Sotib olgandan keyin 300 km dan kam yurgan bo‘lsa, 7 kun ichida qaytarish mumkin."],
      ['Hujjatlarga yordam berasizmi?', "Ha: oldi-sotdi shartnomasi, qayta ro‘yxatdan o‘tkazish va sug‘urta — yetkazish kuni."],
    ],
    reviews: [
      ['Aziz, Chilonzor', "Garaj oldiga belgi qo‘ydim — evakuator Gentrani aynan o‘sha joyga qo‘ydi. Butun yo‘lni xaritada kuzatdim."],
      ['Madina, Samarqand', "Boshqa shahardan buyurtma qildim, bir kunda olib kelishdi. Sayt o‘zbek tilida — juda qulay."],
      ['Olga, Yunusobod', "Kalkulyator darhol to‘lovni ko‘rsatdi — bankka raqamlar bilan bordim."],
    ],
    footer: { rights: 'Uyga yetkazib beriladigan avtomobillar katalogi', address: 'Toshkent, Kichik Halqa yo‘li, 165', lang: 'Til' },
    toast: { favAdd: "Sevimlilarga qo‘shildi", favDel: "Sevimlilardan o‘chirildi", cmpFull: '3 tagacha mashinani taqqoslash mumkin', ordered: 'Yetkazish rasmiylashtirildi!' },
  },

  en: {
    langName: 'English',
    gateTitle: 'Choose your language',
    gateSub: 'Tilni tanlang · Выберите язык',
    nav: { home: 'Home', catalog: 'Catalog', delivery: 'Delivery', compare: 'Compare', fav: 'Favorites', add: 'Add a car' },
    hero: {
      kicker: 'Cars of Uzbekistan · delivered',
      t1: 'Your car',
      t2: 'comes',
      t3: 'to your door',
      sub: 'Pick a car, drop a pin on the map — we bring it on a tow truck and park it exactly where you said.',
      cta: 'Browse the catalog',
      cta2: 'How delivery works',
      search: 'Make, model…',
      stat1: 'cars in stock',
      stat2: 'regions covered',
      stat3: 'day return',
    },
    sec: {
      catalog: 'Catalog',
      catalogSub: 'Every car passes a 120-point inspection and is ready to go',
      how: 'Delivery to your door',
      howSub: 'Four steps — and the car is parked at your entrance',
      calc: 'Installment calculator',
      calcSub: 'Know your payment before you visit',
      faq: 'FAQ',
      reviews: 'Reviews',
    },
    how: [
      ['Pick a car', 'From the catalog or search'],
      ['Drop a pin', 'Mark on the map where to park the car'],
      ['Choose a time', 'Pick a day and an hour slot'],
      ['Track it live', 'Watch the tow truck all the way to your spot'],
    ],
    filters: { all: 'All', sedan: 'Sedan', hatchback: 'Hatchback', suv: 'SUV', coupe: 'Coupe', sort: 'Sort', cheap: 'Price: low to high', exp: 'Price: high to low', new: 'Newest first', nothing: 'Nothing found' },
    car: {
      stock: 'In stock', year: 'Year', mileage: 'Mileage', km: 'km', engine: 'Engine', hp: 'hp', fuel: 'Fuel', gear: 'Gearbox', body: 'Body', color: 'Color',
      petrol: 'Petrol', gas: 'CNG/petrol', diesel: 'Diesel', electric: 'Electric', auto: 'Automatic', manual: 'Manual',
      sedan: 'Sedan', hatchback: 'Hatchback', suv: 'SUV', coupe: 'Coupe',
      black: 'Black', white: 'White', silver: 'Silver', red: 'Red', blue: 'Blue', green: 'Green',
      buy: 'Buy with delivery', details: 'Details', edit: 'Edit', del: 'Delete', compare: 'Compare', inCompare: 'Comparing', confirmDel: 'Remove this car from the catalog?', back: '← Back to catalog', perMonth: 'per month from',
    },
    calc: { price: 'Car price', down: 'Down payment', term: 'Term', months: 'mo', rate: 'Rate', monthly: 'Monthly payment', total: 'Total interest', note: 'Estimate only; exact terms are set by the partner bank.' },
    del: {
      title: 'Home delivery',
      step1: 'Where should we park it?',
      step1hint: 'Click the map to drop a pin right at your entrance or yard. You can drag the pin.',
      myLoc: 'My location',
      searchAddr: 'Find an address…',
      find: 'Find',
      address: 'Address',
      entrance: 'Entrance / landmark',
      entranceHint: 'E.g. yard, by the second entrance',
      step2: 'When should we bring it?',
      date: 'Date',
      slot: 'Time',
      step3: 'Contacts',
      name: 'Name',
      phone: 'Phone',
      comment: 'Note for the driver',
      distance: 'Distance',
      cost: 'Delivery',
      free: 'Free',
      carPrice: 'Car',
      total: 'Total',
      order: 'Book delivery',
      needPoint: 'Drop a pin on the map',
      needContacts: 'Fill in name and phone',
      freeNote: 'Free within 20 km of the showroom, then $0.8/km',
      loading: 'Looking up address…',
    },
    track: {
      title: 'Delivery tracking',
      order: 'Order',
      eta: 'Arriving in',
      min: 'min',
      arrived: 'Your car is here!',
      s: ['Order accepted', 'Preparing the car', 'Loading onto truck', 'On the way', 'Parking at your home'],
      driver: 'Driver',
      call: 'Call',
      demo: 'Demo mode: movement sped up',
      done: 'Done! The car is parked at your pin. The driver will hand over the keys.',
      myOrders: 'My deliveries',
      none: 'No deliveries yet',
      open: 'Open',
    },
    cmp: { title: 'Compare', empty: 'Add cars with the “Compare” button in the catalog', clear: 'Clear', best: 'Best' },
    fav: { title: 'Favorites', empty: 'Tap ♥ on a card to save a car' },
    add: {
      title: 'New car', editTitle: 'Edit car', photo: 'Photo', upload: 'Upload from computer', orUrl: 'or photo URL', brand: 'Make', model: 'Model', price: 'Price, $', desc: 'Description', save: 'Save to catalog', saved: 'Saved!', required: 'Fill in make, model and price',
    },
    faq: [
      ['How much is delivery?', 'Free within 20 km of our Tashkent showroom. Beyond that, $0.8 per km, to every region of Uzbekistan.'],
      ['Can I inspect before paying?', 'Yes. The driver waits up to 30 minutes while you inspect. You pay after.'],
      ['What if I don’t like it?', '7-day return if you’ve driven under 300 km.'],
      ['Do you help with paperwork?', 'Yes: sale contract, re-registration and insurance — on delivery day.'],
    ],
    reviews: [
      ['Aziz, Chilanzar', 'Dropped a pin by my garage — the truck parked the Gentra right there. Watched it on the map the whole way.'],
      ['Madina, Samarkand', 'Ordered from another city, it arrived in a day. Love that the site is in Uzbek.'],
      ['Olga, Yunusabad', 'The calculator showed my payment instantly — I walked into the bank with numbers.'],
    ],
    footer: { rights: 'Car catalog with home delivery', address: 'Tashkent, Mustakillik showroom', lang: 'Language' },
    toast: { favAdd: 'Added to favorites', favDel: 'Removed from favorites', cmpFull: 'You can compare up to 3 cars', ordered: 'Delivery booked!' },
  },
}

export const LANGS = [
  { code: 'uz', label: 'UZ', flag: '🇺🇿' },
  { code: 'ru', label: 'RU', flag: '🇷🇺' },
  { code: 'en', label: 'EN', flag: '🇬🇧' },
]

const I18nCtx = createContext(null)
const KEY = 'autodrive.lang'

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try { const l = localStorage.getItem(KEY); if (DICT[l]) return l } catch {}
    return tgLang() // в Telegram — язык из Telegram (выбор языка не показываем)
  })
  const setLang = (l) => {
    if (!DICT[l]) return
    setLangState(l)
    try { localStorage.setItem(KEY, l) } catch {}
  }
  useEffect(() => { if (lang) document.documentElement.lang = lang }, [lang])
  const t = DICT[lang || 'ru']
  return <I18nCtx.Provider value={{ lang, setLang, t }}>{children}</I18nCtx.Provider>
}

export const useI18n = () => useContext(I18nCtx)

// Дата для UI. В браузерах нет данных для 'uz' — поэтому узбекские названия задаём вручную.
const UZ_DAYS = ['Yak', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan']
const UZ_MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek']
export function fmtDate(d, lang, withWeekday = true) {
  d = new Date(d)
  if (lang === 'uz') return `${withWeekday ? UZ_DAYS[d.getDay()] + ', ' : ''}${d.getDate()} ${UZ_MONTHS[d.getMonth()]}`
  return d.toLocaleDateString(lang === 'en' ? 'en-GB' : 'ru-RU', withWeekday ? { weekday: 'short', day: 'numeric', month: 'short' } : { day: 'numeric', month: 'long' })
}
export { DICT }
