/**
 * The funnel library of the Таргет section: well-known ad funnels from marketing
 * courses and books, in our own words, sorted by niche. Text agreed with Diana
 * on 18 Dec 2026 (the «Бібліотека воронок для таргету по нішах» doc).
 *
 * A funnel's `key` is what a campaign stores (`target_campaign.funnel_key`), so
 * it never changes; the words around it can.
 */
export interface Words {
  uk: string;
  en: string;
}

/** A month's budget, roughly: small up to ₴10 000, medium ₴10–50 000, large over ₴50 000. */
export type FunnelBudget = "small" | "fromSmall" | "medium" | "fromMedium" | "mediumOrLarge";

export interface Funnel {
  key: string;
  title: Words;
  when: Words;
  /** The blocks of the diagram, in order. */
  steps: Words[];
  measure: Words;
  budget: FunnelBudget;
}

export type NicheIcon = "layers" | "box" | "graduation" | "cup" | "shop" | "scissors" | "bed" | "house";

export interface Niche {
  key: string;
  icon: NicheIcon;
  title: Words;
  funnels: Funnel[];
}

const w = (uk: string, en: string): Words => ({ uk, en });

export const FUNNEL_NICHES: Niche[] = [
  {
    key: "base",
    icon: "layers",
    title: w("Базові воронки", "Basic funnels"),
    funnels: [
      {
        key: "base.lead-form",
        title: w("Лід-форма в Meta", "Meta lead form"),
        when: w(
          "Швидко й дешево зібрати заявки, не виводячи людину з Instagram чи Facebook. Заявки холодніші, тож передзвонювати треба швидко.",
          "Quick, cheap leads without leaving Instagram or Facebook. Leads are colder, so call back fast.",
        ),
        steps: [w("Реклама", "Ad"), w("Форма з ім'ям і телефоном", "Form with name and phone"), w("Дзвінок", "Call"), w("Продаж", "Sale")],
        measure: w("Ціна заявки, скільки взяли слухавку, скільки купили.", "Cost per lead, how many answered, how many bought."),
        budget: "fromSmall",
      },
      {
        key: "base.quiz",
        title: w("Квіз → заявка", "Quiz → lead"),
        when: w(
          "Кілька простих запитань, наприкінці контакт. Заявки тепліші й з даними для менеджера.",
          "A few simple questions, then the contact. Warmer leads with details for the manager.",
        ),
        steps: [w("Реклама", "Ad"), w("Квіз", "Quiz"), w("Контакт", "Contact"), w("Продаж", "Sale")],
        measure: w(
          "Скільки почали і скільки дійшли до кінця, ціна заявки, конверсія в продаж.",
          "How many started and finished, cost per lead, lead-to-sale rate.",
        ),
        budget: "fromSmall",
      },
      {
        key: "base.messages",
        title: w("Повідомлення в Direct, Messenger чи Telegram", "Messages in Direct, Messenger or Telegram"),
        when: w(
          "Реклама веде в переписку, далі продає менеджер. Там, де клієнт хоче спитати про ціну чи наявність.",
          "The ad opens a chat and a manager sells. For clients who want to ask about price or stock.",
        ),
        steps: [w("Реклама", "Ad"), w("Переписка", "Chat"), w("Менеджер", "Manager"), w("Продаж", "Sale")],
        measure: w(
          "Ціна першого повідомлення, скільки діалогів дійшли до продажу, швидкість відповіді.",
          "Cost per first message, chats that became sales, reply speed.",
        ),
        budget: "fromSmall",
      },
      {
        key: "base.site",
        title: w("Сайт або лендінг → заявка чи покупка", "Website or landing → lead or purchase"),
        when: w("Є нормальний сайт і налаштоване відстеження (піксель).", "There's a decent site and tracking (pixel) is set up."),
        steps: [w("Реклама", "Ad"), w("Сайт", "Website"), w("Заявка чи кошик", "Lead or cart"), w("Покупка", "Purchase")],
        measure: w("Ціна кліку, конверсія сайту, ціна покупки, ROAS.", "Cost per click, site conversion, cost per purchase, ROAS."),
        budget: "fromMedium",
      },
      {
        key: "base.warmup",
        title: w("Прогрів → ретаргет → оффер", "Warm-up → retargeting → offer"),
        when: w(
          "Дорожчі товари й послуги, де одразу не купують.",
          "Pricier products and services people don't buy right away.",
        ),
        steps: [w("Відео на широку аудиторію", "Video to a broad audience"), w("Тепла аудиторія", "Warm audience"), w("Реклама з пропозицією", "Offer ad"), w("Заявка", "Lead")],
        measure: w(
          "Ціна перегляду, розмір теплої аудиторії, ціна заявки з ретаргету.",
          "Cost per view, warm audience size, cost per retargeting lead.",
        ),
        budget: "medium",
      },
      {
        key: "base.lead-magnet",
        title: w("Лід-магніт → бот або розсилка → продаж", "Lead magnet → bot or emails → sale"),
        when: w(
          "Безкоштовна користь (чекліст, міні-урок, знижка) в обмін на контакт.",
          "Something free (checklist, mini-lesson, discount) in exchange for a contact.",
        ),
        steps: [w("Реклама", "Ad"), w("Лід-магніт", "Lead magnet"), w("Бот чи розсилка", "Bot or emails"), w("Продаж", "Sale")],
        measure: w("Ціна підписника, відкриття, конверсія в покупку.", "Cost per subscriber, opens, conversion to purchase."),
        budget: "fromSmall",
      },
      {
        key: "base.webinar",
        title: w("Вебінар або безкоштовний урок → продаж", "Webinar or free lesson → sale"),
        when: w("Продукт, для якого потрібна довіра.", "A product that needs trust first."),
        steps: [w("Реклама", "Ad"), w("Реєстрація", "Sign-up"), w("Нагадування", "Reminders"), w("Ефір", "Live"), w("Оплата", "Payment")],
        measure: w("Ціна реєстрації, явка, конверсія з ефіру в оплату.", "Cost per sign-up, attendance, live-to-payment rate."),
        budget: "fromMedium",
      },
      {
        key: "base.tripwire",
        title: w("Трипваєр → основний продукт", "Tripwire → main product"),
        when: w(
          "Недорогий перший продукт окупає частину реклами, далі продаж основного.",
          "A cheap first product pays back part of the ads, then the main product sells.",
        ),
        steps: [w("Реклама", "Ad"), w("Недорогий продукт", "Low-price product"), w("Основний продукт", "Main product")],
        measure: w("Окупність трипваєра, скільки купили основний продукт.", "Tripwire payback, how many bought the main product."),
        budget: "fromSmall",
      },
      {
        key: "base.catalog",
        title: w("Каталог товарів і динамічний ретаргет", "Product catalogue and dynamic retargeting"),
        when: w("Є каталог і піксель: реклама сама показує переглянуті товари.", "Catalogue and pixel in place: ads show the products people viewed."),
        steps: [w("Перегляд товару", "Product viewed"), w("Динамічна реклама", "Dynamic ad"), w("Покупка", "Purchase")],
        measure: w("ROAS, ціна покупки, середній чек.", "ROAS, cost per purchase, average order."),
        budget: "fromMedium",
      },
      {
        key: "base.local",
        title: w("Локальна реклама: дзвінок, маршрут, візит", "Local ads: call, directions, visit"),
        when: w(
          "Реклама людям поблизу з кнопкою «Подзвонити» чи «Прокласти маршрут», часто з акцією.",
          "Ads to people nearby with Call or Directions, often with a deal.",
        ),
        steps: [w("Реклама поблизу", "Nearby ad"), w("Дзвінок чи маршрут", "Call or directions"), w("Візит", "Visit")],
        measure: w("Дзвінки, маршрути, скільки купонів використали.", "Calls, directions, coupons redeemed."),
        budget: "small",
      },
    ],
  },
  {
    key: "goods",
    icon: "box",
    title: w("Товарка", "Products"),
    funnels: [
      {
        key: "goods.site-retarget",
        title: w("Сайт → покупка з ретаргетом", "Website → purchase with retargeting"),
        when: w("Є сайт з кошиком і піксель.", "There's a site with a cart and a pixel."),
        steps: [w("Широка реклама товару", "Broad product ad"), w("Кошик", "Cart"), w("Ретаргет на кинутий кошик", "Abandoned-cart retargeting"), w("Покупка", "Purchase")],
        measure: w("ROAS, ціна покупки, середній чек.", "ROAS, cost per purchase, average order."),
        budget: "fromMedium",
      },
      {
        key: "goods.direct",
        title: w("Повідомлення в Direct", "Messages in Direct"),
        when: w("Сайту нема або товар потребує консультації (розмір, колір).", "No site, or the product needs advice (size, colour)."),
        steps: [w("Відео з товаром", "Product video"), w("«Напиши в Direct»", "“Message us”"), w("Менеджер", "Manager"), w("Замовлення", "Order")],
        measure: w(
          "Ціна повідомлення, конверсія діалогу в замовлення, частка повернень.",
          "Cost per message, chat-to-order rate, share of returns.",
        ),
        budget: "fromSmall",
      },
      {
        key: "goods.cod-form",
        title: w("Лід-форма з оплатою при отриманні", "Lead form with cash on delivery"),
        when: w("Дешевий імпульсний товар.", "A cheap impulse product."),
        steps: [w("Креатив з ціною й вигодою", "Creative with price and benefit"), w("Форма", "Form"), w("Дзвінок", "Call"), w("Відправка", "Shipping")],
        measure: w("Ціна заявки, скільки замовлень викупили на пошті.", "Cost per lead, how many orders were picked up."),
        budget: "fromSmall",
      },
      {
        key: "goods.catalog",
        title: w("Каталог і динамічний ретаргет", "Catalogue and dynamic retargeting"),
        when: w("Багато товарів і робочий сайт.", "Many products and a working site."),
        steps: [w("Перегляд товару", "Product viewed"), w("Динамічна реклама", "Dynamic ad"), w("Покупка", "Purchase")],
        measure: w("ROAS по каталогу.", "Catalogue ROAS."),
        budget: "fromMedium",
      },
    ],
  },
  {
    key: "info",
    icon: "graduation",
    title: w("Інфобізнес", "Online courses"),
    funnels: [
      {
        key: "info.lead-magnet-bot",
        title: w("Лід-магніт → бот → продаж", "Lead magnet → bot → sale"),
        when: w("Курс чи консультація середньої ціни.", "A mid-priced course or consultation."),
        steps: [w("Безкоштовний матеріал", "Free material"), w("Telegram-бот чи розсилка", "Telegram bot or emails"), w("3–5 корисних повідомлень", "3–5 useful messages"), w("Пропозиція", "Offer")],
        measure: w("Ціна підписника, конверсія в оплату, окупність.", "Cost per subscriber, conversion to payment, payback."),
        budget: "fromSmall",
      },
      {
        key: "info.webinar",
        title: w("Вебінар → продаж", "Webinar → sale"),
        when: w("Дорожчий продукт, потрібна довіра.", "A pricier product that needs trust."),
        steps: [w("Реєстрація", "Sign-up"), w("Нагадування", "Reminders"), w("Ефір", "Live"), w("Пропозиція з дедлайном", "Offer with a deadline")],
        measure: w("Ціна реєстрації, явка, конверсія з ефіру.", "Cost per sign-up, attendance, live conversion."),
        budget: "fromMedium",
      },
      {
        key: "info.tripwire",
        title: w("Трипваєр → основний курс", "Tripwire → main course"),
        when: w("Є недорогий міні-продукт.", "There's a low-price mini product."),
        steps: [w("Реклама міні-продукту", "Mini product ad"), w("Оплата", "Payment"), w("Пропозиція основного курсу", "Main course offer")],
        measure: w("Окупність трипваєра, конверсія в основний продукт.", "Tripwire payback, conversion to the main product."),
        budget: "fromSmall",
      },
      {
        key: "info.video-consult",
        title: w("Прогрів відео → заявка на консультацію", "Video warm-up → consultation request"),
        when: w("Послуга експерта, наставництво.", "Expert service, mentoring."),
        steps: [w("Відео експерта", "Expert video"), w("Ретаргет", "Retargeting"), w("Заявка на консультацію", "Consultation request"), w("Оплата", "Payment")],
        measure: w("Ціна перегляду, ціна заявки, скільки консультацій стали оплатами.", "Cost per view, cost per request, consultations that paid."),
        budget: "medium",
      },
    ],
  },
  {
    key: "food",
    icon: "cup",
    title: w("Ресторан, кафе", "Restaurant, café"),
    funnels: [
      {
        key: "food.local-deal",
        title: w("Локальна реклама з акцією", "Local ads with a deal"),
        when: w("Треба людей у заклад.", "You need people in the venue."),
        steps: [w("Реклама поблизу", "Nearby ad"), w("Акція чи купон", "Deal or coupon"), w("Візит", "Visit")],
        measure: w("Скільки використали купонів, ціна візиту.", "Coupons redeemed, cost per visit."),
        budget: "small",
      },
      {
        key: "food.booking",
        title: w("Бронювання в Direct чи за дзвінком", "Booking in Direct or by phone"),
        when: w("Вечері, банкети, події.", "Dinners, banquets, events."),
        steps: [w("Реклама", "Ad"), w("Direct чи дзвінок", "Direct or call"), w("Бронювання", "Booking")],
        measure: w("Ціна повідомлення, кількість бронювань, середній чек столу.", "Cost per message, bookings, average table bill."),
        budget: "fromSmall",
      },
      {
        key: "food.events",
        title: w("Охоплення подій", "Event reach"),
        when: w("Жива музика, новий сезон, свято.", "Live music, a new season, a holiday."),
        steps: [w("Відео події", "Event video"), w("Нагадування тим, хто дивився", "Reminder to viewers"), w("Бронювання", "Booking")],
        measure: w("Охоплення поблизу, бронювання на подію.", "Nearby reach, event bookings."),
        budget: "small",
      },
      {
        key: "food.delivery",
        title: w("Доставка: каталог меню → замовлення", "Delivery: menu catalogue → order"),
        when: w("Є своя доставка чи сайт.", "There's own delivery or a site."),
        steps: [w("Каталог меню", "Menu catalogue"), w("Сайт", "Website"), w("Замовлення", "Order")],
        measure: w("Ціна замовлення, ROAS.", "Cost per order, ROAS."),
        budget: "medium",
      },
    ],
  },
  {
    key: "store",
    icon: "shop",
    title: w("Офлайн-магазин", "Offline store"),
    funnels: [
      {
        key: "store.directions",
        title: w("Локальна реклама «Прокласти маршрут»", "Local ads with Directions"),
        when: w("Магазин у місті, широкий асортимент.", "A store in town with a wide range."),
        steps: [w("Реклама поблизу", "Nearby ad"), w("Маршрут чи дзвінок", "Directions or call"), w("Покупка в магазині", "In-store purchase")],
        measure: w("Маршрути, дзвінки, продажі в дні реклами.", "Directions, calls, sales on ad days."),
        budget: "small",
      },
      {
        key: "store.stock-question",
        title: w("Повідомлення з питанням про наявність", "Messages asking about stock"),
        when: w("Дорожчі товари, потрібна консультація.", "Pricier items that need advice."),
        steps: [w("Реклама", "Ad"), w("Питання в Direct", "Question in Direct"), w("Візит", "Visit"), w("Покупка", "Purchase")],
        measure: w("Ціна повідомлення, скільки прийшли купити.", "Cost per message, how many came to buy."),
        budget: "fromSmall",
      },
      {
        key: "store.coupon",
        title: w("Акція з купоном", "Coupon deal"),
        when: w("Розпродаж, новий завіз.", "A sale, new stock."),
        steps: [w("Реклама з купоном", "Coupon ad"), w("Візит", "Visit"), w("Покупка", "Purchase")],
        measure: w("Використані купони, виручка акції.", "Coupons redeemed, deal revenue."),
        budget: "small",
      },
    ],
  },
  {
    key: "beauty",
    icon: "scissors",
    title: w("Салон краси й послуги за записом", "Beauty salon and booked services"),
    funnels: [
      {
        key: "beauty.booking",
        title: w("Запис у Direct або онлайн-запис", "Booking in Direct or online"),
        when: w("Стрижки, манікюр, косметологія.", "Haircuts, nails, cosmetology."),
        steps: [w("Роботи «до і після»", "Before and after"), w("«Записатися»", "“Book”"), w("Запис", "Appointment"), w("Візит", "Visit")],
        measure: w("Ціна запису, скільки дійшли, скільки повернулися вдруге.", "Cost per booking, show-ups, repeat visits."),
        budget: "small",
      },
      {
        key: "beauty.first-visit",
        title: w("Лід-форма на першу процедуру зі знижкою", "Lead form for a discounted first visit"),
        when: w("Треба нові клієнти.", "You need new clients."),
        steps: [w("Реклама зі знижкою", "Discount ad"), w("Форма", "Form"), w("Перший візит", "First visit"), w("Повторний візит", "Repeat visit")],
        measure: w("Ціна заявки, конверсія у візит, повторні візити.", "Cost per lead, lead-to-visit rate, repeat visits."),
        budget: "small",
      },
      {
        key: "beauty.expert-video",
        title: w("Прогрів експертними відео → запис на дорогу процедуру", "Expert videos → booking a premium treatment"),
        when: w("Процедури з високим чеком.", "High-ticket treatments."),
        steps: [w("Експертне відео", "Expert video"), w("Ретаргет", "Retargeting"), w("Запис", "Booking")],
        measure: w("Ціна перегляду, ціна запису.", "Cost per view, cost per booking."),
        budget: "medium",
      },
    ],
  },
  {
    key: "hotel",
    icon: "bed",
    title: w("Готелі", "Hotels"),
    funnels: [
      {
        key: "hotel.direct-booking",
        title: w("Пряме бронювання на сайті", "Direct booking on the site"),
        when: w("Є модуль бронювання й піксель.", "There's a booking module and a pixel."),
        steps: [w("Відео номерів і відпочинку", "Rooms and stay video"), w("Сайт", "Website"), w("Ретаргет на тих, хто дивився дати", "Retarget date viewers"), w("Бронювання", "Booking")],
        measure: w("Ціна бронювання, ROAS, середня кількість ночей.", "Cost per booking, ROAS, average nights."),
        budget: "fromMedium",
      },
      {
        key: "hotel.dates-question",
        title: w("Повідомлення з питанням про дати", "Messages asking about dates"),
        when: w("Клієнти хочуть уточнити ціну й вільні номери.", "Guests want to check prices and free rooms."),
        steps: [w("Реклама", "Ad"), w("Питання про дати", "Dates question"), w("Менеджер", "Manager"), w("Бронювання", "Booking")],
        measure: w("Ціна повідомлення, конверсія в бронювання.", "Cost per message, message-to-booking rate."),
        budget: "fromSmall",
      },
      {
        key: "hotel.seasonal",
        title: w("Сезонна пропозиція з ретаргетом", "Seasonal offer with retargeting"),
        when: w("Свята, «раннє бронювання», спа-пакети.", "Holidays, early booking, spa packages."),
        steps: [w("Охоплення", "Reach"), w("Ретаргет з пропозицією і дедлайном", "Retargeting with offer and deadline"), w("Бронювання", "Booking")],
        measure: w("Бронювання за пропозицією, виручка.", "Bookings from the offer, revenue."),
        budget: "medium",
      },
      {
        key: "hotel.events",
        title: w("Лід-форма на події й корпоративи", "Lead form for events and corporate"),
        when: w("Конференц-зал, весілля.", "Conference hall, weddings."),
        steps: [w("Реклама", "Ad"), w("Форма", "Form"), w("Зустріч", "Meeting"), w("Підписана подія", "Signed event")],
        measure: w("Ціна заявки, кількість підписаних подій.", "Cost per lead, events signed."),
        budget: "fromSmall",
      },
    ],
  },
  {
    key: "realty",
    icon: "house",
    title: w("Нерухомість, будівництво, дорогі послуги", "Real estate, construction, premium services"),
    funnels: [
      {
        key: "realty.quiz",
        title: w("Квіз → заявка", "Quiz → lead"),
        when: w("Будинки, ремонт, вікна, меблі на замовлення.", "Houses, renovation, windows, custom furniture."),
        steps: [w("Реклама", "Ad"), w("Квіз: площа, бюджет, терміни", "Quiz: area, budget, timing"), w("Дзвінок", "Call"), w("Зустріч", "Meeting"), w("Договір", "Contract")],
        measure: w("Ціна заявки, скільки дійшли до зустрічі, скільки підписали.", "Cost per lead, meetings, contracts signed."),
        budget: "fromMedium",
      },
      {
        key: "realty.consultation",
        title: w("Прогрів → консультація", "Warm-up → consultation"),
        when: w("Довге рішення про покупку.", "A long buying decision."),
        steps: [w("Відео об'єктів і процесу", "Project and process video"), w("Ретаргет", "Retargeting"), w("Зустріч чи огляд", "Meeting or viewing"), w("Продаж", "Sale")],
        measure: w("Ціна перегляду, ціна зустрічі, продажі.", "Cost per view, cost per meeting, sales."),
        budget: "mediumOrLarge",
      },
      {
        key: "realty.catalog-magnet",
        title: w("Лід-магніт: каталог чи прорахунок", "Lead magnet: catalogue or estimate"),
        when: w("Клієнт порівнює варіанти.", "The client is comparing options."),
        steps: [w("«Отримай каталог і ціни»", "“Get the catalogue and prices”"), w("Контакт", "Contact"), w("Менеджер", "Manager"), w("Зустріч", "Meeting")],
        measure: w("Ціна контакту, конверсія в зустріч.", "Cost per contact, contact-to-meeting rate."),
        budget: "fromMedium",
      },
    ],
  },
];

const BY_KEY = new Map(FUNNEL_NICHES.flatMap((niche) => niche.funnels.map((funnel) => [funnel.key, { niche, funnel }] as const)));

/** The funnel a campaign points at, with its niche; undefined for an unknown or removed key. */
export function findFunnel(key: string | null | undefined): { niche: Niche; funnel: Funnel } | undefined {
  return key ? BY_KEY.get(key) : undefined;
}
