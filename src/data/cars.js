// Стартовый каталог. Фото взяты из ваших скриншотов (public/cars).
// Новые машины, добавленные через сайт, хранятся в localStorage браузера.
const BASE = [
  {
    id: 'malibu',
    brand: 'Chevrolet',
    model: 'Malibu 2',
    img: 'cars/malibu.jpg',
    price: 28500,
    year: 2023,
    mileage: 18000,
    engine: '2.0 Turbo',
    hp: 250,
    fuel: 'petrol',
    gear: 'auto',
    body: 'sedan',
    color: 'black',
    stock: true,
    desc: {
      ru: 'Премиум-седан с турбомотором, кожаный салон, панорамная крыша, LED-оптика.',
      uz: 'Turbo dvigatelli premium sedan, charm salon, panorama tom, LED chiroqlar.',
      en: 'Premium turbo sedan, leather interior, panoramic roof, LED lighting.',
    },
  },
  {
    id: 'gentra',
    brand: 'Chevrolet',
    model: 'Gentra',
    img: 'cars/gentra.jpg',
    price: 13900,
    year: 2022,
    mileage: 32000,
    engine: '1.5',
    hp: 107,
    fuel: 'petrol',
    gear: 'auto',
    body: 'sedan',
    color: 'black',
    stock: true,
    desc: {
      ru: 'Надёжный городской седан, автомат, кондиционер, экономичный расход.',
      uz: 'Ishonchli shahar sedani, avtomat, konditsioner, tejamkor sarf.',
      en: 'Reliable city sedan, automatic, A/C, low fuel consumption.',
    },
  },
  {
    id: 'spark',
    brand: 'Chevrolet',
    model: 'Spark',
    img: 'cars/spark.jpg',
    price: 9800,
    year: 2021,
    mileage: 41000,
    engine: '1.25',
    hp: 85,
    fuel: 'petrol',
    gear: 'manual',
    body: 'hatchback',
    color: 'black',
    stock: true,
    desc: {
      ru: 'Компактный хэтчбек для города: легко парковать, дёшево обслуживать.',
      uz: 'Shahar uchun ixcham xetchbek: oson parkovka, arzon xizmat.',
      en: 'Compact city hatchback: easy to park, cheap to maintain.',
    },
  },
  {
    id: 'nexia',
    brand: 'Chevrolet',
    model: 'Nexia 2',
    img: 'cars/nexia.jpg',
    price: 7400,
    year: 2016,
    mileage: 96000,
    engine: '1.5',
    hp: 80,
    fuel: 'gas',
    gear: 'manual',
    body: 'sedan',
    color: 'white',
    stock: true,
    desc: {
      ru: 'Народный седан с метаном, тюнинг оптики, свежая ходовая.',
      uz: 'Metanli xalq sedani, chiroqlar tyuning, yangi xodovoy.',
      en: 'The people’s sedan with CNG, custom lights, fresh suspension.',
    },
  },
]

const P = (id, brand, model, price, year, mileage, engine, hp, fuel, gear, body, color) => ({
  id, brand, model, img: `cars/${id}.jpg`, price, year, mileage, engine, hp, fuel, gear, body, color, stock: true,
  desc: BODY_DESC[body],
})
const BODY_DESC = {"sedan": {"ru": "Статусный седан: кожаный салон, адаптивная оптика, мультимедиа, камера 360°, полный комплект.", "uz": "Maqomli sedan: charm salon, adaptiv chiroqlar, multimedia, 360° kamera, to‘liq komplektatsiya.", "en": "Executive sedan: leather cabin, adaptive lights, infotainment, 360° camera, fully loaded."}, "suv": {"ru": "Премиальный кроссовер: полный привод, пневмоподвеска, панорама, ассистенты водителя.", "uz": "Premium krossover: to‘liq yuritma, pnevmo osma, panorama, haydovchi yordamchilari.", "en": "Premium SUV: AWD, air suspension, panoramic roof, driver assistance."}, "coupe": {"ru": "Спортивное купе: яркий характер, спорт-выхлоп, спорт-сиденья, идеальное состояние.", "uz": "Sport kupe: yorqin xarakter, sport tutun, sport o‘rindiqlar, a’lo holat.", "en": "Sports coupe: bold character, sport exhaust, bucket seats, immaculate condition."}}
const PREMIUM = [
  P('mb-c200','Mercedes-Benz','C 200',38500,2022,24000,'1.5 Turbo',204,'petrol','auto','sedan','silver'),
  P('mb-e300','Mercedes-Benz','E 300',52000,2021,38000,'2.0 Turbo',258,'petrol','auto','sedan','silver'),
  P('mb-s500','Mercedes-Benz','S 500',89000,2020,45000,'3.0 Turbo',435,'petrol','auto','sedan','white'),
  P('mb-gle450','Mercedes-Benz','GLE 450',78000,2022,21000,'3.0 Turbo',367,'petrol','auto','suv','white'),
  P('mb-amggt','Mercedes-AMG','GT 63',124000,2021,15000,'4.0 V8 Biturbo',585,'petrol','auto','coupe','blue'),
  P('bmw-320i','BMW','320i',36500,2022,26000,'2.0 Turbo',184,'petrol','auto','sedan','silver'),
  P('bmw-530i','BMW','530i',47500,2021,33000,'2.0 Turbo',252,'petrol','auto','sedan','silver'),
  P('bmw-x5','BMW','X5 xDrive40i',82000,2022,19000,'3.0 Turbo',340,'petrol','auto','suv','white'),
  P('bmw-m4','BMW','M4 Competition',98000,2022,12000,'3.0 Twin-Turbo',510,'petrol','auto','coupe','green'),
  P('audi-a4','Audi','A4 45 TFSI',33500,2021,36000,'2.0 TFSI',190,'petrol','auto','sedan','silver'),
  P('audi-a6','Audi','A6 55 TFSI',54000,2022,22000,'3.0 TFSI',340,'petrol','auto','sedan','black'),
  P('audi-q7','Audi','Q7 quattro',68000,2021,31000,'3.0 TFSI',340,'petrol','auto','suv','silver'),
  P('audi-rs5','Audi','RS5 Coupe',82000,2021,17000,'2.9 V6 Bi-Turbo',450,'petrol','auto','coupe','silver'),
  P('toy-camry','Toyota','Camry 70',31500,2022,28000,'2.5',181,'petrol','auto','sedan','silver'),
  P('toy-lc300','Toyota','Land Cruiser 300',118000,2023,9000,'3.3 Diesel',309,'diesel','auto','suv','white'),
  P('lex-rx','Lexus','RX 350',59000,2021,29000,'3.5 V6',295,'petrol','auto','suv','white'),
  P('por-cay','Porsche','Cayenne',96000,2021,24000,'3.0 Turbo',340,'petrol','auto','suv','white'),
  P('por-911','Porsche','911 Carrera',132000,2020,14000,'3.0 Boxer Turbo',385,'petrol','auto','coupe','white'),
  P('tes-m3','Tesla','Model 3',34500,2022,27000,'Dual Motor',440,'electric','auto','sedan','red'),
  P('kia-k5','Kia','K5',24500,2022,22000,'2.0',150,'petrol','auto','sedan','blue'),
  P('hy-sonata','Hyundai','Sonata',22000,2021,35000,'2.5',191,'petrol','auto','sedan','white'),
  P('lr-rrs','Land Rover','Range Rover Sport',89000,2021,30000,'3.0 Diesel',350,'diesel','auto','suv','red'),
]
export const SEED_CARS = [...PREMIUM, ...BASE]

// Шоурум — точка, откуда едет эвакуатор (Ташкент); общий с сервером
export { SHOWROOM } from '../../shared/pricing.js'

// Курс для справочного пересчёта в сумы — поменяйте на актуальный
export const UZS_RATE = 11974 // курс ЦБ на 11.11.2026; на сайте обновляется сам (api/rate)
