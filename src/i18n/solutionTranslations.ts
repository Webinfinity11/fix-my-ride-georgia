import type { SeoSolutionFaq, SeoSolutionTopic } from "@/data/seo-solutions";
import {
  CATEGORY_TRANSLATIONS_BY_SLUG,
  type SiteLang,
  translateCategoryName,
} from "./translations";

interface SolutionLocaleOverride {
  enTitle: string;
  enShort: string;
  enPrice: string;
  enIntro: string;
  ruTitle: string;
  ruShort: string;
  ruPrice: string;
  ruIntro: string;
}

export const SOLUTION_OVERRIDES: Record<string, SolutionLocaleOverride> = {
  "khelosani-gamodzakhebit": {
    enTitle: "24/7 Mobile Mechanic in Tbilisi & Georgia — On-Site Car Repair",
    enShort: "24/7 Mobile Mechanic",
    enPrice: "40 – 100 GEL",
    enIntro: "Car won't start or broke down on the road? FixUp dispatches verified mobile mechanics directly to your location in Tbilisi and major Georgian cities with computer diagnostics, jump-start boosters, and full toolkits.",
    ruTitle: "Автомеханик с выездом 24/7 в Тбилиси и Грузии — ремонт на месте",
    ruShort: "Автомеханик с выездом 24/7",
    ruPrice: "40 – 100 ₾",
    ruIntro: "Машина заглохла или не заводится? Вызовите мобильного автомеханика FixUp прямо на место поломки: компьютерная диагностика, запуск двигателя, ремонт электрики и мелкий ремонт без эвакуатора.",
  },
  "modzravi-vulkanizacia": {
    enTitle: "24/7 Mobile Tire Repair (Vulcanization) — On-Site Flat Tire Service",
    enShort: "24/7 Mobile Tire Repair",
    enPrice: "40 – 90 GEL",
    enIntro: "Flat or burst tire on the road or in your parking lot? Our 24/7 mobile tire repair vans arrive on site with tire changers, wheel balancers, puncture patches, and locking wheel-nut removal tools.",
    ruTitle: "Выездной шиномонтаж 24/7 в Тбилиси — ремонт и замена шин на месте",
    ruShort: "Выездной шиномонтаж 24/7",
    ruPrice: "40 – 90 ₾",
    ruIntro: "Пробили колесо в дороге или во дворе? Круглосуточный мобильный шиномонтаж приедет на место со станком для бортировки, компьютерной балансировкой и профессиональным ремонтом проколов.",
  },
  "avtoelektriki-gamodzakhebit": {
    enTitle: "24/7 Mobile Auto Electrician — On-Site Diagnostics & No-Start Repair",
    enShort: "Mobile Auto Electrician",
    enPrice: "50 – 120 GEL",
    enIntro: "Electrical fault, dead dashboard, blown fuse, immobilizer lock, or crank-no-start? Call an experienced mobile auto electrician to diagnose wiring, relays, fuel pump circuits, and ECU modules on site.",
    ruTitle: "Автоэлектрик с выездом 24/7 — диагностика и запуск авто на месте",
    ruShort: "Автоэлектрик с выездом",
    ruPrice: "50 – 120 ₾",
    ruIntro: "Не заводится машина, пропало питание, глючит сигнализация или иммобилайзер? Опытный выездной автоэлектрик найдёт обрыв проводки, проверит реле, бензонасос и блоки ЭБУ прямо на месте.",
  },
  "kompiuteruli-diagnostika-gamodzakhebit": {
    enTitle: "Mobile Computer Car Diagnostics — On-Site OBD2 & Dealer Scan",
    enShort: "Mobile Car Diagnostics",
    enPrice: "40 – 80 GEL",
    enIntro: "Check Engine, ABS, SRS, or Hybrid System Warning light on? Book an on-site dealer-level computer diagnostic scan across all electronic modules before moving or driving the vehicle.",
    ruTitle: "Компьютерная диагностика авто с выездом — проверка всех блоков",
    ruShort: "Диагностика авто с выездом",
    ruPrice: "40 – 80 ₾",
    ruIntro: "Загорелся Check Engine, ошибка АКПП или гибридной системы? Закажите выездную компьютерную диагностику дилерским сканером с чтением параметров всех электронных блоков на месте.",
  },
  "manqanis-daqoqva-akumulatori": {
    enTitle: "24/7 Car Battery Jump Start & New Battery Delivery in Tbilisi",
    enShort: "Battery Jump Start 24/7",
    enPrice: "30 – 60 GEL",
    enIntro: "Dead 12V battery on a petrol, diesel, hybrid (Prius/Camry/Fusion), or electric vehicle? Get a safe surge-protected booster jump start in 20–30 minutes or on-site new battery replacement.",
    ruTitle: "Прикурить автомобиль 24/7 — запуск бустером и доставка аккумулятора",
    ruShort: "Прикурить авто / АКБ 24/7",
    ruPrice: "30 – 60 ₾",
    ruIntro: "Сел аккумулятор на бензиновом авто, дизеле, гибриде или электромобиле? Безопасный запуск профессиональным бустером за 20–30 минут или доставка и установка нового аккумулятора на месте.",
  },
  "chaketili-manqanis-gagheba": {
    enTitle: "24/7 Car Lockout Service — Damage-Free Car Door & Trunk Unlocking",
    enShort: "24/7 Car Door Unlocking",
    enPrice: "50 – 120 GEL",
    enIntro: "Keys locked inside the cabin or trunk, or dead battery preventing keyless entry? Certified automotive locksmiths unlock any car make 24/7 without scratching paint or damaging door locks.",
    ruTitle: "Аварийное вскрытие авто 24/7 — открытие дверей и багажника без повреждений",
    ruShort: "Вскрытие закрытого авто 24/7",
    ruPrice: "50 – 120 ₾",
    ruIntro: "Ключи остались внутри салона или багажника, либо сел АКБ? Аккуратное вскрытие замков автомобиля 24/7 специнструментом без царапин, битья стекла и повреждения личинки.",
  },
  "saqare-minis-shetsvla-gamodzakhebit": {
    enTitle: "Mobile Windshield Replacement & Auto Glass Repair in Georgia",
    enShort: "Mobile Windshield Replacement",
    enPrice: "From 50 – 250 GEL",
    enIntro: "Cracked windshield, shattered side window, or rock chip? Book mobile or in-shop windshield replacement with rain-sensor/ADAS camera calibration and UV resin chip repair.",
    ruTitle: "Замена лобового стекла с выездом и ремонт сколов в Тбилиси",
    ruShort: "Замена автостекла с выездом",
    ruPrice: "50 – 250+ ₾",
    ruIntro: "Треснуло лобовое или разбито боковое стекло? Замена автостёкол в сервисе или с выездом к вам (с переносом датчика дождя и камер), а также остановка трещин и ремонт сколов.",
  },
  "razvalis-gastsoreba": {
    enTitle: "3D Computer Wheel Alignment (Camber & Toe) in Tbilisi & Georgia",
    enShort: "3D Wheel Alignment",
    enPrice: "30 – 60 GEL",
    enIntro: "Steering wheel off-center, car pulling to one side, or uneven tire wear? Book precision 3D laser wheel alignment for front and rear axles on sedans, SUVs, hybrids, and vans.",
    ruTitle: "3D развал-схождение колёс в Тбилиси и Грузии — точная регулировка",
    ruShort: "3D развал-схождение",
    ruPrice: "30 – 60 ₾",
    ruIntro: "Машину тянет в сторону, неровно стоит руль или съедает резину? Компьютерный 3D развал-схождение передней и задней оси после ремонта ходовой или сезонной смены шин.",
  },
  "teqinspeqtireba-co-gastsoreba": {
    enTitle: "Vehicle Inspection Prep & CO Emissions Tuning in Georgia",
    enShort: "Inspection Prep & CO Tuning",
    enPrice: "30 – 100 GEL",
    enIntro: "Failed periodic technical inspection (PTI) on CO exhaust emissions, headlight beam angle, or brake balance? Get certified gas-analyzer CO tuning, catalytic converter check, and full inspection prep.",
    ruTitle: "Подготовка к техосмотру в Грузии и настройка CO (выхлопа)",
    ruShort: "Техосмотр и настройка CO",
    ruPrice: "30 – 100 ₾",
    ruIntro: "Не прошли техосмотр из-за высокого CO, света фар или тормозов? Проверка газоанализатором, снижение уровня CO, диагностика катализатора/лямбда-зонда и регулировка фар по ГОСТу Грузии.",
  },
  "apornebis-shlipovka-khundebi": {
    enTitle: "Brake Rotor Resurfacing & Brake Pad Replacement",
    enShort: "Brake Rotors & Pads",
    enPrice: "30 – 80 GEL",
    enIntro: "Steering vibration when braking or squealing brakes? On-car lathe brake disc resurfacing, new brake pad installation, and caliper slide-pin lubrication.",
    ruTitle: "Проточка тормозных дисков и замена колодок без снятия",
    ruShort: "Проточка дисков и колодки",
    ruPrice: "30 – 80 ₾",
    ruIntro: "Бьёт руль при торможении или скрипят тормоза? Аппаратная проточка (шлифовка) тормозных дисков на авто, замена тормозных колодок и профилактика суппортов.",
  },
  "karobkashi-zetis-shetsvla": {
    enTitle: "Automatic, CVT & DSG Transmission Fluid Change",
    enShort: "Transmission Oil Change",
    enPrice: "50 – 150 GEL (labor)",
    enIntro: "Partial or full machine transmission fluid exchange with filter & pan gasket replacement for automatic (ATF), CVT, DSG/DCT, and hybrid e-CVT gearboxes.",
    ruTitle: "Замена масла в АКПП, вариаторе (CVT) и роботе DSG — полная и частичная",
    ruShort: "Замена масла в АКПП / CVT",
    ruPrice: "50 – 150 ₾ (работа)",
    ruIntro: "Аппаратная (полная) и частичная замена масла в коробке передач со снятием поддона, чисткой магнитов и заменой фильтра АКПП, вариатора и DSG.",
  },
  "variatoris-sheketeba": {
    enTitle: "CVT, Automatic & DSG Gearbox Repair Specialists in Georgia",
    enShort: "CVT & Automatic Gearbox Repair",
    enPrice: "Diagnostics from 40 GEL",
    enIntro: "Jerking shifts, transmission slipping, or gearbox fault codes on Nissan Jatco CVT, Subaru Lineartronic, Toyota, Ford Powershift, or VW DSG? Verified transmission rebuild shops with warranty.",
    ruTitle: "Ремонт вариаторов (CVT), АКПП и роботов DSG в Тбилиси с гарантией",
    ruShort: "Ремонт вариаторов и АКПП",
    ruPrice: "Диагностика от 40 ₾",
    ruIntro: "Пинки, пробуксовка или аварийный режим коробки? Профессиональная диагностика и ремонт вариаторов Jatco/Subaru, классических АКПП, гидроблоков, Ford Powershift и DSG.",
  },
  "sazhavois-dpf-egr-gatsmenda": {
    enTitle: "DPF Particulate Filter & EGR Valve Machine Cleaning",
    enShort: "DPF & EGR Cleaning",
    enPrice: "100 – 250 GEL",
    enIntro: "Limp mode, high fuel consumption, or DPF/EGR fault codes on your diesel or hybrid? Hydrodynamic DPF filter cleaning and intake/EGR carbon removal.",
    ruTitle: "Промывка сажевого фильтра (DPF) и чистка клапана EGR на стенде",
    ruShort: "Чистка DPF и клапана EGR",
    ruPrice: "100 – 250 ₾",
    ruIntro: "Пропала тяга на дизеле или забился клапан EGR на гибриде? Аппаратная гидродинамическая промывка сажевого фильтра DPF без разрезания и чистка впуска/EGR.",
  },
  "turbinis-sheketeba-dizeli": {
    enTitle: "Turbocharger Rebuild & Diesel Common Rail Injector Service",
    enShort: "Turbo & Diesel Injectors",
    enPrice: "Diagnostics from 40 GEL",
    enIntro: "Whistling turbo, black/blue smoke, boost loss, or hard diesel cold starts? Precision cartridge balancing, actuator calibration, and Bosch/Delphi/Denso diesel injector bench testing.",
    ruTitle: "Ремонт турбин и дизельных форсунок Common Rail на стенде",
    ruShort: "Ремонт турбин и дизеля",
    ruPrice: "Диагностика от 40 ₾",
    ruIntro: "Свист турбины, потеря наддува, дымность или плохой запуск дизеля? Реставрация и балансировка картриджей турбин, проверка и ремонт дизельных форсунок и ТНВД.",
  },
  "rulavois-aghdgena": {
    enTitle: "Steering Rack Rebuild & Electric/Hydraulic Power Steering Repair",
    enShort: "Steering Rack Rebuild",
    enPrice: "150 – 400 GEL",
    enIntro: "Knocking in the steering wheel over bumps, heavy steering, or power steering fluid leak? Complete EPS & hydraulic steering rack restoration with new bushings, seals, and warranty.",
    ruTitle: "Реставрация и ремонт рулевых реек (ЭУР / ГУР) с гарантией",
    ruShort: "Ремонт рулевых реек",
    ruPrice: "150 – 400 ₾",
    ruIntro: "Стук в рулевой рейке на кочках, тугой руль или течь жидкости ГУР? Полная реставрация электрических и гидравлических рулевых реек со шлифовкой вала и заменой втулок.",
  },
  "tsivad-gastsoreba-pdr": {
    enTitle: "Paintless Dent Repair (PDR) — Hail & Parking Dent Removal",
    enShort: "Paintless Dent Repair (PDR)",
    enPrice: "From 50 GEL",
    enIntro: "Remove hail damage, door dings, and minor body creases without body filler or repainting — preserving 100% of your car's factory paint and resale value.",
    ruTitle: "Удаление вмятин без покраски (PDR) в Тбилиси — ремонт после града",
    ruShort: "Удаление вмятин (PDR)",
    ruPrice: "От 50 ₾",
    ruIntro: "Выпрямление парковочных вмятин и последствий града по технологии PDR без шпаклёвки и перекраса — с полным сохранением заводского ЛКП автомобиля.",
  },
  "vibro-stendi-savali-natsili": {
    enTitle: "Shaker Plate Suspension Diagnostics (Vibro Stand) & Chassis Check",
    enShort: "Vibro Stand Suspension Test",
    enPrice: "20 – 50 GEL",
    enIntro: "Hearing suspension clunks that regular lift inspections can't find? Computerized vibro-stand testing simulates real road loads to pinpoint worn shocks, ball joints, and bushings.",
    ruTitle: "Диагностика ходовой на вибростенде — проверка амортизаторов и подвески",
    ruShort: "Вибростенд / диагностика ходовой",
    ruPrice: "20 – 50 ₾",
    ruIntro: "Слышите стук в подвеске, который не видно на подъёмнике? Проверка автомобиля на компьютерном вибростенде точно определяет износ стоек, сайлентблоков и шаровых опор.",
  },
  "pechis-radiatoris-gamoretskhva": {
    enTitle: "Car Heater Core Machine Flush — Fix Weak Cabin Heating Without Dash Removal",
    enShort: "Heater Core Machine Flush",
    enPrice: "70 – 140 GEL",
    enIntro: "Heater blowing lukewarm air on one or both sides in winter? Reversible pulsed chemical flushing cleans clogged heater cores in 1–2 hours without dismantling the dashboard.",
    ruTitle: "Аппаратная промывка радиатора печки без снятия торпедо",
    ruShort: "Промывка радиатора печки",
    ruPrice: "70 – 140 ₾",
    ruIntro: "Печка дует холодным со стороны пассажира или плохо греет зимой? Аппаратная промывка радиатора отопителя спецсоставом за 1.5 часа без разборки панели приборов.",
  },
  "konditsioneris-datumbva-freoni": {
    enTitle: "Car A/C Freon Recharge (R134a & R1234yf), Leak Test & Compressor Repair",
    enShort: "Car A/C & Freon Recharge",
    enPrice: "60 – 150 GEL",
    enIntro: "Warm air from A/C vents? Automated vacuum test, UV/nitrogen leak detection, R134a & R1234yf refrigerant recharge (including POE oil for hybrids & EVs), and compressor repair.",
    ruTitle: "Заправка автокондиционера фреоном (R134a / R1234yf) и поиск утечек",
    ruShort: "Заправка кондиционера (фреон)",
    ruPrice: "60 – 150 ₾",
    ruIntro: "Кондиционер перестал холодить? Вакуумирование, поиск утечек азотом/УФ, заправка фреоном R134a и новым R1234yf (включая масло POE для гибридов и электромобилей) и ремонт компрессоров.",
  },
  "starteris-dinamos-sheketeba": {
    enTitle: "Starter Motor & Alternator Repair and Bench Testing",
    enShort: "Starter & Alternator Repair",
    enPrice: "50 – 150 GEL",
    enIntro: "Battery warning light on dashboard or clicking sound when turning the key? Fast alternator voltage-regulator/bearing rebuild and starter bendix/solenoid repair.",
    ruTitle: "Ремонт стартеров и генераторов в Тбилиси — проверка на стенде",
    ruShort: "Ремонт стартера и генератора",
    ruPrice: "50 – 150 ₾",
    ruIntro: "Горит значок аккумулятора на приборке или щелкает и не крутит стартер? Снятие, стендовая диагностика и ремонт генераторов и стартеров за 1–2 часа.",
  },
  "manqanis-qidvis-tsina-shemotmeba": {
    enTitle: "Pre-Purchase Car Inspection in Tbilisi & Rustavi Auto Market",
    enShort: "Pre-Purchase Car Inspection",
    enPrice: "80 – 150 GEL",
    enIntro: "Buying a used car in Tbilisi, Rustavi Auto Market (Autopapa), or Batumi? Book an independent mobile expert: paint thickness gauge check, full OBD diagnostics, VIN/auction check, and road test.",
    ruTitle: "Выездная проверка авто перед покупкой (Тбилиси, авторынок Рустави, Батуми)",
    ruShort: "Автоподбор и проверка авто",
    ruPrice: "80 – 150 ₾",
    ruIntro: "Покупаете автомобиль в Тбилиси, на авторынке Рустави или в Батуми? Независимый автоэксперт проверит кузов толщиномером, все блоки сканером, батарею гибрида, историю VIN и ходовую.",
  },
  "sachis-cheris-gadakvra": {
    enTitle: "Steering Wheel Leather Wrap & Sagging Headliner Reupholstery",
    enShort: "Steering Wheel & Headliner Wrap",
    enPrice: "100 – 350 GEL",
    enIntro: "Worn steering wheel leather, sagging roof headliner, or airbag-damaged dashboard? OEM-grade Nappa leather, eco-leather, and Alcantara interior restoration.",
    ruTitle: "Перетяжка руля кожей, потолка и торпедо автомобиля",
    ruShort: "Перетяжка руля и потолка",
    ruPrice: "100 – 350 ₾",
    ruIntro: "Протёрся руль, провис потолок или сработала подушка в торпедо? Профессиональная перетяжка натуральной кожей Nappa, экокожей и алькантарой под заводской шов.",
  },
  "nikelebis-gashaveba-piris-gadakvra": {
    enTitle: "PPF Paint Protection Film, Chrome Delete & Car Vinyl Wrapping",
    enShort: "PPF, Vinyl Wrap & Chrome Delete",
    enPrice: "From 150 GEL",
    enIntro: "Self-healing polyurethane PPF stone-chip protection, gloss/matte black chrome delete (antichrome), full color change wraps, and white taxi wraps.",
    ruTitle: "Оклейка авто плёнкой PPF (бронеплёнка), антихром и цветной винил",
    ruShort: "Оклейка плёнкой PPF / Антихром",
    ruPrice: "От 150 ₾",
    ruIntro: "Защита кузова и фар антигравийной полиуретановой бронеплёнкой (PPF), оклейка молдингов (антихром), полная смена цвета винилом и белая плёнка для лицензии такси.",
  },
  "hibridis-elementebis-gatsmenda": {
    enTitle: "Hybrid Battery Cell Replacement, Cooling Fan Cleaning & ABS Repair",
    enShort: "Hybrid Battery & System Service",
    enPrice: "Diagnostics from 40 GEL",
    enIntro: "Check Hybrid System alert on Toyota Prius, Aqua, Camry, Lexus, Ford Fusion, or Chevy Volt? Individual NiMH/Li-ion module testing & balancing, battery cooler cleaning, inverter, and ABS pump repair.",
    ruTitle: "Ремонт гибридов (Prius, Camry, Aqua, Fusion, Lexus) — батарея, кулер, инвертор",
    ruShort: "Ремонт гибридов и ВВБ батарей",
    ruPrice: "Диагностика от 40 ₾",
    ruIntro: "Горит Check Hybrid System или треугольник? Поэлементная проверка и замена ячеек ВВБ с балансировкой, чистка вентилятора охлаждения батареи, ремонт инвертора и блока ABS.",
  },
  "elektromobilis-servisi-diagnostika": {
    enTitle: "Electric Vehicle (EV) Service & High-Voltage Diagnostics in Georgia",
    enShort: "Electric Vehicle (EV) Service",
    enPrice: "Diagnostics from 60 GEL",
    enIntro: "Specialized EV diagnostics and repair for Tesla (Model 3/Y/S/X), Nissan Leaf, VW ID.4, BYD, Chevy Bolt, and Hyundai/Kia EVs: HV battery SOH, CCS2 charging port, PTC heater, and firmware.",
    ruTitle: "Сервис и ремонт электромобилей (Tesla, Nissan Leaf, VW ID.4, BYD) в Грузии",
    ruShort: "Ремонт электромобилей (EV)",
    ruPrice: "Диагностика от 60 ₾",
    ruIntro: "Профессиональная диагностика и ремонт электромобилей Tesla, Nissan Leaf, VW ID.4, BYD, Zeekr: проверка высоковольтной батареи (SOH), ремонт портов зарядки CCS2/Type 2, печки PTC и прошивка.",
  },
  "parebis-gastsoreba-polireba": {
    enTitle: "Headlight Polishing, Condensation Sealing & Bi-LED Lens Upgrade",
    enShort: "Headlight Polishing & Bi-LED",
    enPrice: "40 – 150 GEL",
    enIntro: "Yellowed hazy headlights, moisture inside the lens, or US/Japanese beam pattern failing Georgian inspection? UV-coated polishing, resealing, optical beam adjustment, and Bi-LED installation.",
    ruTitle: "Полировка, герметизация, регулировка фар и установка Bi-LED линз",
    ruShort: "Полировка и ремонт фар",
    ruPrice: "40 – 150 ₾",
    ruIntro: "Помутнели или потеют фары, либо не проходят техосмотр по пучку света? Глубокая полировка с защитой лаком/бронеплёнкой, устранение запотевания и установка Bi-LED модулей.",
  },
  "gazis-aparaturis-montazhi-regulireba": {
    enTitle: "4th/5th Gen LPG & CNG Autogas Installation, Calibration & Filter Change",
    enShort: "LPG / CNG Autogas Service",
    enPrice: "Calibration from 30 GEL",
    enIntro: "Cut fuel expenses by up to 45%: certified Italian & Polish LPG/CNG autogas installation, computer fuel-map tuning, gas filter replacement, and safety inspection certificate.",
    ruTitle: "Установка, компьютерная регулировка и ремонт ГБО (газ LPG / CNG)",
    ruShort: "Установка и ремонт ГБО (LPG)",
    ruPrice: "Регулировка от 30 ₾",
    ruIntro: "Установка газобаллонного оборудования 4-го поколения (пропан LPG и метан CNG), компьютерная настройка газовой карты, замена фильтров, ремонт редуктора и оформление сертификата ТО.",
  },
  "manqanis-qimtsmenda-diteilingi": {
    enTitle: "Deep Car Interior Dry Cleaning & Antibacterial Detailing",
    enShort: "Interior Dry Cleaning & Detailing",
    enPrice: "120 – 300 GEL",
    enIntro: "Full cabin steam & Tornador extraction cleaning for seats, carpets, headliner, and trunk, with leather conditioning, ozone odor removal, and heated drying.",
    ruTitle: "Глубокая химчистка салона автомобиля с сушкой и озонацией",
    ruShort: "Химчистка салона и детейлинг",
    ruPrice: "120 – 300 ₾",
    ruIntro: "Полная антибактериальная химчистка сидений, ковролина, потолка и багажника гипоаллергенной химией с профессиональной сушкой и устранением запахов.",
  },
  "vulkanizacia-24-saati": {
    enTitle: "24-Hour Tire Shop (Vulcanization 24/7) Near You in Tbilisi & Batumi",
    enShort: "24-Hour Tire Shop",
    enPrice: "15 – 80 GEL",
    enIntro: "Open 24 hours: puncture repair, sidewall hot vulcanization, seasonal winter/summer tire mounting, computer wheel balancing, and alloy rim straightening.",
    ruTitle: "Круглосуточный шиномонтаж 24 часа в Тбилиси и Батуми",
    ruShort: "Шиномонтаж 24 часа",
    ruPrice: "15 – 80 ₾",
    ruIntro: "Дежурный шиномонтаж 24/7: ремонт проколов и боковых порезов (горячая вулканизация), сезонная переобувка R13–R22, балансировка и прокатка дисков.",
  },
  "akumulatori-dzvelis-chabarebit-aghdgena": {
    enTitle: "Car Batteries With Old-Battery Trade-In Discount & Free Delivery",
    enShort: "Car Batteries (Trade-In & Delivery)",
    enPrice: "-20 to -60 GEL trade-in",
    enIntro: "AGM, EFB Start-Stop, JIS Asian, and European 12V batteries with 1–3 year warranty, 20–60 GEL trade-in credit for your old battery, free alternator charging check, and on-site installation.",
    ruTitle: "Аккумуляторы с доставкой, установкой и скидкой за старый АКБ",
    ruShort: "Аккумуляторы в зачёт старого",
    ruPrice: "Скидка -20…-60 ₾ за старый АКБ",
    ruIntro: "Подбор и доставка новых аккумуляторов (AGM, EFB Start-Stop, азиатские и европейские клеммы) с гарантией, бесплатной проверкой генератора и выкупом старого АКБ.",
  },
  "gazis-khelosani-gamodzakhebit": {
    enTitle: "Mobile LPG / CNG Autogas Technician — On-Site Leak & No-Switch Repair",
    enShort: "Mobile LPG Autogas Mechanic",
    enPrice: "30 – 80 GEL",
    enIntro: "Smelling gas, system beeping and refusing to switch from petrol to LPG, or rough idle on gas? Book a mobile LPG/CNG specialist with leak detector and diagnostic cable.",
    ruTitle: "Мастер по ГБО (газу) с выездом — диагностика и ремонт на месте",
    ruShort: "Мастер ГБО с выездом",
    ruPrice: "30 – 80 ₾",
    ruIntro: "Запах газа, кнопка ГБО пищит и не переключается с бензина, либо троит на газу? Вызов мастера по газовому оборудованию на место с течеискателем и компьютерной настройкой.",
  },
  "isnis-dashlilebi": {
    enTitle: "Isani Auto Salvage Yard (Tbilisi) — Used OEM Car Parts Finder",
    enShort: "Isani Used Auto Parts (Tbilisi)",
    enPrice: "Free Parts Concierge",
    enIntro: "Looking for original used engines, gearboxes, body panels, headlights, or electronics at Isani salvage market in Tbilisi? Call FixUp to check availability across verified dismantling yards without driving stall to stall.",
    ruTitle: "Авторазборка Исани (Тбилиси) — поиск б/у оригинальных автозапчастей",
    ruShort: "Разборка Исани (б/у запчасти)",
    ruPrice: "Бесплатный подбор",
    ruIntro: "Ищете двигатель, КПП, бампер, фары или блоки управления на авторазборке Исани в Тбилиси? Оставьте заявку на FixUp — поможем быстро найти нужную оригинальную б/у деталь с проверкой.",
  },
  "feiqrebis-dashlilebi": {
    enTitle: "Feikrebi Auto Salvage Yard (Tbilisi) — Used Car Parts & Engines",
    enShort: "Feikrebi Used Auto Parts",
    enPrice: "Free Parts Concierge",
    enIntro: "Source used OEM body panels, suspension assemblies, engines, and transmissions from Feikrebi dismantling yards in Tbilisi with optional same-day installation.",
    ruTitle: "Авторазборка Фейкреби (Тбилиси) — б/у запчасти, моторы и кузовщина",
    ruShort: "Разборка Фейкреби (Тбилиси)",
    ruPrice: "Бесплатный подбор",
    ruIntro: "Оригинальные б/у автозапчасти с разборок на улице Фейкреби в Тбилиси: кузовные детали в цвет, подвеска, двигатели и коробки передач для авто из США, Европы и Японии.",
  },
  "eliavas-dashlilebi": {
    enTitle: "Eliava Auto Market & Salvage Yards (Tbilisi) — New & Used Parts",
    enShort: "Eliava Market Auto Parts",
    enPrice: "Free Parts Concierge",
    enIntro: "Navigate Tbilisi's famous Eliava automotive market without language barriers: find new aftermarket or used OEM auto parts and verified mechanics right next door.",
    ruTitle: "Авторынок Элиава и разборки (Тбилиси) — новые и б/у автозапчасти",
    ruShort: "Авторынок и разборки Элиава",
    ruPrice: "Бесплатный подбор",
    ruIntro: "Подбор новых и б/у запчастей на крупнейшем авторынке Элиава в Тбилиси без переплат и беготни по рядам, плюс запись в проверенный бокс для установки детали на месте.",
  },
  "dighmis-dashlilebi": {
    enTitle: "Dighomi Auto Salvage Yards (Tbilisi) — US & European Car Parts",
    enShort: "Dighomi Used Auto Parts",
    enPrice: "Free Parts Concierge",
    enIntro: "Find original dismantled parts in Dighomi (Tbilisi) for late-model US auction and European vehicles — BMW, Mercedes-Benz, Tesla, Ford, Toyota, Lexus, VW, and Audi.",
    ruTitle: "Авторазборки в Дигоми (Тбилиси) — запчасти для свежих авто из США и Европы",
    ruShort: "Авторазборки Дигоми",
    ruPrice: "Бесплатный подбор",
    ruIntro: "Б/у оригинальные детали с авторазборок Дигоми в Тбилиси для свежих моделей BMW, Mercedes-Benz, Tesla, Toyota, Lexus, Ford, Volkswagen и Hyundai/Kia.",
  },
  "teslas-elementebi-da-nawilebi": {
    enTitle: "Tesla Parts, HV Battery Modules & Service in Georgia (Model 3 / Y / S / X)",
    enShort: "Tesla Parts & Battery Service",
    enPrice: "Diagnostics from 60 GEL",
    enIntro: "Original Tesla body panels, suspension arms, CCS2 charge-port retrofits, Pyrofuse replacement, crash-data reset, SIM/navigation activation, and HV battery diagnostics.",
    ruTitle: "Запчасти, батареи и сервис Tesla в Грузии (Model 3, Model Y, Model S, Model X)",
    ruShort: "Запчасти и ремонт Tesla",
    ruPrice: "Диагностика от 60 ₾",
    ruIntro: "Разборка, кузовные детали, подвеска и профильный сервис Tesla в Тбилиси: прошивка, ретрофит CCS2, замена пиропатрона (Pyrofuse), снятие Crash Data и ремонт ВВБ.",
  },
  "priusis-dashlilebi-abs-bloki": {
    enTitle: "Toyota Prius Used Parts, ABS Actuator & Hybrid Battery Replacement",
    enShort: "Toyota Prius Parts & ABS Repair",
    enPrice: "Warranty Installation",
    enIntro: "Everything for Gen 2, Gen 3, Gen 4 Prius, Prius C/Aqua, and Prius V: tested ABS brake actuators/accumulators, hybrid battery cells, inverters, head gaskets, and body parts.",
    ruTitle: "Разборка Toyota Prius — блок ABS (бустер), элементы батареи и инвертор",
    ruShort: "Запчасти Prius и ремонт ABS",
    ruPrice: "Установка с гарантией",
    ruIntro: "Проверенные б/у запчасти и профильный ремонт Toyota Prius (20/30/50, Aqua, Prius C/V): замена и калибровка блока ABS с гарантией, ячейки ВВБ, инверторы и чистка EGR.",
  },
  "fiuzhenis-dashlilebi-karobka": {
    enTitle: "Ford Fusion Hybrid & EcoBoost Parts and 6F35 / HF35 Gearbox Service",
    enShort: "Ford Fusion Parts & Gearbox",
    enPrice: "Parts + Installation",
    enIntro: "Specialized parts and repair for Ford Fusion (2013–2020 Hybrid, Energi & EcoBoost): 6F35 & HF35 transmission repair, body panels, headlights, radiators, and cooling pumps.",
    ruTitle: "Разборка и сервис Ford Fusion — ремонт АКПП 6F35 / HF35 и запчасти",
    ruShort: "Разборка и ремонт Ford Fusion",
    ruPrice: "Запчасти + установка",
    ruIntro: "Кузовные детали, оптика и специализированный ремонт Ford Fusion (Hybrid и EcoBoost 1.5/2.0/2.5): ремонт коробок 6F35 и гибридных HF35, замена масляного насоса и подшипников.",
  },
  "zetis-shetsvla-24-7-gamodzakhebit": {
    enTitle: "24/7 Express Engine Oil & Filter Change (In-Shop & Mobile)",
    enShort: "24/7 Express Oil Change",
    enPrice: "15 – 35 GEL (labor)",
    enIntro: "Fast engine oil, oil filter, air filter, and cabin filter replacement using certified synthetic oils (0W-16, 0W-20, 5W-30, 5W-40) with service interval reset.",
    ruTitle: "Экспресс-замена масла и фильтров 24/7 в Тбилиси",
    ruShort: "Замена масла в двигателе 24/7",
    ruPrice: "15 – 35 ₾ (работа)",
    ruIntro: "Быстрая замена моторного масла (0W-16, 0W-20, 5W-30, 5W-40), масляного, воздушного и салонного фильтров со сбросом сервисного интервала.",
  },
  "manqanis-polireba-keramika": {
    enTitle: "3-Stage Car Paint Polishing, Scratch Removal & Ceramic Coating",
    enShort: "Paint Polishing & Ceramic Coating",
    enPrice: "150 – 450 GEL",
    enIntro: "Eliminate swirl marks, oxidation, and wash scratches with multi-stage machine paint correction and 9H hydrophobic nano-ceramic protection.",
    ruTitle: "Абразивная полировка кузова и нанесение керамики в Тбилиси",
    ruShort: "Полировка кузова и керамика",
    ruPrice: "150 – 450 ₾",
    ruIntro: "Восстановительная 3-фазная полировка кузова, удаление царапин и голограмм с последующим нанесением защитного гидрофобного керамического покрытия.",
  },
  "maliari-manqanis-sheghebva": {
    enTitle: "Auto Body Painting in Spray Booth & Computer Color Matching",
    enShort: "Auto Painting (Spray Booth)",
    enPrice: "180 – 350 GEL / panel",
    enIntro: "Dust-free heated spray-booth car painting for bumpers, fenders, hoods, and full vehicles with spectrophotometer color matching.",
    ruTitle: "Покраска автомобиля в камере (автомаляр) и подбор краски",
    ruShort: "Покраска авто (малярка)",
    ruPrice: "180 – 350 ₾ / деталь",
    ruIntro: "Подетальная и полная покраска кузова и бамперов в малярной камере со спектрофотометрическим подбором цвета в тон заводского покрытия.",
  },
  "inzheqtorebis-farsunkebis-gatsmenda": {
    enTitle: "Ultrasonic & Bench Fuel Injector Cleaning (MPI, GDI & FSI)",
    enShort: "Fuel Injector Bench Cleaning",
    enPrice: "60 – 140 GEL",
    enIntro: "Rough idle, misfires, sluggish acceleration, or high fuel consumption? Test spray pattern and flow balance on a graduated test bench and clean MPI/GDI injectors.",
    ruTitle: "Чистка и проверка бензиновых форсунок (инжектора, GDI / MPI) на стенде",
    ruShort: "Чистка форсунок (инжектора)",
    ruPrice: "60 – 140 ₾",
    ruIntro: "Неровный холостой ход, провалы тяги или повышенный расход бензина? Стендовая проверка факела распыла и промывка форсунок MPI, GDI и TSI/FSI.",
  },
  "diskebis-gastsoreba-argonit-shedugheba": {
    enTitle: "Alloy Wheel Straightening, Argon Crack Welding & Powder Coating",
    enShort: "Alloy Rim Repair & Argon Welding",
    enPrice: "30 – 120 GEL / wheel",
    enIntro: "Bent or cracked alloy wheel after hitting a pothole? Hydraulic lathe straightening without metal fatigue, TIG argon welding, sandblasting, and oven powder coating.",
    ruTitle: "Правка (прокатка) литых дисков, сварка аргоном и порошковая покраска",
    ruShort: "Правка и сварка дисков аргоном",
    ruPrice: "30 – 120 ₾ / диск",
    ruIntro: "Погнули или треснул литой диск на яме? Бережная гидравлическая рихтовка без потери геометрии, аргонная сварка трещин, пескоструй и порошковая покраска дисков.",
  },
  "saburavebi-meoradi-da-akhali": {
    enTitle: "New & Used Tires in Tbilisi & Georgia — Mounting & Balancing Included",
    enShort: "New & Used Tires + Mounting",
    enPrice: "With Mounting & Warranty",
    enIntro: "Summer, winter (snowflake-rated for Gudauri/Bakuriani), and all-season new & European/Japanese low-wear used tires in all R13–R22 sizes.",
    ruTitle: "Новые и б/у шины из Европы и Японии с установкой и гарантией",
    ruShort: "Шины (новые и б/у) с монтажом",
    ruPrice: "С монтажом и проверкой",
    ruIntro: "Подбор летних, зимних (для Гудаури и перевалов) и всесезонных новых и отборных б/у шин R13–R22 с проверкой на шишки и балансировкой на месте.",
  },
  "savardzlebis-shekerva-gadasakravi": {
    enTitle: "Car Seat Upholstery Repair, Custom Covers & Foam Restoration",
    enShort: "Car Seat Upholstery & Repair",
    enPrice: "From 80 GEL",
    enIntro: "Torn driver seat bolster, deployed side-airbag seam, or cracked leather? Repair individual panels or order custom-tailored leather/Alcantara seat upholstery.",
    ruTitle: "Ремонт, пошив и перетяжка автомобильных сидений в Тбилиси",
    ruShort: "Ремонт и перетяжка сидений",
    ruPrice: "От 80 ₾",
    ruIntro: "Лопнула боковая поддержка водительского кресла или сработал Airbag в сиденье? Локальная замена элементов поролона и кожи под оригинал или полный перешив салона.",
  },
  "avto-led-ganateba-nislsatsinaaghmdego-farebi": {
    enTitle: "Automotive LED Headlight Bulbs, Fog Lights & DRL Installation",
    enShort: "Auto LED & Fog Lights Setup",
    enPrice: "From 50 GEL",
    enIntro: "Upgrade dim halogens with sharp-cutoff CANBUS LED bulbs, Bi-LED fog projectors, and DRL wiring aligned to pass vehicle inspection without blinding oncoming traffic.",
    ruTitle: "Установка автомобильного LED освещения и противотуманных фар (ПТФ)",
    ruShort: "Установка LED ламп и ПТФ",
    ruPrice: "От 50 ₾",
    ruIntro: "Подбор и установка качественных CANBUS LED ламп с чёткой светотеневой границей (СТГ), линзованных противотуманок и ДХО без ошибок на приборной панели.",
  },
  "dzravis-tsepis-da-remnis-shetsvla": {
    enTitle: "Timing Chain & Timing Belt Kit Replacement With Phase Calibration",
    enShort: "Timing Chain & Belt Replacement",
    enPrice: "150 – 500 GEL",
    enIntro: "Cold-start timing chain rattle or overdue belt interval? Precision timing belt/chain, tensioner, guide, and water pump replacement using OEM locking tools.",
    ruTitle: "Замена цепи и ремня ГРМ с выставлением фаз по специнструменту",
    ruShort: "Замена цепи и ремня ГРМ",
    ruPrice: "150 – 500 ₾",
    ruIntro: "Шелест цепи ГРМ на холодную или подошёл регламент ремня? Замена комплекта цепи/ремня ГРМ, натяжителей, успокоителей и помпы с точной фиксацией валов.",
  },
  "galovkis-prakladkis-shetsvla-shlipovka": {
    enTitle: "Cylinder Head Gasket Replacement, CO2 Coolant Test & Head Resurfacing",
    enShort: "Head Gasket Repair & CO2 Test",
    enPrice: "CO2 test from 30 GEL",
    enIntro: "Coolant disappearing, overheating, white exhaust smoke, or pressurized hoses (common on Prius 1.8 & Subaru)? Chemical CO2 block test, head resurfacing, and MLS gasket replacement.",
    ruTitle: "Замена прокладки ГБЦ, тест антифриза на газы (CO2) и шлифовка головки",
    ruShort: "Замена прокладки ГБЦ",
    ruPrice: "CO2 тест от 30 ₾",
    ruIntro: "Уходит антифриз, дует патрубки, троит на холодную (частая проблема Prius 30 и Subaru) или греется мотор? Химический тест CO2, опрессовка, шлифовка плоскости и замена прокладки ГБЦ.",
  },
  "amortizatorebis-aghdgena-shetsvla": {
    enTitle: "Shock Absorber & Strut Replacement or Nitrogen/Oil Rebuild",
    enShort: "Shock Absorbers & Struts",
    enPrice: "60 – 150 GEL / strut",
    enIntro: "Leaking struts, bouncy ride, or clunking top mounts? Replace or professionally rebuild front and rear shock absorbers, coil springs, and strut mounts.",
    ruTitle: "Замена и реставрация (прокачка) амортизаторов с гарантией",
    ruShort: "Замена и ремонт амортизаторов",
    ruPrice: "60 – 150 ₾ / шт.",
    ruIntro: "Потекли стойки, раскачивает кузов или стучат опорные подшипники? Замена амортизаторов и пружин либо заводская реставрация газомасляных стоек.",
  },
  "pnevmodakidebis-padushkebis-sheketeba": {
    enTitle: "Air Suspension Bag (Bellows), Compressor & Valve Block Repair",
    enShort: "Air Suspension Repair",
    enPrice: "From 150 GEL",
    enIntro: "Car sagging overnight on one corner (Mercedes, BMW, Audi, Porsche, Range Rover, Lexus)? Air spring sleeve replacement, Wabco/AMK compressor rebuild, and ride-height calibration.",
    ruTitle: "Ремонт пневмоподвески, пневмобаллонов (подушек) и компрессоров",
    ruShort: "Ремонт пневмоподвески",
    ruPrice: "От 150 ₾",
    ruIntro: "Машина падает на одну сторону за ночь (Mercedes, BMW, Audi, Range Rover, Porsche)? Реставрация пневмобаллонов и пневмостоек, ремонт компрессора и калибровка клиренса.",
  },
  "bamperis-aghdgena-plastmasis-shedugheba": {
    enTitle: "Cracked Bumper Repair, Headlight Tab Welding & Plastic Restoration",
    enShort: "Bumper & Plastic Welding",
    enPrice: "From 40 GEL",
    enIntro: "Save expensive OEM bumpers and headlights: polymer hot-rod plastic welding (PP, ABS, PC) for split bumpers, broken mounting brackets, and fender liners.",
    ruTitle: "Ремонт и пайка бамперов, креплений фар и автопластика",
    ruShort: "Ремонт бамперов (пайка пластика)",
    ruPrice: "От 40 ₾",
    ruIntro: "Треснул оригинальный бампер или сломались ушки крепления фары? Прочная термосварка пластика однородным полимером без стекловолокна с восстановлением геометрии.",
  },
  "tsepleniis-makhavikis-shetsvla": {
    enTitle: "Clutch Kit, Dual-Mass Flywheel & Powershift/DSG Clutch Replacement",
    enShort: "Clutch & Flywheel Replacement",
    enPrice: "150 – 350 GEL",
    enIntro: "Slipping clutch under acceleration, stiff pedal, or rattling dual-mass flywheel? Manual clutch kit & release bearing replacement plus DSG/Powershift dual-clutch adaptation.",
    ruTitle: "Замена сцепления и двухмассового маховика (МКПП, DSG, Powershift)",
    ruShort: "Замена сцепления и маховика",
    ruPrice: "150 – 350 ₾",
    ruIntro: "Буксует сцепление на подъёме, тугая педаль или гремит двухмассовый маховик? Замена комплекта сцепления и выжимного подшипника на механике и роботах DSG/Powershift.",
  },
  "benzonasosis-shetsvla-gamodzakhebit": {
    enTitle: "Mobile Fuel Pump Replacement & Fuel Pressure Testing",
    enShort: "Fuel Pump Replacement (On-Site)",
    enPrice: "50 – 120 GEL",
    enIntro: "Engine cranks but won't fire and you can't hear the fuel pump priming? On-site fuel rail pressure test, relay/fuse diagnostics, and in-tank fuel pump replacement.",
    ruTitle: "Замена бензонасоса с выездом и замер давления топлива",
    ruShort: "Замена бензонасоса (с выездом)",
    ruPrice: "50 – 120 ₾",
    ruIntro: "Стартер крутит, но двигатель не схватывает и не гудит насос в баке? Проверка давления в топливной рампе, реле и замена бензонасоса в сервисе или прямо на месте поломки.",
  },
  "katalizatoris-montazhi-chabareba": {
    enTitle: "Catalytic Converter Installation (Euro 4 / Euro 5) & P0420 Fix",
    enShort: "Catalytic Converter Installation",
    enPrice: "From 150 GEL",
    enIntro: "Missing or clogged catalytic converter causing P0420 error and failed Georgian PTI emissions test? High-cell ceramic & metallic Euro 4/5 catalyst welding with CO guarantee.",
    ruTitle: "Установка ремонтных катализаторов Евро-4 / Евро-5 для техосмотра",
    ruShort: "Установка катализатора (Евро 4/5)",
    ruPrice: "От 150 ₾",
    ruIntro: "Вырезан или оплавился катализатор, горит ошибка P0420 и завышен CO на техосмотре? Подбор и вварка металлических и керамических катализаторов с контролем по газоанализатору.",
  },
  "antikorozia-qveda-mkharis-damushaveba": {
    enTitle: "Underbody Rustproofing & Anti-Corrosion Frame Treatment",
    enShort: "Underbody Rustproofing",
    enPrice: "From 250 GEL",
    enIntro: "Protect SUV frames, rocker panels, and wheel arches from coastal humidity (Batumi) and winter road salt (Gudauri/Bakuriani): high-pressure wash, rust converter, and cavity wax/bitumen coating.",
    ruTitle: "Антикоррозийная обработка днища, рамы и скрытых полостей авто",
    ruShort: "Антикор обработка днища",
    ruPrice: "От 250 ₾",
    ruIntro: "Защита днища, порогов, арок и рамы внедорожников от морской влажности Батуми и зимних реагентов: мойка на подъёмнике, преобразователь ржавчины и многослойный антикор.",
  },
  "mikroavtobusebis-sprinter-transit-servisi": {
    enTitle: "Commercial Van Repair — Mercedes Sprinter, Ford Transit & Iveco Daily",
    enShort: "Commercial Van Service (Sprinter/Transit)",
    enPrice: "Diagnostics from 40 GEL",
    enIntro: "High-roof bays & heavy-duty lifts for Mercedes-Benz Sprinter/Vito, Ford Transit, VW Crafter, Renault Master, and Iveco Daily: CDI/TDCi engines, dual-wheel rear axles, leaf springs, and DPF.",
    ruTitle: "Ремонт микроавтобусов (Mercedes Sprinter, Ford Transit, Crafter, Vito)",
    ruShort: "Сервис микроавтобусов (Sprinter/Transit)",
    ruPrice: "Диагностика от 40 ₾",
    ruIntro: "Высокие боксы и мощные подъёмники для коммерческого транспорта (Sprinter, Transit, Crafter, Iveco Daily): ремонт дизелей, мостов, рессор, карданов и топливной аппаратуры.",
  },
};

export interface LocalizedSolutionView {
  title: string;
  shortTitle: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  badge: string;
  priceHint: string;
  intro: string;
  checklist: string[];
  faqs: SeoSolutionFaq[];
}

export function getLocalizedSolution(topic: SeoSolutionTopic, lang: SiteLang): LocalizedSolutionView {
  if (lang === "ka") {
    return {
      title: topic.title,
      shortTitle: topic.shortTitle,
      metaTitle: topic.metaTitle,
      metaDescription: topic.metaDescription,
      keywords: topic.keywords,
      badge: topic.badge,
      priceHint: topic.priceHint,
      intro: topic.introKa,
      checklist: topic.checklistKa,
      faqs: topic.faqs,
    };
  }

  const ov = SOLUTION_OVERRIDES[topic.slug];
  const catName = translateCategoryName(topic.categorySlug, lang);
  const catDesc =
    lang === "en"
      ? CATEGORY_TRANSLATIONS_BY_SLUG[topic.categorySlug]?.descEn || ""
      : CATEGORY_TRANSLATIONS_BY_SLUG[topic.categorySlug]?.descRu || "";

  if (lang === "en") {
    const shortTitle = ov?.enShort || catName || topic.shortTitle;
    const title = ov?.enTitle || `${shortTitle} in Tbilisi & Georgia`;
    const priceHint = ov?.enPrice || topic.priceHint.replace(/₾/g, "GEL");
    const badge = topic.group === "emergency" ? "24/7 Mobile / Urgent" : "Verified Specialists";
    const intro =
      ov?.enIntro ||
      `${shortTitle} across Tbilisi, Batumi, Kutaisi, and Rustavi. ${catDesc} Compare verified workshops or call FixUp's English concierge at +995 574 04 79 94.`;
    const checklist = [
      `Upfront diagnostic assessment and transparent GEL pricing (${priceHint}) before repair begins`,
      catDesc || `Specialized equipment and verified mechanics for ${shortTitle}`,
      topic.onSitePreferred
        ? "Available on-site at your location across Tbilisi and major cities (average arrival 25–40 min)"
        : "Convenient workshops in Tbilisi (Saburtalo, Didube, Digomi, Gldani, Isani, Varketili), Batumi, Kutaisi & Rustavi",
      "Free English-speaking mechanic matching & concierge support via +995 574 04 79 94",
    ];
    const faqs: SeoSolutionFaq[] = [
      {
        question: `How much does ${shortTitle} cost in Tbilisi & Georgia?`,
        answer: `Typical pricing for ${shortTitle} on FixUp is ${priceHint}, depending on your vehicle make/model and parts required. You can compare listed prices directly or call +995 574 04 79 94 for an exact quote.`,
      },
      {
        question: `How do I book ${shortTitle} if I don't speak Georgian?`,
        answer: `Simply call our English-friendly hotline at +995 574 04 79 94 or submit your Georgian mobile number in the callback form on this page. Our concierge translates your issue and books the right verified specialist.`,
      },
      {
        question: topic.onSitePreferred
          ? `How quickly can a technician arrive on site?`
          : `Can you arrange a tow truck if my car cannot drive to the shop?`,
        answer: topic.onSitePreferred
          ? `Average arrival time in Tbilisi, Batumi, and Kutaisi is 25–45 minutes depending on traffic. Emergency requests are handled 24/7.`
          : `Yes — if your car cannot be driven safely, call +995 574 04 79 94 and we will dispatch a flatbed tow truck (from 50 GEL) directly to a vetted workshop specializing in ${shortTitle}.`,
      },
    ];
    return {
      title,
      shortTitle,
      metaTitle: `${shortTitle} in Tbilisi & Georgia (${priceHint}) | FixUp`,
      metaDescription: `${intro.slice(0, 145)} Hotline: +995 574 04 79 94.`,
      keywords: `${shortTitle.toLowerCase()}, ${catName.toLowerCase()}, car repair tbilisi, mechanic georgia, fixup`,
      badge,
      priceHint,
      intro,
      checklist,
      faqs,
    };
  }

  // Russian (ru)
  const shortTitle = ov?.ruShort || catName || topic.shortTitle;
  const title = ov?.ruTitle || `${shortTitle} в Тбилиси и Грузии`;
  const priceHint = ov?.ruPrice || topic.priceHint;
  const badge = topic.group === "emergency" ? "24/7 Выезд и срочно" : "Профильные мастера";
  const intro =
    ov?.ruIntro ||
    `${shortTitle} в Тбилиси, Батуми, Кутаиси и Рустави. ${catDesc} Сравните проверенные автосервисы или позвоните на горячую линию FixUp: +995 574 04 79 94.`;
  const checklist = [
    `Предварительная диагностика и прозрачные цены в лари (${priceHint}) до начала работ`,
    catDesc || `Профильное оборудование и проверенные мастера по направлению «${shortTitle}»`,
    topic.onSitePreferred
      ? "Выезд мастера прямо на место поломки в Тбилиси и крупных городах (среднее время прибытия 25–40 мин)"
      : "Удобные боксы в Тбилиси (Сабуртало, Дидубе, Дигоми, Глдани, Исани, Варкетили), Батуми, Кутаиси и Рустави",
    "Бесплатный подбор проверенного мастера без языкового барьера по телефону +995 574 04 79 94",
  ];
  const faqs: SeoSolutionFaq[] = [
    {
      question: `Сколько стоит услуга «${shortTitle}» в Тбилиси и Грузии?`,
      answer: `Ориентировочная стоимость услуги «${shortTitle}» составляет ${priceHint} и зависит от марки автомобиля и объёма работ. Позвоните по номеру +995 574 04 79 94, чтобы уточнить цену для вашей модели.`,
    },
    {
      question: `Как записаться к проверенному мастеру без знания грузинского языка?`,
      answer: `Позвоните на горячую линию FixUp +995 574 04 79 94 или оставьте свой номер в форме на странице. Оператор уточнит симптомы на понятном языке и запишет вас в проверенный профильный сервис по честной местной цене.`,
    },
    {
      question: topic.onSitePreferred
        ? `Через сколько минут приезжает мастер на вызов?`
        : `Можно ли вызвать эвакуатор сразу до нужного автосервиса?`,
      answer: topic.onSitePreferred
        ? `В пределах Тбилиси, Батуми и Кутаиси среднее время подачи выездного специалиста составляет 25–45 минут в зависимости от дорожной обстановки.`
        : `Да, если автомобиль не на ходу, позвоните по номеру +995 574 04 79 94 — мы подадим эвакуатор (от 50 ₾) и доставим машину сразу в профильный бокс.`,
    },
  ];
  return {
    title,
    shortTitle,
    metaTitle: `${shortTitle} в Тбилиси и Грузии (${priceHint}) | FixUp`,
    metaDescription: `${intro.slice(0, 145)} Тел.: +995 574 04 79 94.`,
    keywords: `${shortTitle.toLowerCase()}, ${catName.toLowerCase()}, автосервис тбилиси, ремонт авто грузия, fixup`,
    badge,
    priceHint,
    intro,
    checklist,
    faqs,
  };
}

export const FUEL_TOPIC_TRANSLATIONS: Record<
  string,
  { en: string; ru: string; introEn: string; introRu: string }
> = {
  petrol: {
    en: "Petrol (Gasoline) Prices Today",
    ru: "Цены на бензин сегодня",
    introEn: "Compare Regular (92/93), Premium (95/96), and Super (98/100) petrol prices across all major Georgian fuel networks.",
    introRu: "Сравните цены на бензин Регуляр (92/93), Премиум (95/96) и Супер (98/100) на всех крупных сетях АЗС Грузии.",
  },
  diesel: {
    en: "Diesel Prices Today",
    ru: "Цены на дизельное топливо сегодня",
    introEn: "Compare Euro Diesel and branded premium diesel prices per liter across Georgian gas stations.",
    introRu: "Актуальные цены на Евро Дизель и премиальное дизельное топливо на сетевых заправках Грузии.",
  },
  super: {
    en: "Super (98/100 Octane) Petrol Prices Today",
    ru: "Цены на бензин Супер (98/100) сегодня",
    introEn: "Live comparison of high-octane Super (RON 98 / 100) gasoline prices across Georgia.",
    introRu: "Сравнение цен на высокооктановый бензин Супер (АИ-98 / АИ-100) по брендам АЗС в Грузии.",
  },
  premium: {
    en: "Premium (95 Octane) Petrol Prices Today",
    ru: "Цены на бензин Премиум (АИ-95) сегодня",
    introEn: "Live comparison of Premium (RON 95–96) petrol tariffs across Rompetrol, Wissol, Gulf, Socar, Lukoil, Portal, and Connect.",
    introRu: "Актуальные цены на бензин Премиум (АИ-95 / 96) в сетях Rompetrol, Wissol, Gulf, Socar, Lukoil, Portal и Connect.",
  },
  regular: {
    en: "Regular Petrol Prices Today",
    ru: "Цены на бензин Регуляр (АИ-92/93) сегодня",
    introEn: "Compare Regular unleaded gasoline prices per liter across all major fuel importers in Georgia.",
    introRu: "Сравните цены на бензин Регуляр (АИ-92 / 93) за литр у всех топливных импортёров Грузии.",
  },
  cng: {
    en: "CNG Natural Gas Prices Today",
    ru: "Цены на природный газ (метан CNG) сегодня",
    introEn: "Compare Compressed Natural Gas (CNG) tariffs across Neogas, Wissol, Socar, and Georgian stations.",
    introRu: "Цены на сжатый природный газ (метан CNG) на заправках Neogas, Socar, Wissol и других сетях Грузии.",
  },
  lpg: {
    en: "LPG Autogas Prices Today",
    ru: "Цены на сжиженный газ (пропан LPG) сегодня",
    introEn: "Compare Liquefied Petroleum Gas (LPG autogas) prices per liter across Georgia today.",
    introRu: "Сравнение цен на автомобильный сжиженный газ (пропан-бутан LPG) в Грузии на сегодня.",
  },
  "self-service": {
    en: "Self-Service Fuel Prices Today",
    ru: "Цены на топливо на АЗС самообслуживания",
    introEn: "Discounted self-service pump prices across Georgian fuel stations where self-service lanes are available.",
    introRu: "Скидочные тарифы на бензин и дизель на колонках самообслуживания (Self-Service) в Грузии.",
  },
  "self-service/petrol": {
    en: "Self-Service Petrol Prices Today",
    ru: "Цены на бензин (самообслуживание)",
    introEn: "Compare Regular, Premium, and Super self-service petrol prices across Georgia.",
    introRu: "Сравнение цен на бензин Регуляр, Премиум и Супер на заправках самообслуживания в Грузии.",
  },
  "self-service/diesel": {
    en: "Self-Service Diesel Prices Today",
    ru: "Цены на дизель (самообслуживание)",
    introEn: "Compare discounted self-service diesel prices across Georgian fuel brands.",
    introRu: "Тарифы на дизельное топливо на станциях самообслуживания в Грузии.",
  },
  "self-service/super": {
    en: "Self-Service Super Petrol Prices Today",
    ru: "Цены на Супер 98 (самообслуживание)",
    introEn: "Self-service Super 98/100 octane petrol prices across Georgia.",
    introRu: "Цены на высокооктановый бензин Супер на колонках самообслуживания.",
  },
  "self-service/premium": {
    en: "Self-Service Premium Petrol Prices Today",
    ru: "Цены на Премиум 95 (самообслуживание)",
    introEn: "Self-service Premium 95 octane petrol prices across Georgia.",
    introRu: "Цены на бензин Премиум АИ-95 на АЗС самообслуживания в Грузии.",
  },
  "self-service/regular": {
    en: "Self-Service Regular Petrol Prices Today",
    ru: "Цены на Регуляр (самообслуживание)",
    introEn: "Self-service Regular petrol prices across Georgia.",
    introRu: "Цены на бензин Регуляр на колонках самообслуживания в Грузии.",
  },
};

const FUEL_WORD_MAP_EN: [RegExp, string][] = [
  [/ჯი-ფორს|ჯი ფორს/gi, "G-Force"],
  [/ენერჯი/gi, "Energy"],
  [/ფორსი|ფორს/gi, "Force"],
  [/ნანო/gi, "Nano"],
  [/ეკო/gi, "Eco"],
  [/ეფიქს|ეფექტ/gi, "Efix"],
  [/ექტო/gi, "Ecto"],
  [/ევრო/gi, "Euro"],
  [/სუპერი|სუპერ/gi, "Super"],
  [/პრემიუმი|პრემიუმ/gi, "Premium"],
  [/რეგულარი|რეგულარ/gi, "Regular"],
  [/დიზელი|დიზელ/gi, "Diesel"],
  [/ბუნებრივი აირი/gi, "CNG Natural Gas"],
  [/თხევადი გაზი|თხევადი აირი/gi, "LPG Autogas"],
  [/ავტოგაზი|გაზი/gi, "Autogas"],
  [/სტანდარტი/gi, "Standard"],
];

const FUEL_WORD_MAP_RU: [RegExp, string][] = [
  [/ჯი-ფორს|ჯი ფორს/gi, "G-Force"],
  [/ენერჯი/gi, "Energy"],
  [/ფორსი|ფორს/gi, "Force"],
  [/ნანო/gi, "Нано"],
  [/ეკო/gi, "Эко"],
  [/ეფიქს|ეფექტ/gi, "Efix"],
  [/ექტო/gi, "Экто"],
  [/ევრო/gi, "Евро"],
  [/სუპერი|სუპერ/gi, "Супер"],
  [/პრემიუმი|პრემიუმ/gi, "Премиум"],
  [/რეგულარი|რეგულარ/gi, "Регуляр"],
  [/დიზელი|დიზელ/gi, "Дизель"],
  [/ბუნებრივი აირი/gi, "Природный газ (CNG)"],
  [/თხევადი გაზი|თხევადი აირი/gi, "Сжиженный газ (LPG)"],
  [/ავტოგაზი|გაზი/gi, "Автогаз"],
  [/სტანდარტი/gi, "Стандарт"],
];

export function formatFuelProductLabel(
  fuelType: string,
  fuelTypeEnglish: string | undefined | null,
  lang: SiteLang,
): string {
  if (lang === "ka") return fuelType;
  if (lang === "en" && fuelTypeEnglish && !/[ა-ჰ]/.test(fuelTypeEnglish)) {
    return fuelTypeEnglish;
  }
  const rules = lang === "en" ? FUEL_WORD_MAP_EN : FUEL_WORD_MAP_RU;
  let out = fuelType || "";
  for (const [re, rep] of rules) {
    out = out.replace(re, rep);
  }
  if (/[ა-ჰ]/.test(out) && fuelTypeEnglish) {
    return fuelTypeEnglish;
  }
  return out.replace(/\s+/g, " ").trim();
}

