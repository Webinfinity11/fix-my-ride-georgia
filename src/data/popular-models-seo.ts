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

