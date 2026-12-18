import { useI18n } from '../i18n'
import { SITE, telHref } from '../../shared/siteConfig.js'

// Политика конфиденциальности (обработка персональных данных). Текст — шаблон: попросите юриста проверить.
const TXT = {
  uz: {
    h: 'Maxfiylik siyosati',
    upd: 'Oxirgi yangilanish',
    s: [
      ['Qanday ma’lumotlarni yig‘amiz', 'Buyurtma yoki ariza qoldirganingizda: ismingiz, telefon raqamingiz, yetkazish manzili, xaritada belgilagan nuqta, qulay vaqt va izohingiz. AI maslahatchiga yozgan savollaringiz faqat javob tayyorlash uchun ishlatiladi.'],
      ['Nima uchun', 'Buyurtmani tasdiqlash, mashinani yetkazish, siz bilan bog‘lanish va xizmat sifatini yaxshilash uchun. Ma’lumotlaringizni sotmaymiz va reklama uchun boshqalarga bermaymiz.'],
      ['Qayerda saqlanadi', 'Buyurtmalar himoyalangan serverda va do‘kon xodimlarining Telegram chatida saqlanadi. Sevimlilar, taqqoslash va buyurtmalaringiz ro‘yxati sizning brauzeringizda (localStorage) saqlanadi.'],
      ['Uchinchi tomon xizmatlari', 'Sayt ishlashi uchun quyidagilardan foydalanadi: xarita va manzil qidirish (OpenStreetMap, kerak bo‘lsa Yandex yoki MapTiler), Telegram (arizalarni xodimlarga yetkazish), Anthropic (AI maslahatchi javoblari), Vercel (hosting). Statistika ulangan bo‘lsa — Yandex Metrika yoki Google Analytics.'],
      ['Sayt statistikasi', 'Do‘kon xodimlari saytga nechta odam kirgani, qaysi mashinalar ko‘rilgani va sevimlilarga qo‘shilganini ko‘radi. Saytni Telegram bot orqali ochsangiz, xodimlar Telegram ismingiz va username’ingizni ham ko‘radi. Oddiy brauzerdan kirganlar noma’lum qoladi — faqat soni hisoblanadi. Statistika 60 kundan keyin o‘chiriladi.'],
      ['Saqlash muddati', 'Buyurtma ma’lumotlari xizmat ko‘rsatish va qonun talab qilgan muddat davomida saqlanadi, so‘ngra o‘chiriladi.'],
      ['Sizning huquqlaringiz', 'Ma’lumotlaringizni ko‘rish, tuzatish yoki o‘chirishni so‘rashingiz mumkin. Buning uchun bizga qo‘ng‘iroq qiling yoki yozing.'],
    ],
    contact: 'Bog‘lanish',
  },
  ru: {
    h: 'Политика конфиденциальности',
    upd: 'Последнее обновление',
    s: [
      ['Какие данные мы собираем', 'Когда вы оформляете заказ или заявку: имя, номер телефона, адрес доставки, точку на карте, удобное время и комментарий. Вопросы AI-консультанту используются только для подготовки ответа.'],
      ['Зачем', 'Чтобы подтвердить заказ, доставить машину, связаться с вами и улучшать сервис. Мы не продаём ваши данные и не передаём их другим для рекламы.'],
      ['Где хранятся', 'Заказы хранятся на защищённом сервере и в Telegram-чате сотрудников магазина. Избранное, сравнение и список ваших заказов хранятся в вашем браузере (localStorage).'],
      ['Сторонние сервисы', 'Для работы сайта используются: карты и поиск адреса (OpenStreetMap, при необходимости Яндекс или MapTiler), Telegram (передача заявок сотрудникам), Anthropic (ответы AI-консультанта), Vercel (хостинг). Если подключена статистика — Яндекс Метрика или Google Analytics.'],
      ['Статистика сайта', 'Сотрудники магазина видят, сколько человек зашло на сайт, какие машины смотрели и добавляли в избранное. Если вы открыли сайт через Telegram-бота, сотрудники видят также ваше имя и username в Telegram. Посетители из обычного браузера остаются анонимными — считается только их количество. Статистика удаляется через 60 дней.'],
      ['Срок хранения', 'Данные заказа хранятся столько, сколько нужно для обслуживания и требует закон, затем удаляются.'],
      ['Ваши права', 'Вы можете запросить просмотр, исправление или удаление своих данных — позвоните или напишите нам.'],
    ],
    contact: 'Контакты',
  },
  en: {
    h: 'Privacy policy',
    upd: 'Last updated',
    s: [
      ['What we collect', 'When you place an order or request: your name, phone number, delivery address, the point you mark on the map, preferred time and comment. Questions to the AI advisor are used only to prepare an answer.'],
      ['Why', 'To confirm your order, deliver the car, contact you and improve the service. We do not sell your data or share it with others for advertising.'],
      ['Where it is stored', 'Orders are stored on a protected server and in the store staff’s Telegram chat. Favorites, comparison and your order list are stored in your browser (localStorage).'],
      ['Third-party services', 'The site uses: maps and address search (OpenStreetMap, optionally Yandex or MapTiler), Telegram (forwarding requests to staff), Anthropic (AI advisor answers), Vercel (hosting). If analytics is enabled — Yandex Metrica or Google Analytics.'],
      ['Site statistics', 'Store staff see how many people visited the site, which cars were viewed and added to favorites. If you open the site through the Telegram bot, staff also see your Telegram name and username. Visitors from a regular browser stay anonymous — only their number is counted. Statistics are deleted after 60 days.'],
      ['Retention', 'Order data is kept as long as needed to serve you and as required by law, then deleted.'],
      ['Your rights', 'You may ask to see, correct or delete your data — call or write to us.'],
    ],
    contact: 'Contact',
  },
}

export default function Privacy() {
  const { lang } = useI18n()
  const P = TXT[lang] || TXT.uz
  return (
    <section className="sec page-top privacy">
      <h1 className="h1">{P.h}</h1>
      <p className="muted">{P.upd}: 14.12.2026</p>
      {P.s.map(([h, p]) => (
        <div key={h} className="privacy-s"><h2>{h}</h2><p>{p}</p></div>
      ))}
      <div className="privacy-s"><h2>{P.contact}</h2><p>{SITE.name} · {SITE.address[lang] || SITE.address.uz} · <a href={telHref()}>{SITE.phone}</a>{SITE.email ? <> · <a href={`mailto:${SITE.email}`}>{SITE.email}</a></> : null}</p></div>
    </section>
  )
}
