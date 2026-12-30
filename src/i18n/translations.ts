export type SiteLang = "ka" | "en" | "ru";

export function detectLangFromPathname(pathname: string): SiteLang {
  if (/^\/en(\/|$)/i.test(pathname)) return "en";
  if (/^\/ru(\/|$)/i.test(pathname)) return "ru";
  return "ka";
}

export function stripLangPrefix(pathname: string): string {
  const clean = pathname.replace(/^\/(en|ru)(?=\/|$)/i, "");
  return clean || "/";
}

/**
 * Stage 1 multilingual route matcher: returns true for all public hubs and
 * catalogues that ship in Georgian (/...), English (/en/...) and Russian (/ru/...).
 * Individual services are multilingual. /mechanic/:id, /blog/:slug, /vacancy/:id and private
 * auth/dashboard paths remain single-URL in Stage 1 so hreflang never 404s.
 */
export function hasMultilingualAlternate(rawPath: string): boolean {
  const base = stripLangPrefix(rawPath.split(/[?#]/)[0]).replace(/\/+$/, "") || "/";
  if (base === "/") return true;
  const patterns = [
    /^\/(services|category|brand|evakuatori|servisi|fuel-importers|map|about|contact|request)$/,
    /^\/evakuatori\/[a-z0-9-]+$/,
    /^\/servisi\/[a-z0-9-]+$/,
    /^\/category\/[a-z0-9-]+$/,
    /^\/category\/[a-z0-9-]+\/city\/[a-z0-9-]+$/,
    /^\/city\/[a-z0-9-]+$/,
    /^\/brand\/[a-z0-9-]+$/,
    /^\/brand\/[a-z0-9-]+\/model\/[a-z0-9]+(?:\/service\/[a-z0-9-]+)?$/,
    /^\/service\/[a-z0-9-]+$/,
    /^\/fuel-prices\/.+$/,
    /^\/map\/(chargers|stations)$/,
  ];
  return patterns.some((re) => re.test(base));
}

export function localizePath(path: string, lang: SiteLang): string {
  if (!path || !path.startsWith("/")) return path;
  const [pathname, suffix = ""] = path.split(/(?=[?#])/);
  const base = stripLangPrefix(pathname);
  if (lang === "ka" || !hasMultilingualAlternate(base)) {
    return `${base}${suffix}`;
  }
  return base === "/" ? `/${lang}${suffix}` : `/${lang}${base}${suffix}`;
}

export function getHreflangAlternates(canonicalUrl: string): {
  ka: string;
  en?: string;
  ru?: string;
} {
  try {
    const parsed = new URL(canonicalUrl);
    const base = stripLangPrefix(parsed.pathname).replace(/\/+$/, "") || "/";
    const kaUrl = `https://fixup.ge${base === "/" ? "/" : base}`;
    if (!hasMultilingualAlternate(base)) {
      return { ka: canonicalUrl };
    }
    const enUrl = `https://fixup.ge/en${base === "/" ? "" : base}`;
    const ruUrl = `https://fixup.ge/ru${base === "/" ? "" : base}`;
    return { ka: kaUrl, en: enUrl, ru: ruUrl };
  } catch {
    return { ka: canonicalUrl };
  }
}

export const CATEGORY_TRANSLATIONS_BY_SLUG: Record<
  string,
  { ka: string; en: string; ru: string; descEn: string; descRu: string }
> = {
  "dzravis-sheketeba": {
    ka: "ძრავის შეკეთება",
    en: "Engine Repair & Rebuild",
    ru: "Ремонт двигателя (моторист)",
    descEn: "Engine diagnostics, timing chain & belt replacement, head gasket repair, and full engine rebuilds.",
    descRu: "Диагностика и капремонт двигателя, замена цепи и ремня ГРМ, прокладки ГБЦ, ремонт бензиновых и дизельных моторов.",
  },
  "gadatsemata-kolopi": {
    ka: "გადაცემათა კოლოფი",
    en: "Transmission & Gearbox Repair",
    ru: "Ремонт АКПП, вариаторов и КПП",
    descEn: "Automatic, CVT, DSG/DCT, hybrid e-CVT and manual gearbox diagnostics, fluid change, and repair.",
    descRu: "Диагностика и ремонт автоматических коробок передач (АКПП), вариаторов (CVT), роботов DSG/DCT и гибридных трансмиссий.",
  },
  "savali-natsilis-sheketeba": {
    ka: "სავალი ნაწილის შეკეთება",
    en: "Suspension & Brake Repair",
    ru: "Ремонт ходовой части и тормозов",
    descEn: "Shock absorbers, control arms, bushings, wheel bearings, brake pads, and rotor resurfacing.",
    descRu: "Диагностика и ремонт подвески (ходовой), замена амортизаторов, рычагов, сайлентблоков, тормозных колодок и проточка дисков.",
  },
  "zetis-shetsvla": {
    ka: "ზეთის შეცვლა",
    en: "Oil & Filter Change",
    ru: "Замена масла и фильтров",
    descEn: "Engine oil, transmission fluid, oil, air, and cabin filter replacement.",
    descRu: "Быстрая замена моторного масла, масла в коробке передач (АКПП/вариаторе), масляного, воздушного и салонного фильтров.",
  },
  "vulkanizatsia": {
    ka: "ვულკანიზაცია",
    en: "Tire Repair & Vulcanization 24/7",
    ru: "Шиномонтаж 24/7 и ремонт шин",
    descEn: "24/7 tire puncture repair, seasonal tire swap, wheel balancing, and mobile tire service.",
    descRu: "Круглосуточный и выездной шиномонтаж, ремонт проколов и боковых порезов, сезонная переобувка и балансировка колёс.",
  },
  "eleqtrooba": {
    ka: "ელექტროობა",
    en: "Auto Electrician & Wiring",
    ru: "Автоэлектрик и электроника",
    descEn: "Automotive wiring repair, ECU/BCM programming, battery drain diagnostics, and mobile auto electrician.",
    descRu: "Услуги автоэлектрика (в том числе с выездом), ремонт проводки, программирование блоков ECU/BCM, поиск утечки тока.",
  },
  "diagnostika": {
    ka: "დიაგნოსტიკა",
    en: "Computer Car Diagnostics",
    ru: "Компьютерная диагностика авто",
    descEn: "Full OBD2 & dealer-level computer scanning, Check Engine diagnostics, and pre-purchase car inspection.",
    descRu: "Полная компьютерная диагностика всех электронных блоков, проверка Check Engine и выездная проверка авто перед покупкой.",
  },
  "manqanis-saloni": {
    ka: "მანქანის სალონი",
    en: "Car Interior & Upholstery",
    ru: "Перетяжка и реставрация салона",
    descEn: "Steering wheel, headliner, dashboard, and leather seat reupholstery and restoration.",
    descRu: "Перетяжка руля, потолка, торпедо и сидений кожей и алькантарой, реставрация салона автомобиля.",
  },
  "hibriduli-sistema": {
    ka: "ჰიბრიდული სისტემა",
    en: "Hybrid System & Battery Service",
    ru: "Ремонт гибридов и ВВБ батарей",
    descEn: "Hybrid battery testing & cell replacement, cooling fan cleaning, inverter, and ABS actuator repair.",
    descRu: "Диагностика и ремонт гибридной системы (Prius, Camry, Fusion, Volt, Lexus), замена элементов батареи, чистка кулера и инвертора.",
  },
  "samghebro-samushaoebi": {
    ka: "სამღებრო სამუშაოები",
    en: "Auto Painting & Body Refinishing",
    ru: "Покраска автомобиля (малярные работы)",
    descEn: "Spray-booth car painting, computer color matching, bumper and panel painting.",
    descRu: "Локальная и полная покраска автомобиля в камере, компьютерный подбор краски, покраска бамперов и кузовных деталей.",
  },
  "satunuqe-samushaoebi": {
    ka: "სათუნუქე სამუშაოები",
    en: "Bodywork, Frame & Paintless Dent Repair",
    ru: "Кузовной ремонт, стапель и PDR",
    descEn: "Collision repair, frame straightening, aluminum panel repair, and Paintless Dent Repair (PDR).",
    descRu: "Кузовной ремонт любой сложности, вытяжка геометрии на стапеле (роботе), удаление вмятин без покраски (PDR).",
  },
  "plasmasis-aghdgena": {
    ka: "პლასმასის აღდგენა",
    en: "Bumper & Plastic Welding Repair",
    ru: "Ремонт бамперов и пайка пластика",
    descEn: "Cracked bumper restoration, headlight tab welding, and automotive plastic repair.",
    descRu: "Восстановление и термосварка бамперов, креплений фар и пластиковых деталей кузова.",
  },
  "parebis-aghdgena": {
    ka: "ფარების აღდგენა",
    en: "Headlight Restoration & Bi-LED Upgrade",
    ru: "Полировка, ремонт фар и установка Bi-LED",
    descEn: "Headlight polishing, condensation sealing, beam alignment, and Bi-LED projector lens installation.",
    descRu: "Полировка и герметизация запотевших фар, регулировка света для техосмотра и установка Bi-LED линз.",
  },
  "saqare-minebi": {
    ka: "საქარე მინები",
    en: "Windshield Replacement & Chip Repair",
    ru: "Замена и ремонт лобовых стёкол",
    descEn: "Windshield, side and rear auto glass replacement (in-shop or mobile) and rock chip repair.",
    descRu: "Замена лобового, бокового и заднего автостекла (в сервисе и с выездом), ремонт сколов и трещин полимером.",
  },
  "kondintsioneri-preoni": {
    ka: "კონდინციონერი / ფრეონი",
    en: "Car A/C Recharge (Freon) & Repair",
    ru: "Заправка и ремонт автокондиционеров",
    descEn: "A/C leak testing, R134a & R1234yf freon recharge (including hybrid/EV POE oil), and compressor repair.",
    descRu: "Диагностика утечек, заправка фреоном R134a и R1234yf (включая гибриды и электромобили) и ремонт компрессоров.",
  },
  "qimtsmenda": {
    ka: "ქიმწმენდა",
    en: "Car Interior Dry Cleaning",
    ru: "Химчистка салона автомобиля",
    descEn: "Deep antibacterial steam & extractor interior cleaning, stain & odor removal.",
    descRu: "Глубокая антибактериальная химчистка салона с профессиональной сушкой и озонацией.",
  },
  "tsqlis-sistema": {
    ka: "წყლის სისტემა",
    en: "Cooling System & Heater Core Flush",
    ru: "Промывка печки и ремонт системы охлаждения",
    descEn: "Radiator repair, machine heater core flushing, water pump, thermostat, and antifreeze replacement.",
    descRu: "Аппаратная промывка радиатора печки без снятия торпедо, замена антифриза, термостата, помпы и ремонт радиаторов.",
  },
  "polireba": {
    ka: "პოლირება",
    en: "Car Polishing & Scratch Removal",
    ru: "Полировка кузова и керамика",
    descEn: "Multi-stage paint correction, scratch removal, and ceramic coating.",
    descRu: "Восстановительная и абразивная полировка кузова, удаление царапин и нанесение нанокерамики.",
  },
  "minebis-damuqeba": {
    ka: "მინების დამუქება",
    en: "Window Tinting",
    ru: "Тонировка стёкол автомобиля",
    descEn: "Legal ceramic & athermal UV/IR window tinting and old film removal.",
    descRu: "Тонировка автостёкол по стандартам Грузии, атермальная керамическая плёнка и снятие старой тонировки.",
  },
  "diskebis-sheghebvaaghdgena": {
    ka: "დისკების შეღებვა/აღდგენა",
    en: "Alloy Wheel Straightening & Powder Coating",
    ru: "Правка, сварка аргоном и покраска дисков",
    descEn: "Hydraulic wheel straightening, argon welding, sandblasting, and powder coating.",
    descRu: "Рихтовка литых дисков на стенде, аргонная сварка трещин, пескоструй и порошковая покраска.",
  },
  "karis-gagheba": {
    ka: "კარის გაღება",
    en: "24/7 Car Lockout & Door Unlocking",
    ru: "Вскрытие закрытых авто 24/7 без повреждений",
    descEn: "Damage-free emergency car door and trunk unlocking 24/7.",
    descRu: "Аварийное открытие заблокированных дверей, багажника и капота автомобиля 24/7 без повреждения замка.",
  },
  "saghebavebis-shezaveba": {
    ka: "საღებავების შეზავება",
    en: "Computer Auto Paint Mixing",
    ru: "Компьютерный подбор автоэмалей",
    descEn: "Spectrophotometer color matching and automotive paint supply.",
    descRu: "Точный компьютерный подбор автокраски по коду и спектрофотометру.",
  },
  "piris-gadakvra": {
    ka: "ფირის გადაკვრა",
    en: "Car Vinyl Wrap & PPF Paint Protection",
    ru: "Оклейка плёнкой (PPF бронеплёнка, антихром, винил)",
    descEn: "Clear PPF paint protection film, chrome delete (antichrome), color wraps, and white taxi wraps.",
    descRu: "Оклейка антигравийной полиуретановой плёнкой (PPF), антихром, цветной винил и белая плёнка для такси.",
  },
  "dashlilebi": {
    ka: "დაშლილები",
    en: "Used Auto Parts & Salvage Yards",
    ru: "Авторазборки и б/у запчасти",
    descEn: "Original used engines, gearboxes, body panels, hybrid batteries, and electronics across Tbilisi & Georgia.",
    descRu: "Оригинальные б/у автозапчасти с разборок Тбилиси (Исани, Фейкреби, Элиава, Дигоми) и Грузии: двигатели, КПП, кузовщина.",
  },
  "akhali-natsilebi": {
    ka: "ახალი ნაწილები",
    en: "New Auto Parts Store & Ordering",
    ru: "Новые автозапчасти (в наличии и под заказ)",
    descEn: "OEM and aftermarket new auto parts matched by VIN code.",
    descRu: "Подбор и заказ новых оригинальных и аналоговых автозапчастей по VIN-коду.",
  },
  "sachis-sistema": {
    ka: "საჭის სისტემა",
    en: "Steering Rack & Power Steering Repair",
    ru: "Ремонт рулевых реек и ГУР",
    descEn: "Electric (EPS) and hydraulic steering rack rebuilding and power steering pump repair.",
    descRu: "Реставрация электрических и гидравлических рулевых реек с гарантией, ремонт насосов ГУР.",
  },
  "vizualuri-detalebi": {
    ka: "ვიზუალური დეტალები",
    en: "Body Kits & Exterior Trim",
    ru: "Внешний тюнинг и кузовной обвес",
    descEn: "Spoilers, grilles, bumpers, diffusers, and exterior styling accessories.",
    descRu: "Установка обвесов, спойлеров, решёток радиатора и декоративных элементов кузова.",
  },
  "tuningi": {
    ka: "ტუნინგი",
    en: "Car Tuning & ECU Remapping",
    ru: "Чип-тюнинг и дооснащение авто",
    descEn: "Stage 1/2 ECU tuning, exhaust upgrades, and performance modifications.",
    descRu: "Чип-тюнинг двигателя, доработка выхлопа и дооснащение автомобилей.",
  },
  "gamonabolqvis-sistema": {
    ka: "გამონაბოლქვის სისტემა",
    en: "Exhaust, Muffler & DPF Cleaning",
    ru: "Ремонт глушителей, чистка DPF (сажевого фильтра) и EGR",
    descEn: "DPF particulate filter machine cleaning, EGR cleaning, muffler and exhaust welding.",
    descRu: "Аппаратная промывка сажевого фильтра (DPF) и EGR, сварка гофры, резонаторов и глушителей.",
  },
  "tvlebis-sheqra": {
    ka: "თვლების შეყრა",
    en: "3D Wheel Alignment (Camber & Toe)",
    ru: "3D развал-схождение колёс",
    descEn: "Precision 3D computer wheel alignment for front and rear axles.",
    descRu: "Компьютерный 3D развал-схождение передней и задней оси для легковых авто, кроссоверов и микроавтобусов.",
  },
  "tsvis-sistema": {
    ka: "წვის სისტემა",
    en: "Fuel Injectors, Turbo & Diesel Service",
    ru: "Чистка форсунок, ремонт турбин и топливной системы",
    descEn: "Fuel injector bench cleaning, diesel Common Rail testing, turbocharger rebuild, and fuel pump replacement.",
    descRu: "Стендовая промывка бензиновых и дизельных форсунок, ремонт турбин, ТНВД и замена бензонасоса.",
  },
  "katalizatoris-servisi": {
    ka: "კატალიზატორის სერვისი",
    en: "Catalytic Converter & CO Emissions Prep",
    ru: "Ремонт и установка катализаторов, настройка CO",
    descEn: "Universal Euro 4/5 catalytic converter installation and CO emissions tuning for vehicle inspection.",
    descRu: "Установка и промывка катализаторов, проверка газоанализатором и снижение CO для прохождения техосмотра.",
  },
  "gazis-sistemis-montazhisheketeba": {
    ka: "გაზის სისტემის მონტაჟი/შეკეთება",
    en: "LPG & CNG Autogas Installation & Repair",
    ru: "Установка и ремонт ГБО (газа LPG / CNG)",
    descEn: "4th & 5th generation LPG/CNG autogas installation, filter replacement, computer calibration, and inspection prep.",
    descRu: "Установка, компьютерная регулировка и ремонт газобаллонного оборудования (пропан LPG и метан CNG), замена фильтров.",
  },
  "dinamos-da-starteris-sheketeba": {
    ka: "დინამოს და სტარტერის შეკეთება",
    en: "Starter & Alternator Repair",
    ru: "Ремонт стартеров и генераторов",
    descEn: "Starter motor and alternator bench testing, brush, voltage regulator, bearing, and bendix replacement.",
    descRu: "Снятие, стендовая проверка и ремонт стартеров и генераторов с гарантией.",
  },
  "manqanis-gasaghebi": {
    ka: "მანქანის გასაღები",
    en: "Car Key Cutting & Smart Key Programming",
    ru: "Изготовление и программирование автоключей",
    descEn: "Lost transponder & Smart Keyless key programming, key cutting, and ignition lock repair.",
    descRu: "Восстановление утерянных чип-ключей и Smart-ключей с выездом, нарезка лезвия и ремонт замков зажигания.",
  },
  "airbagi": {
    ka: "აირბაგი",
    en: "Airbag (SRS) & Seatbelt Restoration",
    ru: "Восстановление подушек безопасности (Airbag / SRS)",
    descEn: "SRS airbag module Crash Data reset, airbag restoration, and seatbelt pretensioner repair.",
    descRu: "Реставрация подушек безопасности (SRS Airbag), разблокировка ремней и прошивка блока SRS после ДТП.",
  },
  "akumulatori": {
    ka: "აკუმულატორი",
    en: "Car Battery Jump Start & Delivery 24/7",
    ru: "Прикурить авто 24/7, доставка и замена аккумуляторов",
    descEn: "24/7 safe booster jump start, battery testing, trade-in discount, and on-site installation.",
    descRu: "Безопасный запуск двигателя бустером 24/7, продажа и доставка аккумуляторов с установкой и скидкой за старый АКБ.",
  },
  "aalebis-santlebi": {
    ka: "აალების სანთლები",
    en: "Spark Plugs & Ignition Coils Replacement",
    ru: "Замена свечей и катушек зажигания",
    descEn: "Iridium/platinum spark plug and ignition coil testing and replacement.",
    descRu: "Диагностика пропусков зажигания, замена свечей и катушек зажигания.",
  },
  "diteilingi": {
    ka: "დითეილინგი",
    en: "Full Auto Detailing Studio",
    ru: "Детейлинг студия (керамика, полировка, химчистка)",
    descEn: "Complete interior & exterior detailing, ceramic coating, engine bay detailing, and PPF.",
    descRu: "Комплексный детейлинг автомобиля: глубокая очистка, полировка, защитные керамические покрытия и уход за кожей.",
  },
  "dazianebuli-avtomobilis-sruli-aghdgena": {
    ka: "დაზიანებული ავტომობილის სრული აღდგენა",
    en: "Turnkey Salvage & Auction Car Rebuild",
    ru: "Восстановление авто из США под ключ",
    descEn: "End-to-end restoration of US auction vehicles: bodywork, parts sourcing, painting, SRS, and inspection prep.",
    descRu: "Полное восстановление автомобилей с аукционов США (Copart / IAAI) под ключ в одном автосервисе.",
  },
};

const CATEGORY_BY_KA_NAME = new Map(
  Object.entries(CATEGORY_TRANSLATIONS_BY_SLUG).flatMap(([slug, val]) => {
    const pairs: [string, { slug: string } & typeof val][] = [[val.ka, { slug, ...val }]];
    if (slug === "kondintsioneri-preoni") {
      pairs.push(["კონდინციონერი (ფრეონი)", { slug, ...val }]);
      pairs.push(["კონდიციონერი (ფრეონი)", { slug, ...val }]);
    }
    return pairs;
  }),
);

export function translateCategoryName(kaNameOrSlug: string | undefined | null, lang: SiteLang): string {
  if (!kaNameOrSlug) return "";
  if (lang === "ka") return CATEGORY_TRANSLATIONS_BY_SLUG[kaNameOrSlug]?.ka || kaNameOrSlug;
  const bySlug = CATEGORY_TRANSLATIONS_BY_SLUG[kaNameOrSlug];
  if (bySlug) return bySlug[lang];
  const byKa = CATEGORY_BY_KA_NAME.get(kaNameOrSlug.trim());
  if (byKa) return byKa[lang];
  return kaNameOrSlug;
}

export function getCategoryLocalizedDescription(slug: string, lang: SiteLang, fallbackKa?: string | null): string {
  const entry = CATEGORY_TRANSLATIONS_BY_SLUG[slug];
  if (!entry) return fallbackKa || "";
  if (lang === "en") return entry.descEn;
  if (lang === "ru") return entry.descRu;
  return fallbackKa || entry.ka;
}

export const CITY_TRANSLATIONS: Record<
  string,
  { ka: string; en: string; ru: string; locKa: string; locEn: string; locRu: string }
> = {
  tbilisi: { ka: "თბილისი", en: "Tbilisi", ru: "Тбилиси", locKa: "თბილისში", locEn: "in Tbilisi", locRu: "в Тбилиси" },
  rustavi: { ka: "რუსთავი", en: "Rustavi", ru: "Рустави", locKa: "რუსთავში", locEn: "in Rustavi", locRu: "в Рустави" },
  kutaisi: { ka: "ქუთაისი", en: "Kutaisi", ru: "Кутаиси", locKa: "ქუთაისში", locEn: "in Kutaisi", locRu: "в Кутаиси" },
  mtskheta: { ka: "მცხეთა", en: "Mtskheta", ru: "Мцхета", locKa: "მცხეთაში", locEn: "in Mtskheta", locRu: "в Мцхете" },
  batumi: { ka: "ბათუმი", en: "Batumi", ru: "Батуми", locKa: "ბათუმში", locEn: "in Batumi", locRu: "в Батуми" },
  chokhatauri: { ka: "ჩოხატაური", en: "Chokhatauri", ru: "Чохатаури", locKa: "ჩოხატაურში", locEn: "in Chokhatauri", locRu: "в Чохатаури" },
  zugdidi: { ka: "ზუგდიდი", en: "Zugdidi", ru: "Зугдиди", locKa: "ზუგდიდში", locEn: "in Zugdidi", locRu: "в Зугдиди" },
  gori: { ka: "გორი", en: "Gori", ru: "Гори", locKa: "გორში", locEn: "in Gori", locRu: "в Гори" },
  poti: { ka: "ფოთი", en: "Poti", ru: "Поти", locKa: "ფოთში", locEn: "in Poti", locRu: "в Поти" },
  khashuri: { ka: "ხაშური", en: "Khashuri", ru: "Хашури", locKa: "ხაშურში", locEn: "in Khashuri", locRu: "в Хашури" },
  samtredia: { ka: "სამტრედია", en: "Samtredia", ru: "Самтредиа", locKa: "სამტრედიაში", locEn: "in Samtredia", locRu: "в Самтредиа" },
  ozurgeti: { ka: "ოზურგეთი", en: "Ozurgeti", ru: "Озургети", locKa: "ოზურგეთში", locEn: "in Ozurgeti", locRu: "в Озургети" },
  telavi: { ka: "თელავი", en: "Telavi", ru: "Телави", locKa: "თელავში", locEn: "in Telavi", locRu: "в Телави" },
  zestaponi: { ka: "ზესტაფონი", en: "Zestaponi", ru: "Зестафони", locKa: "ზესტაფონში", locEn: "in Zestaponi", locRu: "в Зестафони" },
  borjomi: { ka: "ბორჯომი", en: "Borjomi", ru: "Боржоми", locKa: "ბორჯომში", locEn: "in Borjomi", locRu: "в Боржоми" },
  kobuleti: { ka: "ქობულეთი", en: "Kobuleti", ru: "Кобулети", locKa: "ქობულეთში", locEn: "in Kobuleti", locRu: "в Кобулети" },
  akhaltsikhe: { ka: "ახალციხე", en: "Akhaltsikhe", ru: "Ахалцихе", locKa: "ახალციხეში", locEn: "in Akhaltsikhe", locRu: "в Ахалцихе" },
  sighnaghi: { ka: "სიღნაღი", en: "Sighnaghi", ru: "Сигнахи", locKa: "სიღნაღში", locEn: "in Sighnaghi", locRu: "в Сигнахи" },
};

const CITY_BY_KA = new Map(Object.values(CITY_TRANSLATIONS).map((c) => [c.ka, c]));

export function translateCityName(slugOrKa: string | undefined | null, lang: SiteLang): string {
  if (!slugOrKa) return "";
  const entry = CITY_TRANSLATIONS[slugOrKa.toLowerCase()] || CITY_BY_KA.get(slugOrKa.trim());
  if (!entry) return slugOrKa;
  return entry[lang];
}

export function translateCityLocative(slugOrKa: string | undefined | null, lang: SiteLang): string {
  if (!slugOrKa) return "";
  const entry = CITY_TRANSLATIONS[slugOrKa.toLowerCase()] || CITY_BY_KA.get(slugOrKa.trim());
  if (!entry) return slugOrKa;
  return lang === "en" ? entry.locEn : lang === "ru" ? entry.locRu : entry.locKa;
}

export const DISTRICT_TRANSLATIONS: Record<string, { ka: string; en: string; ru: string }> = {
  "ვაკე": { ka: "ვაკე", en: "Vake", ru: "Ваке" },
  "საბურთალო": { ka: "საბურთალო", en: "Saburtalo", ru: "Сабуртало" },
  "ვერე": { ka: "ვერე", en: "Vere", ru: "Вере" },
  "გლდანი": { ka: "გლდანი", en: "Gldani", ru: "Глдани" },
  "ვარკეთილი": { ka: "ვარკეთილი", en: "Varketili", ru: "Варкетили" },
  "დიღომი": { ka: "დიღომი", en: "Dighomi", ru: "Дигоми" },
  "დიდი დიღომი": { ka: "დიდი დიღომი", en: "Didi Dighomi", ru: "Диди Дигоми" },
  "დიდუბე": { ka: "დიდუბე", en: "Didube", ru: "Дидубе" },
  "ნაძალადევი": { ka: "ნაძალადევი", en: "Nadzaladevi", ru: "Надзаладеви" },
  "სამგორი": { ka: "სამგორი", en: "Samgori", ru: "Самгори" },
  "ისანი": { ka: "ისანი", en: "Isani", ru: "Исани" },
  "ჩუღურეთი": { ka: "ჩუღურეთი", en: "Chughureti", ru: "Чугурети" },
  "ორთაჭალა": { ka: "ორთაჭალა", en: "Ortachala", ru: "Ортачала" },
  "ავჭალა": { ka: "ავჭალა", en: "Avchala", ru: "Авчала" },
  "ფონიჭალა": { ka: "ფონიჭალა", en: "Ponichala", ru: "Поничала" },
  "ვაზისუბანი": { ka: "ვაზისუბანი", en: "Vazisubani", ru: "Вазисубани" },
  "ავლაბარი": { ka: "ავლაბარი", en: "Avlabari", ru: "Авлабари" },
  "ძველი თბილისი": { ka: "ძველი თბილისი", en: "Old Tbilisi", ru: "Старый Тбилиси" },
  "აბანოთუბანი": { ka: "აბანოთუბანი", en: "Abanotubani", ru: "Абанотубани" },
  "ვაშლიჯვარი": { ka: "ვაშლიჯვარი", en: "Vashlijvari", ru: "Вашлиджвари" },
  "მთაწმინდა": { ka: "მთაწმინდა", en: "Mtatsminda", ru: "Мтацминда" },
  "კრწანისი": { ka: "კრწანისი", en: "Krtsanisi", ru: "Крцаниси" },
  "ლილო": { ka: "ლილო", en: "Lilo", ru: "Лило" },
  "სანზონა": { ka: "სანზონა", en: "Sanzona", ru: "Санзона" },
  "თემქა": { ka: "თემქა", en: "Temka", ru: "Темка" },
  "მუხიანი": { ka: "მუხიანი", en: "Mukhiani", ru: "Мухиани" },
  "სოლოლაკი": { ka: "სოლოლაკი", en: "Sololaki", ru: "Сололаки" },
  "ნუცუბიძე": { ka: "ნუცუბიძე", en: "Nutsubidze", ru: "Нуцубидзе" },
  "ბაგები": { ka: "ბაგები", en: "Bagebi", ru: "Багеби" },
  "აფრიკა": { ka: "აფრიკა", en: "Afrika", ru: "Африка" },
  "ზაჰესი": { ka: "ზაჰესი", en: "Zahesi", ru: "Загеси" },
  "წყნეთი": { ka: "წყნეთი", en: "Tskneti", ru: "Цхнети" },
};

export function translateDistrictName(kaName: string | undefined | null, lang: SiteLang): string {
  if (!kaName || lang === "ka") return kaName || "";
  return DISTRICT_TRANSLATIONS[kaName.trim()]?.[lang] || kaName;
}

export const UI_STRINGS = {
  ka: {
    home: "მთავარი",
    services: "სერვისები",
    map: "რუკა",
    fuelPrices: "საწვავის ფასები",
    blog: "ბლოგი",
    categories: "კატეგორიები",
    brands: "მარკები",
    evacuator247: "ევაკუატორი 24/7",
    mobileMechanic: "ხელოსანი გამოძახებით",
    advertise: "რეკლამა",
    todayCheapest: "დღეს · იაფი",
    addService: "+ სერვისის დამატება",
    signIn: "შესვლა",
    signUp: "რეგისტრაცია",
    profile: "პროფილი",
    settings: "პარამეტრები",
    signOut: "გამოსვლა",
    savedServices: "შენახული სერვისები",
    menu: "მენიუ",
    close: "დახურვა",
    fuelShort: "საწვავი",
    call: "დარეკვა",
    details: "ვრცლად",
    onSite: "ადგილზე მისვლა",
    locationNotSet: "მდებარეობა შეთანხმებით",
    loading: "იტვირთება...",
    foundServices: (n: number) => `ნაპოვნია ${n} სერვისი`,
    showMore: "მეტის ჩვენება",
    allServices: "ყველა ავტოსერვისი",
    emergency247: "24/7 სასწრაფო სერვისები",
    findMechanics: "ხელოსნების ძიება",
    evChargersMap: "ელექტრო დამტენების რუკა",
    gasStationsMap: "ბენზინგასამართი სადგურები",
    orderParts: "ავტონაწილების შეკვეთა",
    vacancies: "ავტო ვაკანსიები",
    aboutUs: "ჩვენ შესახებ",
    contact: "კონტაქტი",
    quickLinks: "სწრაფი ბმულები",
    topCategories: "პოპულარული კატეგორიები",
    topBrands: "პოპულარული მარკები",
    usersSection: "მომხმარებლები",
    mechanicReg: "ხელოსნის რეგისტრაცია",
    customerReg: "მომხმარებლის რეგისტრაცია",
    dashboard: "პირადი კაბინეტი",
    joinFixup: "შემოუერთდით FixUp-ს",
    footerTagline: "პლატფორმა, რომელიც აკავშირებს ავტომობილის ხელოსნებს და მომხმარებლებს. იპოვეთ საუკეთესო ხელოსანი თქვენი ავტომობილისთვის.",
    tbilisiGeorgia: "თბილისი, საქართველო",
    rightsReserved: "ყველა უფლება დაცულია.",
  },
  en: {
    home: "Home",
    services: "Auto Services",
    map: "Map",
    fuelPrices: "Fuel Prices",
    blog: "Blog",
    categories: "Categories",
    brands: "Car Brands",
    evacuator247: "24/7 Tow Truck",
    mobileMechanic: "Mobile Mechanic",
    advertise: "Advertise",
    todayCheapest: "Today · Cheapest",
    addService: "+ Add Service",
    signIn: "Sign In",
    signUp: "Sign Up",
    profile: "Profile",
    settings: "Settings",
    signOut: "Sign Out",
    savedServices: "Saved Services",
    menu: "Menu",
    close: "Close",
    fuelShort: "Fuel",
    call: "Call",
    details: "Details",
    onSite: "Mobile / On-site",
    locationNotSet: "Location on request",
    loading: "Loading...",
    foundServices: (n: number) => `${n} services found`,
    showMore: "Load More",
    allServices: "All Auto Services",
    emergency247: "24/7 Roadside Help",
    findMechanics: "Find Mechanics",
    evChargersMap: "EV Chargers Map",
    gasStationsMap: "Gas Stations Map",
    orderParts: "Order Auto Parts",
    vacancies: "Auto Jobs",
    aboutUs: "About Us",
    contact: "Contact",
    quickLinks: "Quick Links",
    topCategories: "Top Categories",
    topBrands: "Top Car Brands",
    usersSection: "Account",
    mechanicReg: "Register as Mechanic",
    customerReg: "Customer Sign Up",
    dashboard: "Dashboard",
    joinFixup: "Join FixUp",
    footerTagline: "Georgia's #1 automotive marketplace connecting drivers with verified car mechanics, 24/7 tow trucks, live fuel prices, and EV chargers.",
    tbilisiGeorgia: "Tbilisi, Georgia",
    rightsReserved: "All rights reserved.",
  },
  ru: {
    home: "Главная",
    services: "Автосервисы",
    map: "Карта",
    fuelPrices: "Цены на топливо",
    blog: "Блог",
    categories: "Категории",
    brands: "Марки авто",
    evacuator247: "Эвакуатор 24/7",
    mobileMechanic: "Мастер с выездом",
    advertise: "Реклама",
    todayCheapest: "Сегодня · Выгодно",
    addService: "+ Добавить сервис",
    signIn: "Войти",
    signUp: "Регистрация",
    profile: "Профиль",
    settings: "Настройки",
    signOut: "Выйти",
    savedServices: "Избранные сервисы",
    menu: "Меню",
    close: "Закрыть",
    fuelShort: "Топливо",
    call: "Позвонить",
    details: "Подробнее",
    onSite: "Выезд на место",
    locationNotSet: "Локация по договорённости",
    loading: "Загрузка...",
    foundServices: (n: number) => `Найдено сервисов: ${n}`,
    showMore: "Показать ещё",
    allServices: "Все автосервисы",
    emergency247: "Срочная автопомощь 24/7",
    findMechanics: "Поиск мастеров",
    evChargersMap: "Карта электрозарядок",
    gasStationsMap: "Карта АЗС",
    orderParts: "Заказ автозапчастей",
    vacancies: "Авто вакансии",
    aboutUs: "О платформе",
    contact: "Контакты",
    quickLinks: "Быстрые ссылки",
    topCategories: "Популярные категории",
    topBrands: "Популярные марки",
    usersSection: "Личный кабинет",
    mechanicReg: "Регистрация мастера",
    customerReg: "Регистрация водителя",
    dashboard: "Личный кабинет",
    joinFixup: "Подключиться к FixUp",
    footerTagline: "Крупнейшая автосервисная платформа Грузии: проверенные автомеханики, эвакуатор 24/7, цены на топливо и карта зарядок электромобилей.",
    tbilisiGeorgia: "Тбилиси, Грузия",
    rightsReserved: "Все права защищены.",
  },
} as const;

const KA_TO_EN: Record<string, string> = {
  ა: "a", ბ: "b", გ: "g", დ: "d", ე: "e", ვ: "v", ზ: "z", თ: "t", ი: "i", კ: "k",
  ლ: "l", მ: "m", ნ: "n", ო: "o", პ: "p", ჟ: "zh", რ: "r", ს: "s", ტ: "t", უ: "u",
  ფ: "p", ქ: "k", ღ: "gh", ყ: "k", შ: "sh", ჩ: "ch", ც: "ts", ძ: "dz", წ: "ts",
  ჭ: "ch", ხ: "kh", ჯ: "j", ჰ: "h",
};

const KA_TO_RU: Record<string, string> = {
  ა: "а", ბ: "б", გ: "г", დ: "д", ე: "е", ვ: "в", ზ: "ზ".replace("ზ", "з"), თ: "т", ი: "и", კ: "к",
  ლ: "л", მ: "м", ნ: "н", ო: "о", პ: "п", ჟ: "ж", რ: "р", ს: "с", ტ: "т", უ: "у",
  ფ: "п", ქ: "к", ღ: "г", ყ: "к", შ: "ш", ჩ: "ч", ც: "ц", ძ: "дз", წ: "ц",
  ჭ: "ч", ხ: "х", ჯ: "дж", ჰ: "х",
};

export function transliterateGeorgianName(name: string | null | undefined, lang: SiteLang): string {
  const raw = (name ?? "").trim();
  if (!raw || lang === "ka" || !/[ა-ჰ]/.test(raw)) return raw;
  const table = lang === "en" ? KA_TO_EN : KA_TO_RU;
  return raw
    .split(/\s+/)
    .map((word) => {
      const mapped = Array.from(word)
        .map((ch) => table[ch] ?? ch)
        .join("");
      return mapped.charAt(0).toUpperCase() + mapped.slice(1);
    })
    .join(" ");
}
