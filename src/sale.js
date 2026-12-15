// Подписи статуса продажи машины
export const SALE = {
  uz: { sale: 'Sotuvda', reserved: 'Band qilingan', sold: 'Sotildi', reservedBuy: 'Band qilingan — boshqa mijoz buyurtma bergan', soldBuy: 'Bu mashina sotilgan', taken: 'Afsus, bu mashinani hozirgina boshqa mijoz band qildi. Boshqa mashinani tanlang.', label: 'Sotuv holati', list: 'Band va sotilgan mashinalar', none: 'Hozircha yo‘q' },
  ru: { sale: 'В продаже', reserved: 'Забронирован', sold: 'Продан', reservedBuy: 'Забронирован — другой покупатель уже оформил заказ', soldBuy: 'Эта машина продана', taken: 'Увы, эту машину только что забронировал другой покупатель. Выберите другую.', label: 'Статус продажи', list: 'Забронированные и проданные', none: 'Пока нет' },
  en: { sale: 'For sale', reserved: 'Reserved', sold: 'Sold', reservedBuy: 'Reserved — another buyer has ordered it', soldBuy: 'This car has been sold', taken: 'Sorry, another buyer has just reserved this car. Please choose another one.', label: 'Sale status', list: 'Reserved and sold cars', none: 'None yet' },
}
export const saleT = (lang) => SALE[lang] || SALE.uz
