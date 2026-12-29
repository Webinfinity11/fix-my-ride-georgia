export interface PopularModelSeo {
  brand: string;
  brandSlug: string;
  brandKa: string;
  model: string;
  modelKa: string;
  slug: string;
  powertrain: "ev" | "hybrid" | "ice";
  generations: string;
  commonIssuesKa: string;
  serviceSlugs: string[];
}

export const MODEL_SERVICE_LABELS: Record<string, string> = {
  "dashlilebi": "დაშლილები და მეორადი ნაწილები",
  "diagnostika": "კომპიუტერული დიაგნოსტიკა",
  "dzravis-sheketeba": "ძრავის შეკეთება",
  "gadatsemata-kolopi": "გადაცემათა კოლოფი (კარობკა)",
  "savali-natsilis-sheketeba": "სავალი ნაწილის (ხადავოის) შეკეთება",
  "eleqtrooba": "ავტოელექტრიკი და ელექტროობა",
  "hibriduli-sistema": "ჰიბრიდული სისტემის და ელემენტების სერვისი",
  "zetis-shetsvla": "ზეთის და ფილტრების შეცვლა",
  "kondintsioneri-preoni": "კონდიციონერი და ფრეონის დატუმბვა",
  "akumulatori": "აკუმულატორის შემოწმება და შეცვლა",
  "satunuqe-samushaoebi": "სათუნუქე და ძარის აღდგენა",
};

export const MODEL_SERVICE_LABELS_EN: Record<string, string> = {
  "dashlilebi": "Used Parts & Salvage Yards",
  "diagnostika": "Computer Diagnostics",
  "dzravis-sheketeba": "Engine Repair",
  "gadatsemata-kolopi": "Transmission & Gearbox",
  "savali-natsilis-sheketeba": "Suspension & Brakes",
  "eleqtrooba": "Auto Electrician & Coding",
  "hibriduli-sistema": "Hybrid Battery & System",
  "zetis-shetsvla": "Oil & Filter Change",
  "kondintsioneri-preoni": "A/C & Freon Recharge",
  "akumulatori": "12V Battery & Jump Start",
  "satunuqe-samushaoebi": "Bodywork & Collision Repair",
};

export const MODEL_SERVICE_LABELS_RU: Record<string, string> = {
  "dashlilebi": "Разборка и б/у запчасти",
  "diagnostika": "Компьютерная диагностика",
  "dzravis-sheketeba": "Ремонт двигателя",
  "gadatsemata-kolopi": "Ремонт АКПП / вариатора",
  "savali-natsilis-sheketeba": "Ремонт ходовой и тормозов",
  "eleqtrooba": "Автоэлектрик и кодирование",
  "hibriduli-sistema": "Ремонт гибридной системы и ВВБ",
  "zetis-shetsvla": "Замена масла и фильтров",
  "kondintsioneri-preoni": "Заправка кондиционера (фреон)",
  "akumulatori": "Замена 12V аккумулятора",
  "satunuqe-samushaoebi": "Кузовной ремонт, стапель и PDR",
};

export function getModelServiceLabel(slug: string, lang: "ka" | "en" | "ru" = "ka"): string {
  if (lang === "en") return MODEL_SERVICE_LABELS_EN[slug] || slug;
  if (lang === "ru") return MODEL_SERVICE_LABELS_RU[slug] || slug;
  return MODEL_SERVICE_LABELS[slug] || slug;
}

const EV_SERVICES = [
  "dashlilebi",
  "diagnostika",
  "eleqtrooba",
  "savali-natsilis-sheketeba",
  "kondintsioneri-preoni",
  "akumulatori",
  "satunuqe-samushaoebi",
];

const HYBRID_SERVICES = [
  "dashlilebi",
  "hibriduli-sistema",
  "diagnostika",
  "dzravis-sheketeba",
  "gadatsemata-kolopi",
  "savali-natsilis-sheketeba",
  "eleqtrooba",
];

const ICE_SERVICES = [
  "dashlilebi",
  "diagnostika",
  "dzravis-sheketeba",
  "gadatsemata-kolopi",
  "savali-natsilis-sheketeba",
  "eleqtrooba",
  "zetis-shetsvla",
];

export const POPULAR_MODELS_SEO: PopularModelSeo[] = [
  // Tesla (huge GSC impression cluster!)
  {
    brand: "Tesla",
    brandSlug: "tesla",
    brandKa: "ტესლა",
    model: "Model 3",
    modelKa: "ტესლა მოდელ 3",
    slug: "model3",
    powertrain: "ev",
    generations: "2017–2026 (Standard Range, Long Range, Performance, Highland)",
    commonIssuesKa: "მაღალი ძაბვის ბატარეისა და BMS-ის დიაგნოსტიკა, სითბური ტუმბოსა (Heat Pump) და კონდიციონერის სერვისი, წინა გიტარებისა და სავალი ნაწილის შეცვლა, ამერიკიდან ჩამოყვანილი ავტომობილის აღდგენა და სერტიფიკატების/პროგრამირების გამართვა.",
    serviceSlugs: EV_SERVICES,
  },
  {
    brand: "Tesla",
    brandSlug: "tesla",
    brandKa: "ტესლა",
    model: "Model Y",
    modelKa: "ტესლა მოდელ Y",
    slug: "modely",
    powertrain: "ev",
    generations: "2020–2026 (Long Range, Performance, RWD)",
    commonIssuesKa: "Octovalve სითბური სისტემისა და ფრეონის კონტურის დიაგნოსტიკა, დამტენი პორტისა და CCS ადაპტერის გამართვა, სავალი ნაწილისა და რაზვალის გასწორება, ძარის დეტალები და დაშლილები.",
    serviceSlugs: EV_SERVICES,
  },
  {
    brand: "Tesla",
    brandSlug: "tesla",
    brandKa: "ტესლა",
    model: "Model S",
    modelKa: "ტესლა მოდელ S",
    slug: "models",
    powertrain: "ev",
    generations: "2012–2025 (75D, 85, 90D, 100D, Long Range, Plaid)",
    commonIssuesKa: "პნევმოდაკიდების (ბალიშების და კომპრესორის) შეკეთება, MCU ეკრანისა და Tegra/Intel მოდულის განახლება, უკანა Drive Unit-ის იზოლაციისა და საკისრების შემოწმება, კარის სახელურების მექანიზმის აღდგენა.",
    serviceSlugs: EV_SERVICES,
  },
  {
    brand: "Tesla",
    brandSlug: "tesla",
    brandKa: "ტესლა",
    model: "Model X",
    modelKa: "ტესლა მოდელ X",
    slug: "modelx",
    powertrain: "ev",
    generations: "2015–2025 (90D, 100D, Long Range, Plaid)",
    commonIssuesKa: "Falcon Wing კარების სენსორების კალიბრაცია, წინა ყუმბარებისა და პნევმოდაკიდების სერვისი, მაღალი ძაბვის ბატარეის დიაგნოსტიკა და დაშლილები.",
    serviceSlugs: EV_SERVICES,
  },
  // Toyota
  {
    brand: "Toyota",
    brandSlug: "toyota",
    brandKa: "ტოიოტა",
    model: "Prius",
    modelKa: "ტოიოტა პრიუსი",
    slug: "prius",
    powertrain: "hybrid",
    generations: "XW20, XW30, XW50 (2004–2024)",
    commonIssuesKa: "ჰიბრიდული ბატარეის სექციების შემოწმება/შეცვლა და ქულერის გაწმენდა, EGR-ისა და შემშვები კოლექტორის გაწმენდა, ABS ბლოკის (პომპის) აღდგენა, წყლის ელექტრო ტუმბოსა და სავალი ნაწილის სერვისი.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Toyota",
    brandSlug: "toyota",
    brandKa: "ტოიოტა",
    model: "Camry",
    modelKa: "ტოიოტა ქემრი",
    slug: "camry",
    powertrain: "hybrid",
    generations: "XV40, XV50, XV70 (2007–2025 ბენზინი და ჰიბრიდი)",
    commonIssuesKa: "ჰიბრიდული სისტემის დიაგნოსტიკა და ინვერტორის შემოწმება, ავტომატური კოლოფისა და e-CVT-ს ზეთის შეცვლა, სავალი ნაწილისა და საჭის კოლოფის (რულავოის) აღდგენა, დაშლილები და ძარის ნაწილები.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Toyota",
    brandSlug: "toyota",
    brandKa: "ტოიოტა",
    model: "Aqua",
    modelKa: "ტოიოტა აქუა (Prius C)",
    slug: "aqua",
    powertrain: "hybrid",
    generations: "NHP10 (2011–2023)",
    commonIssuesKa: "ჰიბრიდის ელემენტების ბალანსირება და გაგრილების ფილტრის წმენდა, ABS აქტუატორის დიაგნოსტიკა, სავალი ნაწილისა და რულავოის სერვისი.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Toyota",
    brandSlug: "toyota",
    brandKa: "ტოიოტა",
    model: "RAV4",
    modelKa: "ტოიოტა რავ4",
    slug: "rav4",
    powertrain: "hybrid",
    generations: "XA30, XA40, XA50 (2006–2025 ბენზინი და ჰიბრიდი)",
    commonIssuesKa: "ჰიბრიდის უკანა ელექტროძრავის კაბელისა და ბატარეის შემოწმება, გადაცემათა კოლოფის ზეთის შეცვლა, სავალი ნაწილის დიაგნოსტიკა და მეორადი ნაწილები.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Toyota",
    brandSlug: "toyota",
    brandKa: "ტოიოტა",
    model: "C-HR",
    modelKa: "ტოიოტა C-HR",
    slug: "chr",
    powertrain: "hybrid",
    generations: "AX10 (2016–2024 1.8 Hybrid / 2.0 / 1.2 Turbo)",
    commonIssuesKa: "ვარიატორის (CVT) და e-CVT კოლოფის შემოწმება, ჰიბრიდული სისტემის დიაგნოსტიკა, რადარისა და დისტრონიკის კალიბრაცია, დაშლილები.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Toyota",
    brandSlug: "toyota",
    brandKa: "ტოიოტა",
    model: "Corolla",
    modelKa: "ტოიოტა კოროლა",
    slug: "corolla",
    powertrain: "ice",
    generations: "E150, E170, E210 (2007–2025)",
    commonIssuesKa: "ვარიატორისა და ავტომატური კოლოფის ზეთის შეცვლა, სავალი ნაწილის შეკეთება, აალების სანთლებისა და დროსელის წმენდა.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Toyota",
    brandSlug: "toyota",
    brandKa: "ტოიოტა",
    model: "Highlander",
    modelKa: "ტოიოტა ჰაილენდერი",
    slug: "highlander",
    powertrain: "hybrid",
    generations: "XU40, XU50, XU70 (2008–2025)",
    commonIssuesKa: "ჰიბრიდული ინვერტორისა და ელემენტების შემოწმება, 3.5 V6 / 2.5 Hybrid ძრავისა და კოლოფის სერვისი, სავალი ნაწილი და დაშლილები.",
    serviceSlugs: HYBRID_SERVICES,
  },
  // Ford
  {
    brand: "Ford",
    brandSlug: "ford",
    brandKa: "ფორდი",
    model: "Fusion",
    modelKa: "ფორდ ფიუჟენი",
    slug: "fusion",
    powertrain: "hybrid",
    generations: "2013–2020 (2.0 Hybrid, Energi, 1.5/2.0 EcoBoost, 2.5)",
    commonIssuesKa: "HF35 ჰიბრიდული გადაცემათა კოლოფის საკისრების შეკეთება და ზეთის შეცვლა, EcoBoost ძრავის გაგრილების სისტემა, ელექტრო საჭის (რულავოის) პროგრამირება, დაშლილები.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Ford",
    brandSlug: "ford",
    brandKa: "ფორდი",
    model: "Escape",
    modelKa: "ფორდ ესკეიპი",
    slug: "escape",
    powertrain: "hybrid",
    generations: "2008–2024 (Hybrid, 1.5/2.0 EcoBoost)",
    commonIssuesKa: "6F35 და eCVT გადაცემათა კოლოფის დიაგნოსტიკა და შეკეთება, ტურბინისა და გაგრილების სისტემის შემოწმება, სავალი ნაწილი და დაშლილები.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Ford",
    brandSlug: "ford",
    brandKa: "ფორდი",
    model: "C-Max",
    modelKa: "ფორდ C-Max",
    slug: "cmax",
    powertrain: "hybrid",
    generations: "2013–2018 (Hybrid & Energi)",
    commonIssuesKa: "HF35 ჰიბრიდული კარობკის შეკეთება, მაღალი ძაბვის ბატარეისა და ინვერტორის დიაგნოსტიკა, სავალი ნაწილის აღდგენა.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Ford",
    brandSlug: "ford",
    brandKa: "ფორდი",
    model: "Focus",
    modelKa: "ფორდ ფოკუსი",
    slug: "focus",
    powertrain: "ice",
    generations: "Mk2, Mk3, Mk4 (2008–2022)",
    commonIssuesKa: "PowerShift (DPS6) რობოტიზებული კოლოფის TCM მოდულისა და ცეპლენიის შეკეთება, ძრავისა და სავალი ნაწილის სერვისი.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Ford",
    brandSlug: "ford",
    brandKa: "ფორდი",
    model: "Transit",
    modelKa: "ფორდ ტრანზიტი",
    slug: "transit",
    powertrain: "ice",
    generations: "2006–2024 (2.2 / 2.4 / 2.0 EcoBlue დიზელი)",
    commonIssuesKa: "დიზელის ფარსუნკების (ინჟექტორების), ტურბინისა და DPF (საჟავოის) სერვისი, ძრავის კაპიტალური შეკეთება და სავალი ნაწილი.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Ford",
    brandSlug: "ford",
    brandKa: "ფორდი",
    model: "Mustang",
    modelKa: "ფორდ მუსტანგი",
    slug: "mustang",
    powertrain: "ice",
    generations: "S197, S550 (2.3 EcoBoost, 3.7 V6, 5.0 GT)",
    commonIssuesKa: "2.3 EcoBoost ტურბინისა და ძრავის სერვისი, 10R80 / 6R80 ავტომატური კოლოფის დიაგნოსტიკა, ძარის აღდგენა და დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  // Honda
  {
    brand: "Honda",
    brandSlug: "honda",
    brandKa: "ჰონდა",
    model: "Fit",
    modelKa: "ჰონდა ფიტი",
    slug: "fit",
    powertrain: "hybrid",
    generations: "GD, GE, GK, GR (2002–2023 ბენზინი და ჰიბრიდი)",
    commonIssuesKa: "ვარიატორისა (CVT) და i-DCD რობოტი კოლოფის კალიბრაცია და ზეთის შეცვლა, აალების კოჭებისა (ბაბინების) და სანთლების შეცვლა, ჰიბრიდული სისტემის დიაგნოსტიკა.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Honda",
    brandSlug: "honda",
    brandKa: "ჰონდა",
    model: "CR-V",
    modelKa: "ჰონდა CR-V",
    slug: "crv",
    powertrain: "ice",
    generations: "RD, RE, RM, RW (2002–2024 2.4 / 1.5 Turbo / Hybrid)",
    commonIssuesKa: "1.5 Turbo და 2.4 K-სერიის ძრავის სერვისი, კლაპნების რეგულირება, კარობკის ზეთის შეცვლა, უკანა რაზვალისა და სავალი ნაწილის გასწორება.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Honda",
    brandSlug: "honda",
    brandKa: "ჰონდა",
    model: "Civic",
    modelKa: "ჰონდა სივიკი",
    slug: "civic",
    powertrain: "ice",
    generations: "8th, 9th, 10th, 11th Gen (2006–2024)",
    commonIssuesKa: "CVT ვარიატორის ზეთის შეცვლა, კონდიციონერის კომპრესორისა და რადიატორის შემოწმება, 1.5 Turbo დიაგნოსტიკა და დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Honda",
    brandSlug: "honda",
    brandKa: "ჰონდა",
    model: "Insight",
    modelKa: "ჰონდა ინსაითი",
    slug: "insight",
    powertrain: "hybrid",
    generations: "ZE2, ZE4 (2009–2022)",
    commonIssuesKa: "IMA და e:HEV ჰიბრიდული სისტემის დიაგნოსტიკა, ვარიატორის სერვისი, EGR და დროსელის წმენდა.",
    serviceSlugs: HYBRID_SERVICES,
  },
  // BMW
  {
    brand: "BMW",
    brandSlug: "bmw",
    brandKa: "BMW",
    model: "F30",
    modelKa: "BMW F30 (მე-3 სერია)",
    slug: "f30",
    powertrain: "ice",
    generations: "2011–2019 (320i, 328i, 330i, 335i, 320d — N20, B48, N55)",
    commonIssuesKa: "N20 ძრავის ცეპის (ჯაჭვის) და ზეთის ტუმბოს შეცვლა, ZF 8HP კოლოფის ზეთის შეცვლა, ელექტრო წყლის პომპისა და თერმოსტატის სერვისი, კომპიუტერული კოდირება.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "BMW",
    brandSlug: "bmw",
    brandKa: "BMW",
    model: "E60",
    modelKa: "BMW E60 (მე-5 სერია)",
    slug: "e60",
    powertrain: "ice",
    generations: "2003–2010 (525i, 530i, 535i, 530d)",
    commonIssuesKa: "N52/M54/M57 ძრავების დიაგნოსტიკა, ZF 6HP კარობკის რემონტი, აქტიური საჭის (რულავოის) და CCC/CIC ბლოკის ელექტროობა.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "BMW",
    brandSlug: "bmw",
    brandKa: "BMW",
    model: "X5",
    modelKa: "BMW X5 (E70 / F15 / G05)",
    slug: "x5",
    powertrain: "ice",
    generations: "E70, F15, G05 (3.0si, 35i, 50i, 30d, 40e/45e)",
    commonIssuesKa: "რაზდატკისა (xDrive) და ZF გადაცემათა კოლოფის სერვისი, უკანა პნევმობალიშების შეცვლა, დიზელის ტურბინისა და DPF-ის გაწმენდა, სავალი ნაწილი.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "BMW",
    brandSlug: "bmw",
    brandKa: "BMW",
    model: "3 Series",
    modelKa: "BMW მე-3 სერია (E90 / F30 / G20)",
    slug: "3series",
    powertrain: "ice",
    generations: "E90, F30, G20 (2005–2025)",
    commonIssuesKa: "ძრავის ცეპის, ვანუსების და Valvetronic-ის დიაგნოსტიკა, წყლის სისტემის გამართვა, სავალი ნაწილი და დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  // Mercedes-Benz
  {
    brand: "Mercedes-Benz",
    brandSlug: "mercedes-benz",
    brandKa: "მერსედეს-ბენცი",
    model: "W211",
    modelKa: "მერსედესი W211 (E-Class)",
    slug: "w211",
    powertrain: "ice",
    generations: "2002–2009 (E220/E270/E320 CDI, E350, E500)",
    commonIssuesKa: "SBC სამუხრუჭე ბლოკის პროგრამირება და აღდგენა, Airmatic პნევმოდაკიდების სერვისი, 5G/7G-Tronic კოლოფისა და CDI დიზელის ფარსუნკების შეკეთება.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Mercedes-Benz",
    brandSlug: "mercedes-benz",
    brandKa: "მერსედეს-ბენცი",
    model: "W212",
    modelKa: "მერსედესი W212 (E-Class)",
    slug: "w212",
    powertrain: "ice",
    generations: "2009–2016 (E220/E250/E350 CDI/BlueTEC, E350, E300)",
    commonIssuesKa: "M272/M276 და OM651 ძრავის ცეპის შეცვლა, 7G-Tronic Plus კოლოფის პლატისა და ზეთის სერვისი, AdBlue/DPF სისტემის გამართვა.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Mercedes-Benz",
    brandSlug: "mercedes-benz",
    brandKa: "მერსედეს-ბენცი",
    model: "W204",
    modelKa: "მერსედესი W204 (C-Class)",
    slug: "w204",
    powertrain: "ice",
    generations: "2007–2014 (C180, C200, C250, C300, C220 CDI)",
    commonIssuesKa: "საჭის ჩამკეტის (ESL/ELV) აღდგენა, M271 Evo ძრავის ცეპისა და კბილანების შეცვლა, 7G-Tronic სერვისი და სავალი ნაწილი.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Mercedes-Benz",
    brandSlug: "mercedes-benz",
    brandKa: "მერსედეს-ბენცი",
    model: "Sprinter",
    modelKa: "მერსედეს სპრინტერი",
    slug: "sprinter",
    powertrain: "ice",
    generations: "W903, W906, W907 (2.2 / 3.0 CDI დიზელი)",
    commonIssuesKa: "OM646/OM651 დიზელის ძრავის კაპიტალური შეკეთება, ფარსუნკების სტენდზე შემოწმება, ტურბინის, DPF-ისა და კარდანის სერვისი.",
    serviceSlugs: ICE_SERVICES,
  },
  // Hyundai
  {
    brand: "Hyundai",
    brandSlug: "hyundai",
    brandKa: "ჰიუნდაი",
    model: "Elantra",
    modelKa: "ჰიუნდაი ელანტრა",
    slug: "elantra",
    powertrain: "ice",
    generations: "MD, AD, CN7 (2011–2025 1.8 / 2.0 / 1.6 Hybrid)",
    commonIssuesKa: "GDI/MPI ძრავის დიაგნოსტიკა და კატალიზატორის შემოწმება, საჭის მუფტის (ელექტრო გამაძლიერებლის) შეცვლა, ავტომატური და IVT კოლოფის სერვისი, დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Hyundai",
    brandSlug: "hyundai",
    brandKa: "ჰიუნდაი",
    model: "Sonata",
    modelKa: "ჰიუნდაი სონატა",
    slug: "sonata",
    powertrain: "hybrid",
    generations: "YF, LF, DN8 (2010–2024 2.4 GDI, 2.0T, 2.0 Hybrid)",
    commonIssuesKa: "2.4 Theta II ძრავის შეკეთება, ჰიბრიდული ტრანსმისიისა და HSG რემნის სერვისი, ჰიბრიდის ბატარეისა და BMS-ის დიაგნოსტიკა, დაშლილები.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Hyundai",
    brandSlug: "hyundai",
    brandKa: "ჰიუნდაი",
    model: "Tucson",
    modelKa: "ჰიუნდაი ტუსანი",
    slug: "tucson",
    powertrain: "ice",
    generations: "LM, TL, NX4 (2010–2025 ბენზინი, დიზელი, ჰიბრიდი)",
    commonIssuesKa: "7-სიჩქარიანი DCT რობოტისა და ავტომატური კოლოფის სერვისი, სრული ამძრავის (AWD მუფტის) შეკეთება, სავალი ნაწილი და დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Hyundai",
    brandSlug: "hyundai",
    brandKa: "ჰიუნდაი",
    model: "Ioniq",
    modelKa: "ჰიუნდაი იონიკი",
    slug: "ioniq",
    powertrain: "hybrid",
    generations: "2016–2022 (Hybrid, Plug-in, Electric) & Ioniq 5",
    commonIssuesKa: "ორმაგი მოჭიდების (DCT) კოლოფის აქტუატორის სითხის შეცვლა და კალიბრაცია, ჰიბრიდული/ელექტრო ბატარეის დიაგნოსტიკა.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Hyundai",
    brandSlug: "hyundai",
    brandKa: "ჰიუნდაი",
    model: "Kona",
    modelKa: "ჰიუნდაი კონა",
    slug: "kona",
    powertrain: "ev",
    generations: "2018–2025 (Electric 39/64 kWh, Hybrid, 1.6T / 2.0)",
    commonIssuesKa: "ელექტრო რედუქტორის საკისრების ხმის აღმოფხვრა და ზეთის შეცვლა, ბატარეის გაგრილების სითხის სერვისი, ძარის ნაწილები და დაშლილები.",
    serviceSlugs: EV_SERVICES,
  },
  // Kia
  {
    brand: "Kia",
    brandSlug: "kia",
    brandKa: "კია",
    model: "Optima",
    modelKa: "კია ოპტიმა (K5)",
    slug: "optima",
    powertrain: "hybrid",
    generations: "TF, JF, DL3 K5 (2011–2024 2.4 GDI, 2.0T, Hybrid)",
    commonIssuesKa: "2.4 GDI ძრავისა და ჰიბრიდული სისტემის დიაგნოსტიკა, ავტომატური კოლოფის შეკეთება, რულავოისა და სავალი ნაწილის აღდგენა.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Kia",
    brandSlug: "kia",
    brandKa: "კია",
    model: "Niro",
    modelKa: "კია ნირო",
    slug: "niro",
    powertrain: "hybrid",
    generations: "DE, SG2 (2016–2025 Hybrid, PHEV, EV)",
    commonIssuesKa: "6-სიჩქარიანი DCT კოლოფისა და ჰიბრიდული მოდულის დიაგნოსტიკა, სითბოს გამცვლელის შემოწმება, სავალი ნაწილი და დაშლილები.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Kia",
    brandSlug: "kia",
    brandKa: "კია",
    model: "Sportage",
    modelKa: "კია სპორტეიჯი",
    slug: "sportage",
    powertrain: "ice",
    generations: "SL, QL, NQ5 (2010–2025)",
    commonIssuesKa: "ბენზინისა და CRDi დიზელის ძრავების დიაგნოსტიკა, AWD ხიდისა და კოლოფის სერვისი, სავალი ნაწილის შეკეთება.",
    serviceSlugs: ICE_SERVICES,
  },
  // Chevrolet
  {
    brand: "Chevrolet",
    brandSlug: "chevrolet",
    brandKa: "შევროლეტი",
    model: "Volt",
    modelKa: "შევროლე ვოლტი",
    slug: "volt",
    powertrain: "hybrid",
    generations: "Gen 1 (2011–2015) & Gen 2 (2016–2019)",
    commonIssuesKa: "BECM (ბატარეის მართვის მოდულის) შეკეთება და პროგრამირება, Shift to Park პრობლემის მოგვარება, EGR სარქველისა და მაღალი ძაბვის იზოლაციის შეცდომის (Service High Voltage Charging System) განულება.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Chevrolet",
    brandSlug: "chevrolet",
    brandKa: "შევროლეტი",
    model: "Cruze",
    modelKa: "შევროლე კრუზი",
    slug: "cruze",
    powertrain: "ice",
    generations: "J300, J400 (2009–2019 1.4 Turbo, 1.8)",
    commonIssuesKa: "1.4 Ecotec ტურბინის, კლაპნების ხუფის (მემბრანის) და თერმოსტატის/ანტიფრიზის გაჟონვის შეკეთება, 6T40 ავტომატური კოლოფის რემონტი.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Chevrolet",
    brandSlug: "chevrolet",
    brandKa: "შევროლეტი",
    model: "Malibu",
    modelKa: "შევროლე მალიბუ",
    slug: "malibu",
    powertrain: "ice",
    generations: "2013–2024 (1.5 Turbo, 2.0T, 1.8 Hybrid)",
    commonIssuesKa: "1.5 Turbo ძრავის დგუშებისა და ტურბინის დიაგნოსტიკა, ვარიატორის/ავტომატური კოლოფის სერვისი, დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  // Nissan
  {
    brand: "Nissan",
    brandSlug: "nissan",
    brandKa: "ნისანი",
    model: "Leaf",
    modelKa: "ნისან ლიფი",
    slug: "leaf",
    powertrain: "ev",
    generations: "ZE0, AZE0, ZE1 (24 / 30 / 40 / 62 kWh)",
    commonIssuesKa: "ელემენტის SOH რესურსის შემოწმება, სექციების შეცვლა და CAN-ხიდის დაყენება, PDM დამტენი ბლოკისა და კონდიციონერის/ფეჩის (PTC Heater) შეკეთება.",
    serviceSlugs: EV_SERVICES,
  },
  // Subaru
  {
    brand: "Subaru",
    brandSlug: "subaru",
    brandKa: "სუბარუ",
    model: "Forester",
    modelKa: "სუბარუ ფორესტერი",
    slug: "forester",
    powertrain: "ice",
    generations: "SH, SJ, SK (2008–2024 2.0 / 2.5 Boxer)",
    commonIssuesKa: "Boxer ძრავის პრაკლადკებისა და ცეპის სერვისი, Lineartronic CVT ვარიატორის სოლენოიდებისა და ზეთის შეცვლა, სავალი ნაწილი და დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Subaru",
    brandSlug: "subaru",
    brandKa: "სუბარუ",
    model: "Outback",
    modelKa: "სუბარუ აუთბექი",
    slug: "outback",
    powertrain: "ice",
    generations: "BR, BS, BT (2010–2024 2.5 / 3.6R / 2.4XT)",
    commonIssuesKa: "TR580/TR690 ვარიატორის ჰიდრობლოკის შეკეთება, Boxer ძრავისა და გაგრილების სისტემის დიაგნოსტიკა, ყუმბარები და სავალი ნაწილი.",
    serviceSlugs: ICE_SERVICES,
  },
  // Lexus
  {
    brand: "Lexus",
    brandSlug: "lexus",
    brandKa: "ლექსუსი",
    model: "CT",
    modelKa: "ლექსუს CT 200h",
    slug: "ct",
    powertrain: "hybrid",
    generations: "2011–2021 (1.8 Hybrid)",
    commonIssuesKa: "ჰიბრიდის ელემენტებისა და ქულერის წმენდა, EGR სისტემის გაწმენდა, ძრავის პრაკლადკის შემოწმება და ABS ბლოკის აღდგენა.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Lexus",
    brandSlug: "lexus",
    brandKa: "ლექსუსი",
    model: "RX",
    modelKa: "ლექსუს RX (RX350 / RX400h / RX450h)",
    slug: "rx",
    powertrain: "hybrid",
    generations: "XU30, AL10, AL20 (2004–2024)",
    commonIssuesKa: "ჰიბრიდული ინვერტორისა და ბატარეის დიაგნოსტიკა, 3.5 V6 ძრავისა და კოლოფის სერვისი, რულავოისა და ამორტიზატორების შეკეთება.",
    serviceSlugs: HYBRID_SERVICES,
  },
  // Volkswagen
  {
    brand: "Volkswagen",
    brandSlug: "volkswagen",
    brandKa: "ფოლკსვაგენი",
    model: "Jetta",
    modelKa: "ფოლკსვაგენ ჯეტა",
    slug: "jetta",
    powertrain: "ice",
    generations: "Mk6, Mk7 (2011–2024 1.4 TSI, 1.8 TSI, 2.5)",
    commonIssuesKa: "TSI ტურბო ძრავის ცეპისა და წყლის პომპის შეცვლა, Aisin 09G ავტომატური და DSG კოლოფის სერვისი, დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Volkswagen",
    brandSlug: "volkswagen",
    brandKa: "ფოლკსვაგენი",
    model: "Passat",
    modelKa: "ფოლკსვაგენ პასატი",
    slug: "passat",
    powertrain: "ice",
    generations: "B7, B8, NMS (2011–2023 1.8/2.0 TSI, 2.0 TDI)",
    commonIssuesKa: "DSG მექატრონიკისა და მახავიკის შეკეთება, TSI ზეთის სეპარატორისა და ცეპის შეცვლა, ელექტრო დიაგნოსტიკა.",
    serviceSlugs: ICE_SERVICES,
  },
  // Opel
  {
    brand: "Opel",
    brandSlug: "opel",
    brandKa: "ოპელი",
    model: "Astra",
    modelKa: "ოპელ ასტრა (G / H / J / K)",
    slug: "astra",
    powertrain: "ice",
    generations: "Astra G, H, J, K (1998–2022 ბენზინი და დიზელი)",
    commonIssuesKa: "Ecotec ძრავის თბოგამცვლელის პრაკლადკებისა და თერმოსტატის შეცვლა, კომპიუტერის (ECU) და ბაბინის დიაგნოსტიკა, სავალი ნაწილი.",
    serviceSlugs: ICE_SERVICES,
  },
  // Additional High-Demand Models in Georgia (Phase 5 Expansion)
  {
    brand: "Toyota",
    brandSlug: "toyota",
    brandKa: "ტოიოტა",
    model: "Prius V",
    modelKa: "ტოიოტა პრიუს V (Alpha)",
    slug: "priusv",
    powertrain: "hybrid",
    generations: "ZVW40 / ZVW41 (2011–2021 1.8 Hybrid)",
    commonIssuesKa: "ჰიბრიდული ბატარეისა და ქულერის წმენდა, EGR და გალოვკის პრაკლადკის შემოწმება, ABS ბლოკის აღდგენა, სავალი ნაწილი და დაშლილები.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Toyota",
    brandSlug: "toyota",
    brandKa: "ტოიოტა",
    model: "Avalon",
    modelKa: "ტოიოტა ავალონი",
    slug: "avalon",
    powertrain: "hybrid",
    generations: "XX40, XX50 (2013–2022 2.5 Hybrid & 3.5 V6)",
    commonIssuesKa: "2.5 ჰიბრიდული სისტემისა და ბატარეის სერვისი, e-CVT და ავტომატური კოლოფის ზეთის შეცვლა, სავალი ნაწილი და დაშლილები.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Toyota",
    brandSlug: "toyota",
    brandKa: "ტოიოტა",
    model: "Land Cruiser Prado",
    modelKa: "ტოიოტა პრადო",
    slug: "prado",
    powertrain: "ice",
    generations: "J120, J150, J250 (2.7 / 4.0 V6 / 2.8 & 3.0 D-4D)",
    commonIssuesKa: "KDSS და პნევმოდაკიდების კალიბრაცია, D-4D დიზელის ფარსუნკებისა და DPF-ის წმენდა, ხიდებისა და რაზდატკის სერვისი.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Ford",
    brandSlug: "ford",
    brandKa: "ფორდი",
    model: "F-150",
    modelKa: "ფორდ F-150",
    slug: "f150",
    powertrain: "ice",
    generations: "2011–2025 (2.7 / 3.5 EcoBoost, 5.0 Coyote, PowerBoost)",
    commonIssuesKa: "3.5 EcoBoost ცეპისა და ფაზორეგულატორების შეცვლა, 10R80 / 6R80 კოლოფის სერვისი, 4x4 ხიდებისა და სავალი ნაწილის შეკეთება.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Ford",
    brandSlug: "ford",
    brandKa: "ფორდი",
    model: "Explorer",
    modelKa: "ფორდ ექსპლორერი",
    slug: "explorer",
    powertrain: "ice",
    generations: "2011–2025 (2.3 EcoBoost, 3.5 V6 / EcoBoost, 3.3 Hybrid)",
    commonIssuesKa: "3.5 წყლის შიდა პომპისა და ცეპის შეცვლა, PTU რაზდატკისა და 10R60 კოლოფის სერვისი, დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Ford",
    brandSlug: "ford",
    brandKa: "ფორდი",
    model: "Fiesta",
    modelKa: "ფორდ ფიესტა",
    slug: "fiesta",
    powertrain: "ice",
    generations: "Mk6, Mk7 (2009–2022 1.0 EcoBoost, 1.6)",
    commonIssuesKa: "PowerShift (DPS6) კოლოფის TCM მოდულისა და ვილკების შეკეთება, კბილანა ღვედის შეცვლა და სავალი ნაწილი.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "BMW",
    brandSlug: "bmw",
    brandKa: "BMW",
    model: "F10",
    modelKa: "BMW F10 (მე-5 სერია)",
    slug: "f10",
    powertrain: "ice",
    generations: "2010–2017 (520i, 528i, 535i, 550i, 520d/530d)",
    commonIssuesKa: "N20/N55/N63 ძრავის ცეპის, ტურბინისა და ფარსუნკების სერვისი, ZF 8HP კოლოფის ზეთის შეცვლა, xDrive რაზდატკა და დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "BMW",
    brandSlug: "bmw",
    brandKa: "BMW",
    model: "E90",
    modelKa: "BMW E90 (მე-3 სერია)",
    slug: "e90",
    powertrain: "ice",
    generations: "2005–2012 (320i, 325i, 328i, 330i, 335i)",
    commonIssuesKa: "Valvetronic და Vanos სისტემის დიაგნოსტიკა, ელექტრო წყლის პომპის შეცვლა, ზეთის გაჟონვის აღმოფხვრა და სავალი ნაწილი.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "BMW",
    brandSlug: "bmw",
    brandKa: "BMW",
    model: "X3",
    modelKa: "BMW X3 (E83 / F25 / G01)",
    slug: "x3",
    powertrain: "ice",
    generations: "E83, F25, G01 (2004–2025 28i, 30i, 35i, 20d/30d)",
    commonIssuesKa: "N20/B48 ძრავისა და გაგრილების კონტურის სერვისი, xDrive რაზდატკისა და ZF კოლოფის შემოწმება, სავალი ნაწილი და დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Mercedes-Benz",
    brandSlug: "mercedes-benz",
    brandKa: "მერსედეს-ბენცი",
    model: "W205",
    modelKa: "მერსედესი W205 (C-Class)",
    slug: "w205",
    powertrain: "ice",
    generations: "2014–2021 (C180, C200, C300, C43, C220d)",
    commonIssuesKa: "M274 2.0 Turbo კარტერის ვენტილაციისა და თერმოსტატის შეცვლა, 7G/9G-Tronic კოლოფის სერვისი, Star Diagnosis და დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Mercedes-Benz",
    brandSlug: "mercedes-benz",
    brandKa: "მერსედეს-ბენცი",
    model: "ML / GLE",
    modelKa: "მერსედესი ML / GLE (W164 / W166 / W167)",
    slug: "ml",
    powertrain: "ice",
    generations: "W164, W166, W167 (ML350, GLE350, GLE450, 320/350 CDI)",
    commonIssuesKa: "Airmatic პნევმობალიშებისა და კომპრესორის აღდგენა, OM642 დიზელის თბოგამცვლელისა და DPF-ის სერვისი, 7G/9G კოლოფი.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Mercedes-Benz",
    brandSlug: "mercedes-benz",
    brandKa: "მერსედეს-ბენცი",
    model: "Vito",
    modelKa: "მერსედეს ვიტო / ვიანო",
    slug: "vito",
    powertrain: "ice",
    generations: "W639, W447 (111, 114, 115, 116, 119 CDI)",
    commonIssuesKa: "CDI დიზელის ფარსუნკების, ტურბინისა და კარდანის შეკეთება, DPF/AdBlue სისტემის გამართვა, სავალი ნაწილი და დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Chevrolet",
    brandSlug: "chevrolet",
    brandKa: "შევროლეტი",
    model: "Bolt EV",
    modelKa: "შევროლე ბოლტი (Bolt EV / EUV)",
    slug: "bolt",
    powertrain: "ev",
    generations: "2017–2024 (60 / 66 kWh Electric)",
    commonIssuesKa: "მაღალი ძაბვის ბატარეის მოდულებისა და BMS პროგრამირების შემოწმება, კონდიციონერის/ბატარეის გაგრილების სისტემა, CCS სწრაფი დატენვის პორტი და დაშლილები.",
    serviceSlugs: EV_SERVICES,
  },
  {
    brand: "Chevrolet",
    brandSlug: "chevrolet",
    brandKa: "შევროლეტი",
    model: "Equinox",
    modelKa: "შევროლე ექვინოქსი",
    slug: "equinox",
    powertrain: "ice",
    generations: "2010–2024 (1.5 Turbo, 2.0T, 2.4 Ecotec)",
    commonIssuesKa: "1.5T ინტერქულერის, ტურბინისა და ვაკუუმის ტუმბოს შემოწმება, 2.4 Ecotec ცეპის შეცვლა, ავტომატური კოლოფის სერვისი და დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Chevrolet",
    brandSlug: "chevrolet",
    brandKa: "შევროლეტი",
    model: "Trax",
    modelKa: "შევროლე ტრაქსი",
    slug: "trax",
    powertrain: "ice",
    generations: "2013–2025 (1.4 Ecotec Turbo, 1.2 Turbo)",
    commonIssuesKa: "1.4 Turbo კლაპნების ხუფის, თერმოსტატისა და ტურბინის სერვისი, 6T40 კოლოფის შეკეთება და დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Volkswagen",
    brandSlug: "volkswagen",
    brandKa: "ფოლკსვაგენი",
    model: "Tiguan",
    modelKa: "ფოლკსვაგენ ტიგუანი",
    slug: "tiguan",
    powertrain: "ice",
    generations: "5N, AD1 (2008–2025 2.0 TSI, 1.4 TSI, 2.0 TDI)",
    commonIssuesKa: "2.0 TSI ძრავის ცეპისა და წყლის პომპის შეცვლა, Haldex მუფტის, Aisin / DSG კოლოფის სერვისი და დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Volkswagen",
    brandSlug: "volkswagen",
    brandKa: "ფოლკსვაგენი",
    model: "Golf",
    modelKa: "ფოლკსვაგენ გოლფი (Mk5 / Mk6 / Mk7 / Mk8)",
    slug: "golf",
    powertrain: "ice",
    generations: "Golf 5, 6, 7, 8 & GTI / TDI (2004–2024)",
    commonIssuesKa: "DSG (DQ200 / DQ250) მექატრონიკისა და ცეპლენიის შეკეთება, TSI/TDI ძრავის დიაგნოსტიკა და სავალი ნაწილი.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Volkswagen",
    brandSlug: "volkswagen",
    brandKa: "ფოლკსვაგენი",
    model: "ID.4",
    modelKa: "ფოლკსვაგენ ID.4 (Crozz / Pro)",
    slug: "id4",
    powertrain: "ev",
    generations: "2021–2026 (Pro, Crozz, Pure+, GTX)",
    commonIssuesKa: "ODIS ელექტრო დიაგნოსტიკა და პროგრამული განახლება, სითბური ტუმბოს (CO2 / R1234yf) და დამტენი პორტის სერვისი, სავალი ნაწილი და დაშლილები.",
    serviceSlugs: EV_SERVICES,
  },
  {
    brand: "Audi",
    brandSlug: "audi",
    brandKa: "აუდი",
    model: "A4",
    modelKa: "აუდი A4 (B8 / B9)",
    slug: "a4",
    powertrain: "ice",
    generations: "B8, B8.5, B9 (2008–2024 2.0 TFSI, TDI, Quattro)",
    commonIssuesKa: "2.0 TFSI (EA888) ცეპის, ზეთის კლებისა და წყლის ტუმბოს შეკეთება, S-Tronic / ZF კოლოფის სერვისი და სავალი ნაწილი.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Audi",
    brandSlug: "audi",
    brandKa: "აუდი",
    model: "Q5",
    modelKa: "აუდი Q5",
    slug: "q5",
    powertrain: "ice",
    generations: "8R, FY (2009–2025 2.0 TFSI, 3.0 TFSI, 2.0/3.0 TDI)",
    commonIssuesKa: "EA888 ძრავის ცეპისა და თერმოსტატის შეცვლა, S-Tronic და ZF 8HP კოლოფის სერვისი, მრავალბერკეტიანი დაკიდება და დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Audi",
    brandSlug: "audi",
    brandKa: "აუდი",
    model: "A6",
    modelKa: "აუდი A6 (C7 / C8)",
    slug: "a6",
    powertrain: "ice",
    generations: "C6, C7, C8 (2.0 TFSI, 3.0 TFSI Supercharged, 3.0 TDI)",
    commonIssuesKa: "3.0 TFSI ცეპების, კომპრესორისა და PCV სეპარატორის სერვისი, S-Tronic კოლოფის შეკეთება და კომპიუტერული დიაგნოსტიკა.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Mazda",
    brandSlug: "mazda",
    brandKa: "მაზდა",
    model: "CX-5",
    modelKa: "მაზდა CX-5",
    slug: "cx5",
    powertrain: "ice",
    generations: "KE, KF (2012–2025 2.0 / 2.5 Skyactiv-G & 2.2D)",
    commonIssuesKa: "Skyactiv ძრავისა და 6-სიჩქარიანი ავტომატიკის სერვისი, სავალი ნაწილისა და რადარის/ფარების აღდგენა, დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Mazda",
    brandSlug: "mazda",
    brandKa: "მაზდა",
    model: "Mazda 6",
    modelKa: "მაზდა 6",
    slug: "mazda6",
    powertrain: "ice",
    generations: "GH, GJ, GL (2008–2023 2.5 Skyactiv / Turbo)",
    commonIssuesKa: "Skyactiv ძრავის ინჟექტორებისა და აალების სისტემის წმენდა, რულავოისა და სავალი ნაწილის შეკეთება, ძარის დეტალები და დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Nissan",
    brandSlug: "nissan",
    brandKa: "ნისანი",
    model: "Rogue",
    modelKa: "ნისან როგი (X-Trail)",
    slug: "rogue",
    powertrain: "ice",
    generations: "S35, T32, T33 (2008–2024 2.5 / 1.5 VC-Turbo / Hybrid)",
    commonIssuesKa: "Jatco CVT ვარიატორის ზეთის, ფილტრებისა და ჰიდრობლოკის შეკეთება, სავალი ნაწილის აღდგენა და დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Subaru",
    brandSlug: "subaru",
    brandKa: "სუბარუ",
    model: "Crosstrek",
    modelKa: "სუბარუ XV / Crosstrek",
    slug: "crosstrek",
    powertrain: "ice",
    generations: "GP, GT, GU (2012–2025 2.0 / 2.5 Boxer & Hybrid)",
    commonIssuesKa: "Lineartronic CVT ვარიატორის სოლენოიდებისა და ზეთის შეცვლა, სტუპიცის საკისრების, ყუმბარებისა და Boxer ძრავის სერვისი.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Mitsubishi",
    brandSlug: "mitsubishi",
    brandKa: "მიცუბიში",
    model: "Outlander",
    modelKa: "მიცუბიში აუთლენდერი (ბენზინი / PHEV)",
    slug: "outlander",
    powertrain: "hybrid",
    generations: "CW, GF, GN (2007–2025 2.4 / 3.0 / PHEV Hybrid)",
    commonIssuesKa: "CVT ვარიატორის გაგრილებისა და ზეთის სერვისი, PHEV ჰიბრიდული ბატარეისა და ინვერტორის დიაგნოსტიკა, სავალი ნაწილი და დაშლილები.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Jeep",
    brandSlug: "jeep",
    brandKa: "ჯიპი",
    model: "Compass",
    modelKa: "ჯიპ კომპასი",
    slug: "compass",
    powertrain: "ice",
    generations: "MK, MP (2011–2025 2.4 MultiAir, 2.0T)",
    commonIssuesKa: "2.4 MultiAir ძრავის, 6/9-სიჩქარიანი ავტომატიკისა და ორმაგი (Aux) აკუმულატორის სისტემის დიაგნოსტიკა, სავალი ნაწილი და დაშლილები.",
    serviceSlugs: ICE_SERVICES,
  },
  {
    brand: "Lexus",
    brandSlug: "lexus",
    brandKa: "ლექსუსი",
    model: "ES",
    modelKa: "ლექსუს ES (ES300h / ES350)",
    slug: "es",
    powertrain: "hybrid",
    generations: "XV60, XZ10 (2012–2025 ES300h Hybrid & ES350)",
    commonIssuesKa: "ჰიბრიდული ბატარეისა და გაგრილების ფილტრის სერვისი, e-CVT და ავტომატური კოლოფის მოვლა, სავალი ნაწილი და დაშლილები.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Lexus",
    brandSlug: "lexus",
    brandKa: "ლექსუსი",
    model: "NX",
    modelKa: "ლექსუს NX (NX200t / NX300 / NX300h)",
    slug: "nx",
    powertrain: "hybrid",
    generations: "AZ10, AZ20 (2014–2025 Turbo & Hybrid)",
    commonIssuesKa: "2.0 ტურბინისა და ჰიბრიდული სისტემის დიაგნოსტიკა, რაზდატკისა და კოლოფის სერვისი, ძარის დეტალები და დაშლილები.",
    serviceSlugs: HYBRID_SERVICES,
  },
  {
    brand: "Porsche",
    brandSlug: "porsche",
    brandKa: "პორშე",
    model: "Cayenne",
    modelKa: "პორშე კაიენი",
    slug: "cayenne",
    powertrain: "ice",
    generations: "957, 958, 9Y0 (3.6, 3.0T, 4.8, 3.0 Diesel, E-Hybrid)",
    commonIssuesKa: "პნევმოდაკიდების, რაზდატკისა და Aisin 8-სიჩქარიანი კოლოფის სერვისი, გაგრილების მილებისა და ძრავის ენდოსკოპიური დიაგნოსტიკა.",
    serviceSlugs: ICE_SERVICES,
  },
];

const MODEL_SEO_INDEX = new Map<string, PopularModelSeo>(
  POPULAR_MODELS_SEO.map((item) => [`${item.brandSlug}:${item.slug}`, item]),
);

export function getPopularModelSeo(brandSlug?: string | null, modelSlug?: string | null): PopularModelSeo | null {
  if (!brandSlug || !modelSlug) return null;
  return MODEL_SEO_INDEX.get(`${brandSlug.toLowerCase()}:${modelSlug.toLowerCase()}`) || null;
}

export function getPopularModelsByBrandSlug(brandSlug?: string | null): PopularModelSeo[] {
  if (!brandSlug) return [];
  return POPULAR_MODELS_SEO.filter((item) => item.brandSlug === brandSlug.toLowerCase());
}

export function getAllPopularModelPaths(): string[] {
  const paths: string[] = [];
  for (const m of POPULAR_MODELS_SEO) {
    paths.push(`/brand/${m.brandSlug}/model/${m.slug}`);
    for (const catSlug of m.serviceSlugs) {
      paths.push(`/brand/${m.brandSlug}/model/${m.slug}/service/${catSlug}`);
    }
  }
  return paths;
}

export interface ModelServiceSeoContent {
  metaTitle: string;
  h1: string;
  leadKa: string;
  checklistKa: string[];
  priceRows: Array<{ work: string; price: string }>;
  faqs: Array<{ question: string; answer: string }>;
}

export function buildModelServiceSeoContent(params: {
  brandName: string;
  brandKa: string;
  model: string;
  popularModel: PopularModelSeo | null;
  categorySlug?: string;
  categoryName?: string;
  districtLocative?: string;
}): ModelServiceSeoContent {
  const { brandName, brandKa, model, popularModel, categorySlug, categoryName, districtLocative } = params;
  const loc = districtLocative ? ` ${districtLocative}` : "";
  const modelKa = popularModel?.modelKa || `${brandKa} ${model}`;
  const fullModel = `${modelKa} (${brandName} ${model})`;
  const gens = popularModel?.generations || "ყველა თაობა";
  const pt = popularModel?.powertrain || "ice";

  if (!categorySlug) {
    return {
      metaTitle: `${fullModel} — ხელოსანი, დიაგნოსტიკა, დაშლილები${loc} | FixUp`,
      h1: `${fullModel} — ხელოსანი, სერვისი და ნაწილები${loc}`,
      leadKa: `${fullModel} (${gens}): ${
        popularModel?.commonIssuesKa ||
        "სრული კომპიუტერული დიაგნოსტიკა, ძრავის, გადაცემათა კოლოფის, სავალი ნაწილის შეკეთება და მეორადი/ახალი ნაწილების მოძიება საქართველოში."
      }`,
      checklistKa: [
        `${modelKa}-ის კომპიუტერული დიაგნოსტიკა ქარხნული პროტოკოლით`,
        pt === "ev"
          ? "მაღალი ძაბვის ბატარეის (SOH), BMS-ის, დამტენი პორტისა და სითბური ტუმბოს სერვისი"
          : pt === "hybrid"
          ? "ჰიბრიდული ბატარეის სექციების, ქულერის, ინვერტორისა და EGR-ის სერვისი"
          : "ძრავის, ტურბინის, გაგრილებისა და საწვავის სისტემის სრული შეკეთება",
        "სავალი ნაწილის (ხადავოის), სამუხრუჭე სისტემისა და 3D რაზვალის გასწორება",
        `${brandName} ${model}-ის მეორადი (დაშლილები) და ახალი ავტონაწილების მოძიება`,
      ],
      priceRows: [
        { work: "კომპიუტერული დიაგნოსტიკა", price: "30 ₾ – 60 ₾" },
        { work: "სავალი ნაწილის შემოწმება", price: "20 ₾ – 40 ₾" },
        {
          work: pt === "ev" ? "რედუქტორის ზეთის შეცვლა" : "ძრავის ზეთის და ფილტრის შეცვლა",
          price: pt === "ev" ? "50 ₾ – 90 ₾" : "25 ₾ – 45 ₾",
        },
        { work: "ყიდვისწინა სრული შემოწმება", price: "80 ₾ – 140 ₾" },
      ],
      faqs: [
        {
          question: `სად ვიპოვო ${fullModel}-ის გამოცდილი ხელოსანი${loc}?`,
          answer: `FixUp.ge-ზე შეგიძლიათ შეადაროთ ${brandKa}-ს სპეციალისტები ფასებითა და შეფასებებით, ან დაგვირეკოთ ცხელ ხაზზე (+995 574 04 79 94) და უფასოდ დაგაკავშირებთ ${modelKa}-ის ხელოსანთან.`,
        },
        {
          question: `რა ყველაზე ხშირი პრობლემები აქვს ${brandName} ${model}-ს (${gens})?`,
          answer:
            popularModel?.commonIssuesKa ||
            `${modelKa}-ზე რეკომენდებულია პერიოდული კომპიუტერული დიაგნოსტიკა, სავალი ნაწილის, სამუხრუჭე სისტემისა და ტრანსმისიის ზეთის დროული კონტროლი.`,
        },
        {
          question: `${modelKa}-ის მეორადი ნაწილების (დაშლილების) მოძიებაშიც მეხმარებით?`,
          answer: `დიახ, აირჩიეთ „დაშლილები“ ზედა ტაბებში ან დატოვეთ ნომერი კონსიერჟის ფორმაში — დაგაკავშირებთ ${brandName} ${model}-ის დაშლილებთან თბილისსა და რეგიონებში.`,
        },
      ],
    };
  }

  switch (categorySlug) {
    case "dashlilebi":
      return {
        metaTitle: `${modelKa} დაშლილები (${brandName} ${model})${loc} — მეორადი ნაწილები | FixUp`,
        h1: `${fullModel} — დაშლილები და მეორადი ორიგინალი ნაწილები${loc}`,
        leadKa: `ეძებთ ${fullModel}-ის (${gens}) ორიგინალ მეორად ნაწილებს? შეადარეთ დაშლილების ბაზები ისანში, ფეიქრებზე, ელიავაზე, დიღომსა და რეგიონებში ან დაგვირეკეთ დეტალის სწრაფად მოსაძიებლად.`,
        checklistKa: [
          `${brandName} ${model}-ის ძარის დეტალები: კაპოტი, ბამპერი, კრილო, კარები, ფარები და სტოპები`,
          pt === "ev"
            ? "ელექტროძრავი (Drive Unit), მაღალი ძაბვის ბატარეის მოდულები, BMS, ინვერტორი და დამტენი ბლოკი"
            : pt === "hybrid"
            ? "ჰიბრიდული ბატარეის სექციები, ინვერტორი, ABS ბლოკი (პომპა), ძრავი და e-CVT კოლოფი"
            : "ძრავი (გოლი/ზბორში), გადაცემათა კოლოფი (კარობკა), ტურბინა, რადიატორი და გენერატორი",
          "სავალი ნაწილის დეტალები: გიტარა, ცაპკა, ამორტიზატორი, რულავოი და ყუმბარები",
          "სალონის ელემენტები, აირბაგები, მულტიმედია ეკრანი და ელექტრო ბლოკები (ECU/BCM)",
        ],
        priceRows: [
          { work: "ნაწილის მოძიება FixUp კონსიერჟით", price: "უფასო" },
          { work: "ფარები / ბამპერი / ძარის დეტალები", price: "შეთანხმებით (წლის მიხედვით)" },
          { work: "ადგილზე მონტაჟი და შემოწმება", price: "30 ₾-დან" },
        ],
        faqs: [
          {
            question: `სად არის ${modelKa}-ის დაშლილები თბილისში?`,
            answer: `${brandName} ${model}-ის მეორადი ნაწილები ხელმისაწვდომია ისნის, ფეიქრების, ელიავასა და დიღმის დაშლილებში. დაგვირეკეთ +995 574 04 79 94-ზე, გვითხარით გამოშვების წელი და სასურველი დეტალი და პირდაპირ დაგაკავშირებთ მარაგის მქონე გამყიდველთან.`,
          },
          {
            question: `აქვს თუ არა გარანტია დაშლილებში ნაყიდ ${brandName} ${model}-ის აგრეგატს?`,
            answer: `ძრავზე, კარობკაზე, ინვერტორზე, ABS ბლოკსა და ჰიბრიდის ელემენტებზე გამყიდველების უმეტესობა იძლევა დაყენებისა და შემოწმების რამდენიმედღიან გარანტიას. რეკომენდებულია მონტაჟი იმავე ან პარტნიორ სახელოსნოში.`,
          },
          {
            question: `რეგიონებში გაგზავნა თუ ხდება ${modelKa}-ის ნაწილების?`,
            answer: `დიახ, დაშლილების უმეტესობა აგზავნის დეტალებს ბათუმში, ქუთაისში, რუსთავში, გორში, ზუგდიდსა და სხვა ქალაქებში მიკროავტობუსით ან საკურიერო სერვისით.`,
          },
        ],
      };

    case "diagnostika":
      return {
        metaTitle: `${modelKa} კომპიუტერული დიაგნოსტიკა (${brandName} ${model})${loc} | FixUp`,
        h1: `${fullModel} — სრული კომპიუტერული დიაგნოსტიკა${loc}`,
        leadKa: `${fullModel}-ის (${gens}) ყველა ელექტრონული ბლოკის პროფესიონალური სკანირება, Live Data ანალიზი, Check Engine-ის მიზეზის ზუსტი დადგენა და ყიდვისწინა შემოწმება.`,
        checklistKa: [
          pt === "ev"
            ? "მაღალი ძაბვის ბატარეის უჯრედების ბალანსის, SOH რესურსისა და იზოლაციის წინაღობის სკანირება"
            : pt === "hybrid"
            ? "ჰიბრიდული ბატარეის წყვილების ძაბვის, შიდა წინაღობის (Delta SOC) და ინვერტორის ტემპერატურის შემოწმება"
            : "ძრავის (ECU), საწვავის წნევის, ტურბინის, ლამბდა ზონდებისა და ანთების სისტემის Live Data ტესტი",
          "გადაცემათა კოლოფის (TCM), ABS/ESP, SRS Airbag და BCM კომფორტის ბლოკების დიაგნოსტიკა",
          "რეალური გარბენისა და Crash Data ისტორიის გადამოწმება ყიდვის წინ",
          "სერვისული ადაპტაციები, კალიბრაცია და გამოძახებით დიაგნოსტიკა ადგილზე მისვლით",
        ],
        priceRows: [
          { work: `${modelKa} — სტანდარტული კომპიუტერული დიაგნოსტიკა`, price: "30 ₾ – 50 ₾" },
          { work: "დიაგნოსტიკა გამოძახებით (ადგილზე მისვლით)", price: "50 ₾ – 80 ₾" },
          { work: "ყიდვისწინა სრული კომპლექსური შემოწმება", price: "80 ₾ – 150 ₾" },
        ],
        faqs: [
          {
            question: `რა ღირს ${brandName} ${model}-ის კომპიუტერული დიაგნოსტიკა?`,
            answer: `სახელოსნოში სრული კომპიუტერული სკანირება საშუალოდ 30–50 ლარი ღირს, ხოლო ხელოსნის ადგილზე გამოძახებით — 50–80 ლარი.`,
          },
          {
            question: `ყიდვის წინ ${modelKa}-ის შემოწმება ადგილზე მისვლით შეიძლება?`,
            answer: `დიახ, დაგვირეკეთ +995 574 04 79 94-ზე და გამოგიგზავნით სპეციალისტს სკანერითა და საღებავის სისქის საზომით თბილისსა თუ რუსთავის ავტობაზრობაზე.`,
          },
          {
            question: `რომელი პროგრამით მოწმდება ${brandName} ${model}?`,
            answer: `სპეციალისტები იყენებენ როგორც დილერის დონის პროგრამებს, ისე Launch / Autel / Thinktool მულტიმარკულ სკანერებს Live Data მხარდაჭერით.`,
          },
        ],
      };

    case "hibriduli-sistema":
      return {
        metaTitle: `${modelKa} ჰიბრიდის ხელოსანი — ელემენტები, ქულერი, ინვერტორი${loc} | FixUp`,
        h1: `${fullModel} — ჰიბრიდული სისტემის და ელემენტების სერვისი${loc}`,
        leadKa: `ანთებს Check Hybrid System ${modelKa}-ზე (${gens})? მაღალი ძაბვის ელემენტების (სექციების) ტესტირება და შეცვლა გარანტიით, ქულერისა და კონტაქტების წმენდა, ინვერტორისა და პომპის შეკეთება.`,
        checklistKa: [
          `${modelKa}-ის ჰიბრიდული ბატარეის თითოეული სექციის ტევადობის გაზომვა და სუსტი მოდულების შეცვლა`,
          "სპილენძის ფირფიტების (კონტაქტების) ქიმიური გაწმენდა ოქსიდაციისგან და ბალანსირება",
          "ბატარეის გაგრილების ვენტილატორის (ქულერის) და ჰაერსადენების სრული გასუფთავება",
          "ინვერტორის, გაგრილების ელექტრო პომპისა და EGR სისტემის პროფილაქტიკა",
        ],
        priceRows: [
          { work: "ჰიბრიდული სისტემის კომპიუტერული დიაგნოსტიკა", price: "30 ₾ – 50 ₾" },
          { work: "ბატარეის ქულერისა და კონტაქტების სრული წმენდა", price: "80 ₾ – 150 ₾" },
          { work: "დაზიანებული სექციის (ელემენტის) შეცვლა", price: "80 ₾ – 140 ₾ / სექცია" },
        ],
        faqs: [
          {
            question: `რა სიხშირით სჭირდება ${modelKa}-ს ჰიბრიდის ქულერის გაწმენდა?`,
            answer: `საქართველოს კლიმატში რეკომენდებულია წელიწადში ერთხელ (ზაფხულის სეზონის წინ), რათა თავიდან აიცილოთ შუა სექციების გადახურება და P0A80 შეცდომა.`,
          },
          {
            question: `ერთი სუსტი ელემენტის შეცვლა ჯობია თუ მთლიანი პაკეტის?`,
            answer: `სტენდური ტესტირების შემდეგ ხელოსანი გეტყვით დანარჩენი სექციების რესურსს: თუ მხოლოდ 1–2 მოდულია დასუსტებული, წყვილური ბალანსირებით შეცვლა ბიუჯეტური და საიმედოა.`,
          },
          {
            question: `მანქანა Ready-ში აღარ ვარდება, ადგილზე მოვა ჰიბრიდის ხელოსანი?`,
            answer: `დიახ! დარეკეთ +995 574 04 79 94-ზე და გამოგიგზავნით ჰიბრიდის სპეციალისტს ადგილზე დიაგნოსტიკისთვის.`,
          },
        ],
      };

    case "dzravis-sheketeba":
      return {
        metaTitle: `${modelKa} ძრავის ხელოსანი (მატორისტი)${loc} — შეკეთება, ცეპი, პრაკლადკა | FixUp`,
        h1: `${fullModel} — ძრავის დიაგნოსტიკა და შეკეთება${loc}`,
        leadKa: `${fullModel}-ის (${gens}) ძრავის მიმდინარე და კაპიტალური რემონტი: ცეპისა და კბილანა ღვედის (რემნის) შეცვლა, გალოვკის პრაკლადკა, კლაპნების სალნიკები და ზეთის კლების აღმოფხვრა.`,
        checklistKa: [
          `${brandName} ${model}-ის ძრავის კომპრესიის, ენდოსკოპიისა და გაჟონვის (Leak-down) შემოწმება`,
          "ძრავის ცეპის კომპლექტის / კბილანა ღვედის (ზუბჩატი რემნის) და წყლის პომპის შეცვლა",
          "ცილინდრების თავაკის (გალოვკის) პრაკლადკის შეცვლა, შლიფოვკა და კლაპნების რეგულირება",
          "ზეთის ჭამის, კვამლიანობის, ვანუსების და ტურბინის კვანძის აღდგენა",
        ],
        priceRows: [
          { work: "ძრავის მექანიკური და ენდოსკოპიური დიაგნოსტიკა", price: "40 ₾ – 80 ₾" },
          { work: "ცეპის / ღვედის კომპლექტის შეცვლა (ხელობა)", price: "200 ₾ – 500 ₾" },
          { work: "გალოვკის პრაკლადკა / კაპიტალური შეკეთება", price: "შეთანხმებით დიაგნოსტიკის შემდეგ" },
        ],
        faqs: [
          {
            question: `რატომ იკლებს ზეთს ან აცხელებს წყალს ${modelKa}?`,
            answer: `${gens} თაობებზე ყურადღება სჭირდება გაგრილების სისტემას, თერმოსტატს, კარტერის ვენტილაციის მემბრანას (PCV) და დროულ ზეთის შეცვლას. ზუსტი მიზეზი ენდოსკოპიითა და CO2 ტესტით დგინდება.`,
          },
          {
            question: `ძრავის გარემონტება ჯობია თუ მეორადი (დაშლილების) ძრავის ჩადგმა?`,
            answer: `დეფექტაციის შემდეგ მატორისტი დაგითვლით ორივე ვარიანტის ხარჯს; კაპიტალური რემონტისას ახლდება ყველა ცვეთადი დეტალი და იღებთ გარანტიას.`,
          },
          {
            question: `როგორ ჩავეწერო ${brandName}-ს ძრავის სპეციალისტთან?`,
            answer: `აირჩიეთ ხელოსანი ქვემოთ მოცემული სიიდან ან დარეკეთ +995 574 04 79 94-ზე.`,
          },
        ],
      };

    case "gadatsemata-kolopi":
      return {
        metaTitle: `${modelKa} კარობკის ხელოსანი (${brandName} ${model})${loc} — შეკეთება და ზეთის შეცვლა | FixUp`,
        h1: `${fullModel} — გადაცემათა კოლოფის (კარობკის) შეკეთება და სერვისი${loc}`,
        leadKa: `ბიძგები, დარტყმა გადართვისას ან ხმაური ${fullModel}-ის კოლოფში? ავტომატიკის, ვარიატორის (CVT), რობოტისა (DSG/DCT) და ჰიბრიდული ტრანსმისიის დიაგნოსტიკა, ზეთის შეცვლა და რემონტი.`,
        checklistKa: [
          `${modelKa}-ის ტრანსმისიის კომპიუტერული დიაგნოსტიკა, წნევის ტესტი და ადაპტაცია`,
          "კარობკაში ზეთისა და ფილტრების შეცვლა ქარხნული დაშვებით (ნაწილობრივ ან აპარატით)",
          "ჰიდრობლოკის (ტვინის), სოლენოიდების, ჰიდრომუფტისა და საკისრების აღდგენა",
          "ცეპლენიის, მახავიკისა და TCM / მექატრონიკის მოდულის შეკეთება-პროგრამირება",
        ],
        priceRows: [
          { work: "კოლოფის კომპიუტერული დიაგნოსტიკა და ადაპტაცია", price: "40 ₾ – 70 ₾" },
          { work: "კარობკაში ზეთის და ფილტრის შეცვლა (ხელობა)", price: "50 ₾ – 130 ₾" },
          { work: "კოლოფის მოხსნა-დაყენება და რემონტი", price: "შეთანხმებით დაზიანების მიხედვით" },
        ],
        faqs: [
          {
            question: `რამდენ კილომეტრზე ეცვლება ზეთი ${brandName} ${model}-ის კარობკაში?`,
            answer: `ვარიატორსა და რობოტიზებულ კოლოფებზე რეკომენდებულია 35,000–45,000 კმ-ზე, ხოლო კლასიკურ ავტომატიკასა და ჰიბრიდულ e-CVT/HF35 კოლოფებზე — ყოველ 50,000–60,000 კმ-ზე.`,
          },
          {
            question: `რა ნიშნებზე უნდა მივმართო სასწრაფოდ კარობკის ხელოსანს?`,
            answer: `დაგვიანებული ჩართვა D/R პოზიციაში, ბიძგები გადართვისას, აბაროტების აწევა აჩქარების გარეშე ან ყმუილის ხმა მოძრაობაში.`,
          },
          {
            question: `დამეხმარებით ზუსტად ${modelKa}-ის კოლოფის სპეციალისტის პოვნაში?`,
            answer: `დიახ, დაგვირეკეთ +995 574 04 79 94-ზე ან დატოვეთ ნომერი კონსიერჟის ფორმაში და დაგაკავშირებთ შესაბამისი ტრანსმისიის ოსტატთან.`,
          },
        ],
      };

    case "savali-natsilis-sheketeba":
      return {
        metaTitle: `${modelKa} სავალი ნაწილის ხელოსანი (ხადავიკი)${loc} — ხუნდები, ამორტიზატორი | FixUp`,
        h1: `${fullModel} — სავალი ნაწილის (ხადავოის) დიაგნოსტიკა და შეკეთება${loc}`,
        leadKa: `ისმის კაკუნი ან ვიბრაცია ${fullModel}-ზე (${gens})? გიტარების, ტულკების, ამორტიზატორების, სტუპიცის საკისრების, აპორნებისა და სამუხრუჭე ხუნდების სწრაფი შეცვლა გამოცდილ ხადავიკთან.`,
        checklistKa: [
          `${modelKa}-ის წინა და უკანა დაკიდების სრული შემოწმება ამწესა და ვიბრო სტენდზე`,
          "გიტარების, რაზვალნი ტულკების, შარავოების, სტერჟინებისა და უდარნების შეცვლა",
          "ამორტიზატორების, ჩაშკების, სტუპიცის პოდშიპნიკებისა და ყუმბარების შეცვლა",
          "სამუხრუჭე ხუნდების (კალოდკების) შეცვლა და აპორნების შლიფოვკა",
        ],
        priceRows: [
          { work: "სავალი ნაწილის დიაგნოსტიკა", price: "20 ₾ – 35 ₾" },
          { work: "სამუხრუჭე ხუნდების შეცვლა (1 ღერძი)", price: "25 ₾ – 45 ₾" },
          { work: "გიტარის / ამორტიზატორის / სტუპიცის შეცვლა", price: "40 ₾ – 90 ₾ / მხარე" },
        ],
        faqs: [
          {
            question: `რა ღირს ${modelKa}-ის სავალი ნაწილის შემოწმება?`,
            answer: `ხადავოის სრული დათვალიერება საშუალოდ 20–30 ლარი ღირს (ბევრ სახელოსნოში იქვე შეკეთებისას დიაგნოსტიკა უფასოა).`,
          },
          {
            question: `${brandName} ${model}-ზე ტულკების ჩაპრესვა ჯობია თუ მთლიანი გიტარის შეცვლა?`,
            answer: `თუ გიტარა დეფორმირებული არ არის და შარავოი გამართულია, ხარისხიანი ტულკის ჩაპრესვა ბიუჯეტური და გამძლე გამოსავალია.`,
          },
          {
            question: `ხადავოის რემონტის შემდეგ რაზვალის გასწორება საჭიროა?`,
            answer: `დიახ, გიტარის, უდარნის, ნაკანეჩნიკის ან ამორტიზატორის შეცვლის შემდეგ აუცილებელია 3D რაზვალის გასწორება.`,
          },
        ],
      };

    case "eleqtrooba":
      return {
        metaTitle: `${modelKa} ავტოელექტრიკი (${brandName} ${model})${loc} — პროგრამირება, დაქოქვა | FixUp`,
        h1: `${fullModel} — ავტოელექტრიკი, ბლოკების პროგრამირება და გაყვანილობა${loc}`,
        leadKa: `ელექტრო პრობლემა ${fullModel}-ზე (${gens})? გაყვანილობის აღდგენა, სენსორების, იმობილაიზერის, BCM/ECU ბლოკების პროგრამირება, დენის გაჟონვის მოძიება და ელექტრიკი გამოძახებით.`,
        checklistKa: [
          `${modelKa}-ის CAN-შინის, მცველების ბლოკისა და ელექტროგაყვანილობის დიაგნოსტიკა-აღდგენა`,
          pt === "ev"
            ? "დამტენი პორტის (CCS2), სერტიფიკატების, BMS-ის, 12V კვებისა და Crash Data-ს პროგრამირება"
            : "იმობილაიზერის, გასაღების, სტარტერის, დინამოსა და საწვავის ტუმბოს კვების შეკეთება",
          "აკუმულატორის დაჯდომის (დენის გაჟონვის / უტეჩკის) ზუსტი მიზეზის პოვნა",
          "კამერების, პარკინგ-სენსორების, ფარების ბლოკებისა და მულტიმედიის გამართვა",
        ],
        priceRows: [
          { work: "ელექტროწრედის დიაგნოსტიკა / დენის გაჟონვის ტესტი", price: "40 ₾ – 70 ₾" },
          { work: "ავტოელექტრიკი გამოძახებით (დაქოქვა / ადგილზე შემოწმება)", price: "60 ₾ – 110 ₾" },
          { work: "ბლოკების კოდირება და პროგრამირება", price: "60 ₾ – 180 ₾" },
        ],
        faqs: [
          {
            question: `${modelKa} არ იქოქება — გამოძახებით თუ მოვა ავტოელექტრიკი?`,
            answer: `დიახ, დაგვირეკეთ +995 574 04 79 94-ზე და გამოგიგზავნით მობილურ ავტოელექტრიკს სკანერითა და სრული აღჭურვილობით.`,
          },
          {
            question: `რატომ ჯდება ${brandName} ${model}-ის აკუმულატორი ღამის განმავლობაში?`,
            answer: `ხშირი მიზეზია არასწორად დაერთებული აქსესუარი, გაჭედილი რელე ან ბლოკი, რომელიც „ძილის რეჟიმში“ არ გადადის. ამპერმეტრით წრედების შემოწმება ზუსტად ავლენს წყაროს.`,
          },
          {
            question: `ამერიკიდან ჩამოყვანილ ${modelKa}-ზე ბლოკების პროგრამირება და რადიო/ფარების კოდირება კეთდება?`,
            answer: `დიახ, სპეციალისტები აკეთებენ როგორც SRS/Crash Data-ს განულებას, ისე ევროპულ სტანდარტზე კოდირებას.`,
          },
        ],
      };

    case "zetis-shetsvla":
      return {
        metaTitle: `${modelKa} ზეთის და ფილტრების შეცვლა (${brandName} ${model})${loc} | FixUp`,
        h1: `${fullModel} — ძრავისა და კოლოფის ზეთის შეცვლა${loc}`,
        leadKa: `${fullModel}-ის (${gens}) ქარხნული დაშვების ძრავისა და ტრანსმისიის ზეთის, ზეთის, ჰაერისა და სალონის ფილტრების სწრაფი შეცვლა სერტიფიცირებულ სერვისებში.`,
        checklistKa: [
          `${brandName} ${model}-ის ძრავის სპეციფიკაციის შესაბამისი სიბლანტის სინთეტიკური ზეთის შერჩევა`,
          "ზეთის, ჰაერის, სალონის (ნახშირის) და საწვავის ფილტრების ადგილზე შეცვლა",
          "გადაცემათა კოლოფსა და ხიდში/რედუქტორში სითხის დონისა და ხარისხის შემოწმება",
          "სერვისის ინტერვალის განულება ბორტკომპიუტერში",
        ],
        priceRows: [
          { work: "ძრავის ზეთისა და ფილტრის შეცვლა (ხელობა)", price: "15 ₾ – 35 ₾ (ზეთის შეძენისას ხშირად უფასო)" },
          { work: "ჰაერისა და სალონის ფილტრის შეცვლა", price: "10 ₾ – 20 ₾" },
          { work: "კარობკაში ზეთის შეცვლა (ხელობა)", price: "50 ₾ – 130 ₾" },
        ],
        faqs: [
          {
            question: `რამდენ კილომეტრზე უნდა შეიცვალოს ძრავის ზეთი ${modelKa}-ში?`,
            answer: `თბილისის საცობების პირობებში სრულ სინთეტიკურ ზეთზე რეკომენდებულია შეცვლა ყოველ 6,000–8,000 კილომეტრზე (ტურბირებულ ძრავებზე მაქს. 7,000 კმ).`,
          },
          {
            question: `ზეთი და ფილტრები ადგილზევე აქვთ სერვისებს?`,
            answer: `დიახ, სერვისების უმეტესობას ადგილზე აქვს როგორც ორიგინალი, ისე პრემიუმ ბრენდების ზეთები და ფილტრები VIN კოდის მიხედვით.`,
          },
          {
            question: `გამოძახებით თუ შეიძლება ზეთის შეცვლა?`,
            answer: `დიახ, დაგვირეკეთ +995 574 04 79 94-ზე მობილური სერვისის დასაჯავშნად.`,
          },
        ],
      };

    case "kondintsioneri-preoni":
      return {
        metaTitle: `${modelKa} კონდიციონერის დატუმბვა და ფრეონი (${brandName} ${model})${loc} | FixUp`,
        h1: `${fullModel} — კონდიციონერის დატუმბვა (ფრეონი) და შეკეთება${loc}`,
        leadKa: `${fullModel}-ის (${gens}) კლიმატ-კონტროლის სისტემის დიაგნოსტიკა, ჰერმეტულობის შემოწმება, R134a / R1234yf ფრეონით დატუმბვა${
          pt !== "ice" ? " (დიელექტრიკული POE ზეთით!)" : ""
        } და კომპრესორის/რადიატორის შეკეთება.`,
        checklistKa: [
          `${modelKa}-ის ქარხნული გრამაჟით ფრეონის (R134a ან R1234yf) ავტომატური დატუმბვა`,
          pt !== "ice"
            ? "მაღალი ძაბვის ელექტრო კომპრესორისთვის სპეციალური დიელექტრიკული POE / ND-OIL 11 ზეთის გამოყენება"
            : "სისტემის ვაკუუმირება, PAG ზეთის დოზირება და კომპრესორის მუფტის შემოწმება",
          "აზოტით წნევაზე ტესტირება და UV დეტექტორით მილების/რადიატორის გაჟონვის პოვნა",
          pt === "ev" ? "სითბური ტუმბოს (Heat Pump) და სარქველების დიაგნოსტიკა" : "სალონის ფილტრის შეცვლა და ჰაერსადენების ანტიბაქტერიული წმენდა",
        ],
        priceRows: [
          { work: "ჰერმეტულობის შემოწმება და დიაგნოსტიკა", price: "25 ₾ – 40 ₾" },
          { work: "ფრეონით დატუმბვა (R134a)", price: "70 ₾ – 130 ₾" },
          { work: "ახალი თაობის R1234yf ფრეონით დატუმბვა", price: "160 ₾ – 280 ₾" },
        ],
        faqs: [
          {
            question: `რომელი ფრეონი და ზეთი მიდის ${brandName} ${model}-ში?`,
            answer:
              pt !== "ice"
                ? `${modelKa}-ს ელექტრო კომპრესორი აქვს, ამიტომ აუცილებელია მხოლოდ დიელექტრიკული POE ზეთის გამოყენება! წლების მიხედვით გამოიყენება R134a ან R1234yf ფრეონი (მითითებულია კაპოტის ქვეშ სტიკერზე).`
                : `2016–2017 წლამდე მოდელებში ძირითადად R134a გამოიყენება, ხოლო უფრო ახალ თაობებში — R1234yf. სპეციალისტი კაპოტის ქარხნული დაფით ზუსტ გრამაჟს შეარჩევს.`,
          },
          {
            question: `რამდენ ხანს გრძელდება ${modelKa}-ის კონდიციონერის დატუმბვა?`,
            answer: `ვაკუუმირება, ტესტირება და დატუმბვა 25–40 წუთში სრულდება.`,
          },
          {
            question: `თუ ფრეონი მალე იცლება, გაჟონვასაც ადგილზე აკეთებენ?`,
            answer: `დიახ, აზოტითა და ულტრაიისფერი სითხით დგინდება დაზიანებული მილი, სალნიკი ან რადიატორი და ადგილზევე გვარდება.`,
          },
        ],
      };

    case "akumulatori":
      return {
        metaTitle: `${modelKa} აკუმულატორის შეცვლა და შემოწმება (${brandName} ${model})${loc} | FixUp`,
        h1: `${fullModel} — 12V აკუმულატორის შემოწმება, დაქოქვა და შეცვლა${loc}`,
        leadKa: `დაჯდა ${fullModel}-ის (${gens}) 12V აკუმულატორი? უსაფრთხო დაქოქვა ადგილზე მისვლით, AGM / EFB / Li-ion 12V ბატარეის შერჩევა-მონტაჟი ძველის ჩაბარებით და რეგისტრაცია.`,
        checklistKa: [
          `${modelKa}-ის 12V ბატარეისა და დატენვის კონტურის (DC-DC კონვერტორის / გენერატორის) ტესტირება`,
          "უსაფრთხო დაქოქვა ბუსტერით ადგილზე მისვლით 24/7",
          "ქარხნული ზომისა და სასტარტო დენის (AGM / EFB / სტანდარტული) აკუმულატორის მიტანა-მონტაჟი",
          "ახალი აკუმულატორის პროგრამული რეგისტრაცია (BMS Reset) და ძველის ჩაბარებით ფასდაკლება",
        ],
        priceRows: [
          { work: "მანქანის დაქოქვა გამოძახებით", price: "30 ₾ – 50 ₾" },
          { work: "აკუმულატორისა და დატენვის ტესტირება", price: "15 ₾ – 30 ₾ (შეძენისას უფასო)" },
          { work: "ძველი აკუმულატორის ჩაბარების შეღავათი", price: "-20 ₾ – -50 ₾" },
        ],
        faqs: [
          {
            question: `ელექტრომობილსა და ჰიბრიდსაც (${modelKa}) სჭირდება 12V აკუმულატორის შეცვლა?`,
            answer: `დიახ! 12-ვოლტიანი ბატარეის დაჯდომისას მანქანა ვერ კრავს მთავარ კონტაქტორებს და ეკრანი/სისტემები ითიშება. მისი დროული შეცვლა აუცილებელია 3–4 წელიწადში ერთხელ.`,
          },
          {
            question: `ადგილზე მოტანითა და მონტაჟით თუ შემიცვლიან აკუმულატორს?`,
            answer: `დიახ, დაგვირეკეთ +995 574 04 79 94-ზე და კურიერ-ხელოსანი ადგილზე მოგიტანთ და დაგიყენებთ შესაბამის აკუმულატორს გარანტიით.`,
          },
          {
            question: `ძველი აკუმულატორის დატოვებით ფასი აკლდება?`,
            answer: `დიახ, ძველი აკუმულატორის ჩაბარებისას ამპერაჟის მიხედვით მოქმედებს ფასდაკლება ახალ აკუმულატორზე.`,
          },
        ],
      };

    case "satunuqe-samushaoebi":
      return {
        metaTitle: `${modelKa} ჟესტიანჩიკი, რობოტი და ცივად გასწორება (${brandName} ${model})${loc} | FixUp`,
        h1: `${fullModel} — სათუნუქე სამუშაოები, ძარის აღდგენა და PDR${loc}`,
        leadKa: `ჩამოიყვანეთ დაზიანებული ${fullModel} აუქციონიდან ან გჭირდებათ მცირე ჩაღუნულის გასწორება? სტაპელზე (რობოტზე) გეომეტრიის გაჭიმვა, ალუმინის/ფოლადის დეტალების გასწორება, PDR ცივად გასწორება და სამღებრო სერვისი.`,
        checklistKa: [
          `${modelKa}-ის ძარის ქარხნული გეომეტრიისა და ზაზორების აღდგენა სტაპელზე (რობოტზე)`,
          "ალუმინისა და ფოლადის კაპოტის, კრილოსა და კარების პროფესიონალური გასწორება",
          "ცივად გასწორება (PDR) შეღებვისა და შპაკლის გარეშე",
          "ბამპერების პლასტმასის აღდგენა და კამერაში ქარხნული კოდით შეღებვა",
        ],
        priceRows: [
          { work: "ცივად გასწორება (PDR — მცირე ჩაღუნულობა)", price: "50 ₾-დან" },
          { work: "1 დეტალის გასწორება და შეღებვა", price: "180 ₾ – 350 ₾" },
          { work: "რობოტზე (სტაპელზე) გეომეტრიის აღდგენა", price: "შეთანხმებით დაზიანების მიხედვით" },
        ],
        faqs: [
          {
            question: `ალუმინის კაპოტი და კრილო სწორდება ${modelKa}-ზე?`,
            answer: `დიახ, სპეციალისტები მუშაობენ როგორც ალუმინის სპეციალური ინსტრუმენტებითა და არგონით, ისე PDR ცივად გასწორების მეთოდით.`,
          },
          {
            question: `შეიძლება ფოტოთი წინასწარ შევაფასებინო ${brandName} ${model}-ის აღდგენის ხარჯი?`,
            answer: `დიახ, დაგვირეკეთ +995 574 04 79 94-ზე ან დაუკავშირდით გვერდზე მითითებულ ხელოსნებს სავარაუდო ხარჯთაღრიცხვისთვის.`,
          },
          {
            question: `სრულ აღდგენას (ჟესტიანჩიკი + მალიარი + პლასტმასჩიკი) ერთ სივრცეში აკეთებენ?`,
            answer: `დიახ, FixUp-ზე წარმოდგენილია კომპლექსური სახელოსნოები, რომლებიც აუქციონის მანქანებს გასაღების ჩაბარებით ამზადებენ.`,
          },
        ],
      };

    default: {
      const catLabel = categoryName || MODEL_SERVICE_LABELS[categorySlug] || "ავტოსერვისი";
      return {
        metaTitle: `${modelKa} — ${catLabel} (${brandName} ${model})${loc} | FixUp`,
        h1: `${fullModel} — ${catLabel}${loc}`,
        leadKa: `${fullModel}-ის (${gens}) პროფესიონალური ${catLabel.toLowerCase()} საქართველოში: შეადარეთ ხელოსნები, ფასები და ისარგებლეთ FixUp-ის უფასო კონსულტაციით.`,
        checklistKa: [
          `${modelKa}-ის სპეციფიკაციაზე მორგებული ${catLabel.toLowerCase()}`,
          "წინასწარი დიაგნოსტიკა და ხარჯთაღრიცხვის შეთანხმება სამუშაოს დაწყებამდე",
          "ხარისხიანი სათადარიგო ნაწილებისა და მასალების შერჩევა",
          "გადამოწმებული სპეციალისტები თბილისსა და რეგიონებში",
        ],
        priceRows: [
          { work: `${catLabel} — პირველადი შეფასება`, price: "უფასო / 30 ₾-დან" },
          { work: "სამუშაოს ღირებულება", price: "შეთანხმებით მოდიფიკაციის მიხედვით" },
        ],
        faqs: [
          {
            question: `სად კეთდება ${fullModel}-ზე ${catLabel.toLowerCase()}?`,
            answer: `იხილეთ ${brandKa}-ს სპეციალისტები გვერდზე ან დარეკეთ +995 574 04 79 94-ზე და უფასოდ დაგაკავშირებთ შესაბამის ხელოსანთან.`,
          },
          {
            question: `როგორ გავიგო ზუსტი ღირებულება ${modelKa}-ისთვის?`,
            answer: `დარეკვისას მიუთითეთ გამოშვების წელი (${gens}) და ძრავის მოცულობა ზუსტი ფასის მისაღებად.`,
          },
        ],
      };
    }
  }
}

export function buildLocalizedModelServiceSeoContent(
  params: {
    brandName: string;
    brandKa: string;
    model: string;
    popularModel: PopularModelSeo | null;
    categorySlug?: string;
    categoryName?: string;
    districtLocative?: string;
  },
  lang: "ka" | "en" | "ru" = "ka",
): ModelServiceSeoContent {
  if (lang === "ka") return buildModelServiceSeoContent(params);

  const { brandName, model, popularModel, categorySlug } = params;
  const fullEn = `${brandName} ${model}`;
  const gensRaw = popularModel?.generations || "all generations";
  const gens = gensRaw.replace(/[ა-ჰ]+/g, "").replace(/\(\s*\)/g, "").replace(/\s+/g, " ").trim() || "2008–2025";
  const pt = popularModel?.powertrain || "ice";
  const svcLabel = categorySlug ? getModelServiceLabel(categorySlug, lang) : "";

  if (lang === "en") {
    if (!categorySlug) {
      return {
        metaTitle: `${fullEn} Repair, Specialist Mechanics & Parts in Georgia | FixUp`,
        h1: `${fullEn} — Specialist Mechanics, Diagnostics & Auto Parts in Georgia`,
        leadKa: `Find verified ${fullEn} (${gens}) mechanics and workshops in Tbilisi, Batumi, Kutaisi & Rustavi: dealer-level computer diagnostics, ${
          pt === "ev"
            ? "high-voltage EV battery & heat-pump service"
            : pt === "hybrid"
              ? "hybrid battery, inverter, ABS & e-CVT repair"
              : "engine, transmission, turbo & suspension repair"
        }, plus used & new OEM parts.`,
        checklistKa: [
          `OEM-protocol computer diagnostics & pre-purchase inspection for ${fullEn}`,
          pt === "ev"
            ? "High-voltage battery SOH, BMS, CCS2 fast-charging port, and thermal pump service"
            : pt === "hybrid"
              ? "Hybrid battery module testing/replacement, cooling fan cleaning, inverter & ABS repair"
              : "Engine timing chain/belt, cooling system, fuel injectors, and gearbox repair",
          "Suspension, brake pads/rotors, steering rack, and 3D computer wheel alignment",
          `Original used parts (salvage yards in Tbilisi) and new VIN-matched parts for ${fullEn}`,
        ],
        priceRows: [
          { work: "Full Computer Diagnostics", price: "30 – 60 GEL" },
          { work: "Suspension & Brake Inspection", price: "20 – 40 GEL" },
          { work: pt === "ev" ? "Drive Unit Gear Oil Change" : "Engine Oil & Filter Change", price: pt === "ev" ? "50 – 90 GEL" : "25 – 45 GEL" },
          { work: "Pre-Purchase Full Inspection", price: "80 – 140 GEL" },
        ],
        faqs: [
          {
            question: `Where can I find a verified ${fullEn} specialist mechanic in Tbilisi or Batumi?`,
            answer: `Compare verified ${brandName} mechanics with upfront GEL pricing on FixUp.ge, or call our English-friendly concierge hotline at +995 574 04 79 94 for free workshop matching.`,
          },
          {
            question: `Can you help source used or new parts for ${fullEn} (${gens})?`,
            answer: `Yes! Select 'Used Parts & Salvage Yards' in the service tabs above or call +995 574 04 79 94 to connect directly with ${brandName} salvage yards in Isani, Feikrebi, Eliava, and Dighomi.`,
          },
          {
            question: `Is mobile on-site diagnostics or 24/7 towing available for ${fullEn}?`,
            answer: `Yes, mobile auto electricians, diagnostics technicians, and 24/7 flatbed tow trucks (from 50 GEL) are available across Tbilisi and Georgia.`,
          },
        ],
      };
    }

    const isSalvage = categorySlug === "dashlilebi";
    return {
      metaTitle: isSalvage
        ? `${fullEn} Used Auto Parts & Salvage Yards in Tbilisi & Georgia | FixUp`
        : `${fullEn} — ${svcLabel} in Tbilisi & Georgia | FixUp`,
      h1: isSalvage
        ? `${fullEn} — Original Used Auto Parts & Salvage Yards`
        : `${fullEn} — ${svcLabel}`,
      leadKa: isSalvage
        ? `Looking for original used OEM parts for ${fullEn} (${gens})? Connect with specialized ${brandName} salvage yards across Tbilisi (Isani, Feikrebi, Eliava, Dighomi) and nationwide delivery to Batumi, Kutaisi, and Rustavi.`
        : `Specialized ${svcLabel.toLowerCase()} for ${fullEn} (${gens}) in Tbilisi, Batumi, Kutaisi & Rustavi. Compare verified ${brandName} technicians, transparent GEL rates, and customer reviews on FixUp.ge.`,
      checklistKa: isSalvage
        ? [
            `${fullEn} body panels: hood, bumpers, fenders, doors, headlights & taillights`,
            pt === "ev"
              ? "Drive units, HV battery modules, BMS, on-board charger & heat pump parts"
              : pt === "hybrid"
                ? "Hybrid battery cells, inverter, ABS pump, engine & hybrid transmission"
                : "Complete engines, automatic/CVT/DSG gearboxes, turbos, radiators & alternators",
            "Suspension arms, struts, steering racks, wheel hubs & axles",
            "Nationwide courier dispatch across Georgia + optional workshop installation",
          ]
        : [
            `Model-specific ${svcLabel.toLowerCase()} tailored to ${fullEn} (${gens})`,
            "Upfront fault diagnostics and transparent GEL cost estimate before work begins",
            "OEM and quality aftermarket parts matched accurately by VIN",
            "Verified specialist mechanics in Tbilisi, Batumi, Kutaisi & Rustavi",
          ],
      priceRows: isSalvage
        ? [
            { work: "Parts sourcing via FixUp Concierge", price: "Free" },
            { work: "Used OEM parts & assemblies", price: "By generation & part" },
            { work: "On-site workshop installation", price: "From 30 GEL" },
          ]
        : [
            { work: `${svcLabel} — Diagnostics / Inspection`, price: "30 – 60 GEL" },
            { work: `${fullEn} ${svcLabel} Labor`, price: "Quote after inspection" },
            { work: "Concierge specialist matching", price: "Free (+995 574 04 79 94)" },
          ],
      faqs: [
        {
          question: `How much does ${svcLabel.toLowerCase()} cost for ${fullEn} in Georgia?`,
          answer: `Initial diagnostics starts from 30–60 GEL, while exact repair or part pricing depends on your ${fullEn} year (${gens}) and engine specification. Call +995 574 04 79 94 for an immediate quote.`,
        },
        {
          question: `Do mechanics on FixUp have experience specifically with ${fullEn}?`,
          answer: `Yes, the listings on this page focus on workshops servicing ${brandName} vehicles with proper diagnostic scanners and ${model} parts access.`,
        },
      ],
    };
  }

  // Russian (lang === "ru")
  if (!categorySlug) {
    return {
      metaTitle: `Ремонт и сервис ${fullEn} в Тбилиси и Грузии — мастера, разборка | FixUp`,
      h1: `${fullEn} — профильный ремонт, диагностика и запчасти в Грузии`,
      leadKa: `Проверенные мастера и профильные СТО по ремонту ${fullEn} (${gens}) в Тбилиси, Батуми, Кутаиси и Рустави: компьютерная диагностика, ${
        pt === "ev"
          ? "высоковольтная батарея, порт зарядки CCS2 и тепловой насос"
          : pt === "hybrid"
            ? "ремонт гибридной батареи (ВВБ), инвертора, блока ABS и трансмиссии"
            : "ремонт двигателя, АКПП/вариатора, турбины и ходовой части"
      }, а также разборки и новые запчасти.`,
      checklistKa: [
        `Компьютерная диагностика всех блоков и проверка ${fullEn} перед покупкой`,
        pt === "ev"
          ? "Проверка высоковольтной батареи (SOH), BMS, порта зарядки и теплового насоса"
          : pt === "hybrid"
            ? "Проверка и замена секций ВВБ с балансировкой, чистка кулера, ремонт инвертора и ABS"
            : "Замена цепи/ремня ГРМ, ремонт двигателя, системы охлаждения и коробки передач",
        "Ремонт ходовой части, тормозов, рулевой рейки и 3D развал-схождение",
        `Подбор оригинальных б/у запчастей (разборки ${fullEn}) и новых деталей по VIN`,
      ],
      priceRows: [
        { work: "Компьютерная диагностика", price: "30 – 60 ₾" },
        { work: "Диагностика ходовой части", price: "20 – 40 ₾" },
        { work: pt === "ev" ? "Замена масла в редукторе" : "Замена масла и фильтра ДВС", price: pt === "ev" ? "50 – 90 ₾" : "25 – 45 ₾" },
        { work: "Комплексная проверка перед покупкой", price: "80 – 140 ₾" },
      ],
      faqs: [
        {
          question: `Где найти проверенного мастера по ${fullEn} в Тбилиси или Батуми?`,
          answer: `Сравните профильные автосервисы ${brandName} по ценам и отзывам на FixUp.ge или позвоните на горячую линию +995 574 04 79 94 — мы бесплатно подберём специалиста.`,
        },
        {
          question: `Помогаете ли вы найти б/у запчасти (разборку) на ${fullEn}?`,
          answer: `Да! Перейдите во вкладку «Разборка и б/у запчасти» выше или позвоните по номеру +995 574 04 79 94 для связи с разборками ${brandName} в Исани, Фейкреби, Элиава и Дигоми.`,
        },
        {
          question: `Есть ли выездная диагностика и эвакуатор 24/7 для ${fullEn}?`,
          answer: `Да, выездные автоэлектрики, диагносты и эвакуаторы 24/7 (от 50 ₾) работают в Тбилиси, Батуми, Кутаиси и по всей Грузии.`,
        },
      ],
    };
  }

  const isSalvageRu = categorySlug === "dashlilebi";
  return {
    metaTitle: isSalvageRu
      ? `Разборка ${fullEn} в Тбилиси и Грузии — б/у оригинальные запчасти | FixUp`
      : `${fullEn} — ${svcLabel} в Тбилиси и Грузии | FixUp`,
    h1: isSalvageRu
      ? `Разборка ${fullEn} — оригинальные б/у запчасти в Грузии`
      : `${fullEn} — ${svcLabel}`,
    leadKa: isSalvageRu
      ? `Ищете оригинальные б/у запчасти на ${fullEn} (${gens})? Базы авторазборок в Тбилиси (Исани, Фейкреби, Элиава, Дигоми) и отправка деталей в Батуми, Кутаиси, Рустави и регионы.`
      : `Профессиональная услуга «${svcLabel}» для ${fullEn} (${gens}) в Тбилиси, Батуми, Кутаиси и Рустави. Сравните мастеров ${brandName}, цены в лари и запишитесь онлайн или по телефону.`,
    checklistKa: isSalvageRu
      ? [
          `Кузовные детали ${fullEn}: капот, бамперы, крылья, двери, фары и фонари`,
          pt === "ev"
            ? "Электромотор, модули высоковольтной батареи, BMS, инвертор и зарядный блок"
            : pt === "hybrid"
              ? "Секции гибридной батареи (ВВБ), инвертор, блок ABS, ДВС и трансмиссия e-CVT"
              : "Двигатели, АКПП/вариаторы/DSG, турбины, радиаторы, стартеры и генераторы",
          "Детали подвески: рычаги, амортизаторы, ступицы, приводы и рулевые рейки",
          "Доставка по Грузии и установка в партнёрском автосервисе с проверкой",
        ]
      : [
          `Специализированный сервис (${svcLabel.toLowerCase()}) с учётом допусков ${fullEn}`,
          "Точная предварительная диагностика и согласование сметы в лари до начала работ",
          "Подбор оригинальных и качественных аналоговых запчастей по VIN-коду",
          "Проверенные мастера в Тбилиси, Батуми, Кутаиси и Рустави",
        ],
    priceRows: isSalvageRu
      ? [
          { work: "Поиск запчасти через оператора FixUp", price: "Бесплатно" },
          { work: "Б/у оригинальные узлы и кузовщина", price: "По году и состоянию" },
          { work: "Установка и проверка на СТО", price: "От 30 ₾" },
        ]
      : [
          { work: `${svcLabel} — первичная диагностика`, price: "30 – 60 ₾" },
          { work: `Стоимость работ (${fullEn})`, price: "По результатам осмотра" },
          { work: "Подбор профильного мастера FixUp", price: "Бесплатно (+995 574 04 79 94)" },
        ],
    faqs: [
      {
        question: `Сколько стоит ${svcLabel.toLowerCase()} на ${fullEn} в Грузии?`,
        answer: `Первичная диагностика стоит 30–60 ₾, а итоговая цена работ и деталей зависит от поколения ${fullEn} (${gens}). Позвоните на +995 574 04 79 94 для быстрой оценки.`,
      },
      {
        question: `Работают ли мастера именно с моделью ${fullEn}?`,
        answer: `Да, на странице собраны автосервисы, специализирующиеся на марке ${brandName} и оснащённые профильным диагностическим оборудованием.`,
      },
    ],
  };
}

