# AVTOBREND — ishga tushirish (qadamma-qadam)

## 0. Do‘kon ma’lumotlari (eng birinchi)
`shared/siteConfig.js` faylini oching va o‘zingiznikini yozing: telefon, manzil, ish vaqti, Telegram kanal, Instagram, bot, email.
Shu bitta fayldan footer, 📞 tugmasi, kuzatish sahifasi, maxfiylik siyosati va AI maslahatchi ma’lumot oladi.
Mashina rasmlari: `rasmlar/QANDAY.txt` ni o‘qing.

Sayt hech narsa sozlanmasa ham ishlaydi (oddiy rejim). Quyidagilarni ulasangiz, haqiqiy do'kon bo'ladi.

## 1. Saytni Vercel'ga joylash
1. github.com'da yangi repository oching va loyiha papkasini yuklang (`node_modules` va `.env` siz).
2. vercel.com → **Add New → Project** → repository'ni tanlang → Framework: **Vite** → **Deploy**.
3. Sizga `https://...vercel.app` manzil beriladi — bu saytingiz.

Har bir sozlamani qo'shgandan keyin: **Settings → Environment Variables** → nom va qiymat → **Save**, so'ng **Deployments → ⋯ → Redeploy**.

## 2. Admin: Ega (siz) va yordamchilar
**Ega paroli — faqat siz bilasiz.** Vercel → Settings → Environment Variables:
- `OWNER_PASSWORD` = uzun, murakkab parol (masalan `Avto#Brend-2026-Ega`) — hech kimga bermang
- `OWNER_NAME` = ismingiz (ixtiyoriy, jurnalda ko‘rinadi; bo‘lmasa "Ega")
So‘ng **Redeploy**. Kirish: `saytingiz/#/admin` → Ega paroli.

**Yordamchilar (2–3 kishi)** — Vercel'ga kirish shart emas: admin panelda **"Yordamchilar"** bo‘limida ism + parol yozib **+ Qo‘shish**. Har biriga o‘z parolini bering.
| | Ega (siz) | Yordamchi |
|---|---|---|
| Mashina qo‘shish / o‘zgartirish | ✅ | ✅ |
| Buyurtma holati, haydovchi | ✅ | ✅ |
| Mashinani o‘chirish | ✅ | ❌ |
| "Kim nima qildi" jurnali | ✅ | ❌ |
| Yordamchi qo‘shish / o‘chirish | ✅ | ❌ |
| Telegram botni sozlash | ✅ | ❌ |

Yordamchi ishdan ketsa — **✕ O‘chirish**, u darhol kira olmaydi. Oddiy mijozlar tahrirlash tugmalarini umuman ko‘rmaydi.
(Eski `ADMIN_PASSWORD` ham ishlaydi — `OWNER_PASSWORD` bo‘lmasa, u ega paroli hisoblanadi.)

## 3. Baza — Upstash (bepul)
Vercel'da: **Storage → Create → Upstash (Redis)** → loyihangizga ulang. O'zgaruvchilar avtomatik qo'shiladi.
(Yoki upstash.com'da Redis yarating va `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` ni qo'lda yozing.)
Bu bilan: qo'shgan mashinalaringiz **hamma mijozga ko'rinadi**, buyurtmalar saqlanadi, AI va xarita limitlari ishlaydi.

## 4. Telegram bot
1. Telegram'da @BotFather → `/newbot` → nom bering → **token** oling → `TELEGRAM_BOT_TOKEN`.
2. Redeploy qiling, keyin brauzerda oching: `saytingiz/api/telegram?setup=EGA_PAROLINGIZ`
   `"ok": true` chiqsa — bot ulandi.
3. Botga `/id` yozing → chiqqan raqamni `TELEGRAM_CHAT_ID` ga yozing (bir nechta bo'lsa vergul bilan: `111,222`) → Redeploy.
Endi: har bir buyurtma, "qo'ng'iroq qiling" va test-drayv arizasi darhol Telegram'ingizga keladi (manzil, xarita havolasi, telefon bilan).
Mijoz botga kirib **/start** bossa — "AVTOBREND'ni ochish" tugmasi chiqadi va sayt Telegram ichida ochiladi.

## 5. AI maslahatchi
console.anthropic.com → API Keys → kalit → `ANTHROPIC_API_KEY`.
**Muhim:** console'da **Billing → Limits** bo'limida oylik limit qo'ying — shunda hech qachon kutilmagan hisob kelmaydi.
Saytdagi himoya: 1 kishi daqiqasiga 15 ta, kuniga 150 ta savol; butun sayt kuniga 3000 ta (o'zgartirish: `AI_PER_DAY_IP`, `AI_DAILY_LIMIT`).

## 6. Xarita (odam ko'payganda)
- Manzil qidirish endi server orqali ishlaydi: natijalar 30 kun saqlanadi va bepul xizmat qoidasi (sekundiga 1 so'rov) buzilmaydi — bloklanmaysiz.
- Yanada yaxshi manzillar uchun: developer.tech.yandex.ru → **Geocoder API** kaliti → `YANDEX_GEOCODER_KEY`.
- Xarita rasmlari: maptiler.com → bepul kalit → `VITE_MAPTILER_KEY` (bu nomdagi kalit brauzerga ko'rinadi — MapTiler'da kalitni faqat saytingiz domeniga cheklab qo'ying).

## Kompyuterda sinash
`.env.example` → `.env` qilib nusxalang, qiymatlarni yozing, keyin:
```
npm install
npm run dev
```

## 7. Buyurtma holatlari (admin)
`#/admin` → har bir buyurtmada tugmalar: **Yangi → Tasdiqlandi → Yuklanmoqda → Yo‘lda → Yetkazildi** (yoki **Bekor**).
Haydovchi ismi va telefonini yozib **Saqlash** bosing — mijoz o‘zining kuzatish sahifasida holatni, haydovchini va qo‘ng‘iroq tugmasini ko‘radi (sahifa har 30 soniyada o‘zi yangilanadi).
"Faol" filtri — hali yakunlanmagan buyurtmalar, "Hammasi" — barchasi.

## 8. Statistika (ixtiyoriy)
metrika.yandex.ru → schyotchik yarating → raqamini `VITE_YM_ID` ga yozing (Google Analytics uchun `VITE_GA_ID`). Redeploy.
Har bir sahifa ko‘rilishi va maqsadlar yoziladi: `order` (yetkazish buyurtmasi), `test_drive`, `callback`.

## 9. Dollar kursi
Har 6 soatda Markaziy bank (cbu.uz) kursi o‘zi olinadi. Olinmasa — `shared/siteConfig.js` dagi `usdRateFallback` ishlatiladi.

## 10. Maxfiylik siyosati
`#/privacy` sahifasi tayyor (uz/ru/en), buyurtma va ariza tugmalari ostida rozilik qatori bor. Matn namunaviy — yurist ko‘rib chiqsa yaxshi (`src/pages/Privacy.jsx`).

## 11. Mashina sotilganda nima bo‘ladi
- Mijoz yetkazishga buyurtma berdi → mashina **"Band qilingan"** bo‘ladi: katalogda qoladi, lekin boshqa hech kim buyurtma bera olmaydi (ikki kishi bir vaqtda bossa ham — faqat birinchisi o‘tadi, ikkinchisiga "boshqa mashinani tanlang" chiqadi).
- Admin buyurtmani **"Yetkazildi"** qildi → mashina **"Sotildi"**: katalogdan yashiriladi (admin panelda "Band va sotilgan mashinalar" ro‘yxatida turadi).
- Admin buyurtmani **"Bekor"** qildi → mashina yana **sotuvga** qaytadi.
- Qo‘lda: mashina formasida yoki admin paneldagi ro‘yxatda **Sotuvda / Band qilingan / Sotildi** ni tanlash mumkin (masalan, mashina saytdan tashqari, do‘konda sotilganda).

## 12. Mijozga Telegram'da holat xabarlari
- Buyurtmadan keyin mijozning kuzatish sahifasida **"✈️ Holatni Telegram'da olish"** tugmasi chiqadi.
- Mijoz bosadi → bot ochiladi → **Start** → bot: "✅ Bog‘landi!".
- Endi admin panelda har bir holat o‘zgarganda (Tasdiqlandi, Yuklanmoqda, Yo‘lda + haydovchi va telefoni, Yetkazildi, Bekor) mijozga botdan xabar boradi — mijoz tanlagan tilda.
- Admin panelda bunday buyurtmalar yonida **✈️ Telegram** belgisi turadi.
- Ishlashi uchun: bot sozlangan bo‘lishi kerak (4-bo‘lim: `TELEGRAM_BOT_TOKEN` + `api/telegram?setup=...`).

## 13. Telegram Mini App (sayt bot ichida)
Bot sozlangandan keyin (4-bo‘lim) hammasi o‘zi ishlaydi:
- Mijoz botga **Start** bosadi → rasm + **"🚗 Saytni ochish"** tugmasi keladi. Bosganda sayt **Telegram ichida** to‘liq ekranda ochiladi.
- Bot pastidagi **"🚗 AVTOBREND"** menyu tugmasi ham saytni ochadi.
- Telegram ichida: pastda ilovadagidek menyu (Bosh sahifa, Katalog, Yetkazish, Sevimlilar, Taqqoslash), tepada Telegram'ning **"Orqaga"** tugmasi, til va tungi/yorug‘ rejim Telegram'dan olinadi, ism avtomatik yoziladi, **"Raqamni Telegram'dan olish"** tugmasi bor.
- Telegram ichida berilgan buyurtma holatlari mijozga **avtomatik** botdan keladi (tugma bosish shart emas). Admin xabarida "✈️ Telegram @username (mini app)" yoziladi.
- Xavfsizlik: Telegram ma’lumotlari server tomonida bot tokeni bilan tekshiriladi — soxta ma’lumot qabul qilinmaydi.

**Muhim:** bot tokenini hech qachon chatga, GitHub'ga yoki kodga yozmang — faqat Vercel → Environment Variables → `TELEGRAM_BOT_TOKEN`. Token begonaga ko‘rinib qolsa: @BotFather → `/revoke` → yangi tokenni Vercel'ga yozing → Redeploy → `api/telegram?setup=...` ni qayta oching.

Ixtiyoriy: @BotFather → `/newapp` orqali `t.me/BOTINGIZ/app` ko‘rinishidagi chiroyli havola ham olish mumkin (URL sifatida saytingiz manzilini bering).
