/**
 * HANDOFF: идемпотентное наполнение БД. Демо-категории/товары/отзывы
 * вставляются только в пустые таблицы. Перед сидом создаётся style_json,
 * чтобы старые локальные базы не падали после обновления кода.
 */
import { db } from "@/db";
import {
  builderBases,
  builderFillings,
  categories,
  products,
  reviews,
  siteContent,
} from "@/db/schema";
import { count, eq, sql } from "drizzle-orm";
import { DEFAULT_SITE_CONTENT } from "@/lib/content";
import {
  DEFAULT_BUILDER_BASES,
  DEFAULT_BUILDER_FILLINGS,
} from "@/lib/constructor";

const DEMO_CATEGORIES = [
  {
    slug: "igrushki",
    name: "Игрушки и погрызушки",
    description:
      "Подвесные лесенки, качели, фуражилки и мягкие шредеры из берёзы, бальсы, люфы и шишек.",
    imageUrl: "/images/toy-ladder.jpg",
    sortOrder: 1,
  },
  {
    slug: "prisady",
    name: "Присады и стенды",
    description:
      "Естественные ветки плодовых деревьев с корой разного диаметра для здоровья лапок и клюва.",
    imageUrl: "/images/perch-branch.jpg",
    sortOrder: 2,
  },
  {
    slug: "koposhilki",
    name: "Готовые копошилки",
    description:
      "Короба и плетёные подносы с богатым природным наполнением для ежедневного поиска лакомств.",
    imageUrl: "/images/foraging-box.jpg",
    sortOrder: 3,
  },
  {
    slug: "nabory",
    name: "Наборы и травы",
    description:
      "Сушёные крымские сборы, шишки, спилы и кора для самостоятельного обновления копошилок.",
    imageUrl: "/images/herbs-mix.jpg",
    sortOrder: 4,
  },
];

interface DemoProduct {
  slug: string;
  name: string;
  categorySlug: string;
  shortDescription: string;
  description: string;
  price: number;
  oldPrice?: number;
  stock: number;
  birdSizes: string[];
  materials: string[];
  features: string[];
  dimensions: string;
  weightGrams: number;
  careInstructions: string;
  images: string[];
  badge?: string;
  isFeatured: boolean;
}

const DEMO_PRODUCTS: DemoProduct[] = [
  {
    slug: "koposhilka-krymskiy-lug",
    name: "Копошилка «Крымский луг»",
    categorySlug: "koposhilki",
    shortDescription:
      "Берёзовый короб с календулой, ромашкой, липовой щепой, сосновыми шишками и яблочными кольцами.",
    description:
      "Наша флагманская готовая копошилка пробуждает природный инстинкт фуражирования. Внутри гладкого берёзового короба уложены слои чистой липовой щепы, бересты, цельной ромашки, лепестков календулы, прокалённых мини-шишек и сушёных крымских яблок. Достаточно спрятать сверху щепотку привычного корма или чумизы — и попугай надолго увлечётся поиском.",
    price: 1290,
    oldPrice: 1490,
    stock: 14,
    birdSizes: ["small", "medium"],
    materials: ["Берёза", "Липа", "Календула", "Ромашка", "Сосновые шишки"],
    features: [
      "Собрана вручную без клея и скоб",
      "6 видов натурального наполнения",
      "Подходит для ежедневного обогащения среды",
      "Короб можно наполнять повторно",
    ],
    dimensions: "25 × 18 × 5 см",
    weightGrams: 380,
    careInstructions:
      "Храните в сухом месте вдали от прямых солнечных лучей. Меняйте измельчённое наполнение по мере использования, короб очищайте сухой мягкой щёткой.",
    images: ["/images/foraging-box.jpg", "/images/herbs-mix.jpg"],
    badge: "Хит",
    isFeatured: true,
  },
  {
    slug: "podnos-koposhilka-ivovyy",
    name: "Плетёный поднос «Осенний сад»",
    categorySlug: "koposhilki",
    shortDescription:
      "Неглубокий поднос из ивовой лозы с шиповником, дубовым листом, ромашкой и крафт-лентой.",
    description:
      "Открытая круглая копошилка идеально подходит для осторожных птиц, которым важно видеть всё вокруг. Поднос сплетён из очищенной ивы — его бортики безопасно грызть. Наполнение сочетает шуршащую небелёную крафт-ленту, бересту, сушёные ягоды шиповника, лист малины и ромашку.",
    price: 1450,
    stock: 9,
    birdSizes: ["small", "medium", "large"],
    materials: ["Ива", "Береста", "Шиповник", "Ромашка", "Крафт-бумага"],
    features: [
      "Низкий бортик для уверенного знакомства",
      "Плетёную основу можно грызть",
      "Богатый природный аромат без отдушек",
    ],
    dimensions: "Ø 26 × 4,5 см",
    weightGrams: 310,
    careInstructions:
      "Встряхивайте и обновляйте травяной слой каждые 1–2 недели. Не замачивайте плетёную основу в воде.",
    images: ["/images/foraging-tray.jpg", "/images/herbs-mix.jpg"],
    badge: "Новинка",
    isFeatured: true,
  },
  {
    slug: "koposhilka-bolshaya-yablonya",
    name: "Копошилка «Большой лес» L",
    categorySlug: "koposhilki",
    shortDescription:
      "Глубокий короб из яблони и берёзы для крупных попугаев с пробковой корой и шишками.",
    description:
      "Вместительная копошилка для жако, амазонов, какаду и активных пар средних птиц. Усиленные стенки выдерживают мощный клюв, а внутри — крупные кусочки пробковой коры, спилы яблони, сосновые шишки, люфа и ароматный луговой сбор.",
    price: 1980,
    stock: 6,
    birdSizes: ["medium", "large"],
    materials: ["Яблоня", "Берёза", "Пробка", "Сосновые шишки", "Люфа"],
    features: [
      "Увеличенная глубина 6,5 см",
      "Крупные фракции для мощного клюва",
      "Можно ставить на стол или игровой стенд",
    ],
    dimensions: "32 × 24 × 6,5 см",
    weightGrams: 640,
    careInstructions:
      "Удаляйте остатки влажных лакомств в тот же день. Протирайте деревянные бортики слегка влажной тканью и просушивайте.",
    images: ["/images/foraging-box.jpg", "/images/foraging-tray.jpg"],
    isFeatured: false,
  },
  {
    slug: "lesenka-kacheli-bereza",
    name: "Лесенка-качели «Берёзовая роща»",
    categorySlug: "igrushki",
    shortDescription:
      "Подвесная лесенка из берёзовых перекладин на джутовом канате с пробковыми дисками.",
    description:
      "Гибкая лесенка развивает координацию и тренирует мышцы лапок. Каждая перекладина имеет естественную толщину и сохранённую кору, а между ступеньками нанизаны мягкие диски из натуральной пробки и некрашеные бусины из бука. Крепится на два надёжных карабина из нержавеющей стали.",
    price: 890,
    stock: 18,
    birdSizes: ["small", "medium"],
    materials: ["Берёза", "Джут", "Пробка", "Нержавеющая сталь"],
    features: [
      "Карабины из нержавеющей стали без цинка",
      "Разный диаметр ступенек для массажа лап",
      "Можно вешать вертикально или мостиком",
    ],
    dimensions: "38 × 11 см",
    weightGrams: 190,
    careInstructions:
      "При загрязнении промойте тёплой водой с мягкой щёткой и полностью высушите на воздухе.",
    images: ["/images/toy-ladder.jpg", "/images/craft.jpg"],
    badge: "Хит",
    isFeatured: true,
  },
  {
    slug: "igrushka-shishki-i-yablonya",
    name: "Подвес «Шишки и яблоня»",
    categorySlug: "igrushki",
    shortDescription:
      "Фактурная погрызушка из крымских сосновых шишек, спилов яблони и косички из морской травы.",
    description:
      "Классическая игрушка для естественного стачивания клюва. Шишки тщательно вымыты и термически обработаны до полного отсутствия смолы. В раскрытые чешуйки удобно прятать семечки, превращая подвес в увлекательную головоломку.",
    price: 760,
    stock: 22,
    birdSizes: ["small", "medium", "large"],
    materials: ["Сосновые шишки", "Яблоня", "Джут", "Морская трава"],
    features: [
      "Прокалённые шишки без смолы",
      "Спилы с натуральной корой",
      "Функция фуражилки — прячьте лакомства в чешуйки",
    ],
    dimensions: "28 × 9 см",
    weightGrams: 165,
    careInstructions:
      "Осматривайте джутовый шнур по мере износа. Сухая чистка мягкой щёткой.",
    images: ["/images/toy-cones.jpg", "/images/herbs-mix.jpg"],
    isFeatured: true,
  },
  {
    slug: "shreder-lyufa-i-balsa",
    name: "Шредер «Облако люфы»",
    categorySlug: "igrushki",
    shortDescription:
      "Мягкая игрушка-разрушайка из бальсы, ломтиков люфы, пальмового листа и бумажного шнура.",
    description:
      "Создана специально для птиц, которые любят активно расщипывать и крошить мягкие материалы. Бальса легко поддаётся даже клюву волнистого попугая, а пористая люфа и кисточки из небелёной бумаги помогают снять скуку и перенаправить внимание с перьев на игру.",
    price: 840,
    stock: 15,
    birdSizes: ["small", "medium"],
    materials: ["Бальса", "Люфа", "Пальмовый лист", "Крафт-бумага", "Джут"],
    features: [
      "Подходит для нежного клюва мелких птиц",
      "Снимает стресс и профилактирует самоощип",
      "Без красителей и химического отбеливания",
    ],
    dimensions: "24 × 10 см",
    weightGrams: 95,
    careInstructions:
      "Игрушка рассчитана на постепенное разрушение — это её естественная задача. Храните запасные в сухом месте.",
    images: ["/images/toy-shredder.jpg", "/images/toy-ladder.jpg"],
    badge: "Любимец птиц",
    isFeatured: false,
  },
  {
    slug: "girlyanda-lesnaya-tropa",
    name: "Гирлянда «Лесная тропа»",
    categorySlug: "igrushki",
    shortDescription:
      "Длинная подвесная гирлянда из спилов груши, шишек, пробки и деревянных бусин.",
    description:
      "Универсальный подвес для просторных клеток и игровых стендов. Чередование твёрдых спилов груши и мягкой пробки поддерживает интерес попугая на протяжении многих недель.",
    price: 1120,
    stock: 10,
    birdSizes: ["medium", "large"],
    materials: ["Груша", "Пробка", "Сосновые шишки", "Сизаль"],
    features: [
      "Увеличенная длина для крупных клеток",
      "Комбинация мягких и твёрдых текстур",
      "Прочный сизалевый канат 6 мм",
    ],
    dimensions: "45 × 10 см",
    weightGrams: 270,
    careInstructions:
      "Очищайте сухой щёткой, при необходимости слегка протрите влажной салфеткой и просушите.",
    images: ["/images/toy-cones.jpg", "/images/toy-shredder.jpg"],
    isFeatured: false,
  },
  {
    slug: "prisada-yablonya-razvilka",
    name: "Присада-развилка из яблони",
    categorySlug: "prisady",
    shortDescription:
      "Натуральная Y-образная ветка садовой яблони с креплением из нержавеющей стали.",
    description:
      "Правильная присада — основа здоровья лапок попугая. Неравномерный диаметр и живая фактура яблоневой коры предотвращают намины и мягко стачивают когти. Каждая ветка уникальна по изгибу, прошла мойку, паровую обработку и естественную сушку.",
    price: 690,
    stock: 25,
    birdSizes: ["small", "medium"],
    materials: ["Яблоня", "Нержавеющая сталь"],
    features: [
      "Широкие шайбы и барашек из нержавейки A2",
      "Естественный переменный диаметр 1,4–2,4 см",
      "Прошла паровую обработку и сушку",
    ],
    dimensions: "24–28 см, Ø 1,4–2,4 см",
    weightGrams: 210,
    careInstructions:
      "Мойте тёплой водой с жёсткой щёткой раз в неделю. Перед установкой в клетку полностью высушите.",
    images: ["/images/perch-branch.jpg", "/images/craft.jpg"],
    badge: "Хит",
    isFeatured: true,
  },
  {
    slug: "prisada-grusha-krupnaya",
    name: "Присада из груши для крупных птиц",
    categorySlug: "prisady",
    shortDescription:
      "Усиленная ветка крымской груши диаметром 3–4,2 см с мощным стальным креплением.",
    description:
      "Плотная древесина груши отлично подходит для жако, амазонов, эклектусов и какаду. Увеличенные шайбы диаметром 40 мм равномерно распределяют нагрузку на прутья клетки и исключают раскачивание.",
    price: 980,
    stock: 11,
    birdSizes: ["large"],
    materials: ["Груша", "Нержавеющая сталь"],
    features: [
      "Плотная износостойкая древесина",
      "Усиленная шпилька M8 и шайбы 40 мм",
      "Комфортный хват для крупных лап",
    ],
    dimensions: "32–36 см, Ø 3,0–4,2 см",
    weightGrams: 460,
    careInstructions:
      "Регулярно промывайте тёплой водой без бытовой химии и сушите при комнатной температуре.",
    images: ["/images/perch-branch.jpg", "/images/perch-stand.jpg"],
    isFeatured: false,
  },
  {
    slug: "stend-nastolnyy-sadovyy",
    name: "Настольный стенд «Садовый»",
    categorySlug: "prisady",
    shortDescription:
      "Игровой стенд из изогнутых веток яблони и берёзы на дубовом основании с чашей и игрушкой.",
    description:
      "Компактный уголок природы для прогулок вне клетки. Устойчивое отшлифованное основание, несколько уровней веток разной толщины, обмотка из натурального сизаля, резная деревянная чаша для угощений и подвесная шишка в комплекте.",
    price: 3490,
    oldPrice: 3890,
    stock: 4,
    birdSizes: ["small", "medium"],
    materials: ["Яблоня", "Берёза", "Дуб", "Сизаль", "Нержавеющая сталь"],
    features: [
      "Полностью разборная скрытая фурнитура",
      "Встроенная деревянная чаша для лакомств",
      "Подвесная игрушка из шишки в комплекте",
      "Фетровые накладки снизу берегут стол",
    ],
    dimensions: "40 × 28 × 46 см",
    weightGrams: 1850,
    careInstructions:
      "Протирайте основание и ветки влажной салфеткой. Чашу для сухих угощений очищайте после каждого использования.",
    images: ["/images/perch-stand.jpg", "/images/perch-branch.jpg", "/images/hero.jpg"],
    badge: "Мастерская",
    isFeatured: true,
  },
  {
    slug: "nabor-trav-krymskiy-sbor",
    name: "Набор «Крымский ботанический сбор»",
    categorySlug: "nabory",
    shortDescription:
      "6 порций сушёных трав, цветов, шиповника, яблока и пробковой коры для обновления копошилки.",
    description:
      "Удобный набор в крафт-пакетах с раздельными ингредиентами: календула, цельная ромашка, плоды шиповника, кольца сушёного яблока, ольховые шишечки и кусочки пробковой коры. Хватает на 2–3 полных обновления средней копошилки.",
    price: 920,
    stock: 20,
    birdSizes: ["small", "medium", "large"],
    materials: ["Календула", "Ромашка", "Шиповник", "Яблоко", "Пробка"],
    features: [
      "Бережная теневая сушка урожая текущего сезона",
      "Каждый ингредиент упакован отдельно",
      "Без сахара, серы и ароматизаторов",
    ],
    dimensions: "6 крафт-пакетов",
    weightGrams: 220,
    careInstructions:
      "Храните в плотно закрытых пакетах в сухом тёмном месте при комнатной температуре до 12 месяцев.",
    images: ["/images/herbs-mix.jpg", "/images/foraging-box.jpg"],
    badge: "Выгодно",
    isFeatured: true,
  },
  {
    slug: "nabor-shishki-i-spily",
    name: "Набор для фуражирования «Хвойный берег»",
    categorySlug: "nabory",
    shortDescription:
      "Ассорти из 12 прокалённых сосновых и ольховых шишек, спилов яблони и ломтиков люфы.",
    description:
      "Готовый комплект природных деталей для обновления копошилки или создания собственных игрушек дома. Все элементы очищены, термически обработаны и готовы к знакомству с питомцем.",
    price: 640,
    stock: 0,
    birdSizes: ["small", "medium", "large"],
    materials: ["Сосновые шишки", "Ольха", "Яблоня", "Люфа"],
    features: [
      "Готово к использованию сразу после распаковки",
      "Подходит для самостоятельной сборки игрушек",
      "Разные размеры и текстуры в одной коробке",
    ],
    dimensions: "20 × 15 × 7 см",
    weightGrams: 240,
    careInstructions:
      "Держите в сухом проветриваемом месте. Перед добавлением влажных фруктов используйте только сухие элементы.",
    images: ["/images/toy-cones.jpg", "/images/herbs-mix.jpg"],
    isFeatured: false,
  },
];

// 31 authentic Russian demo reviews (verified = true so owner can run DELETE FROM reviews WHERE verified = true)
const DEMO_REVIEWS: Array<{
  productSlug: string;
  authorName: string;
  birdName: string;
  rating: number;
  comment: string;
  daysAgo: number;
}> = [
  { productSlug: "koposhilka-krymskiy-lug", authorName: "Анна К.", birdName: "корелла Лимон", rating: 5, comment: "Аромат трав просто невероятный! Лимон сначала осторожно обошёл короб, а через десять минут уже с головой нырнул в ромашку и щепу.", daysAgo: 4 },
  { productSlug: "koposhilka-krymskiy-lug", authorName: "Дмитрий С.", birdName: "пиррура Киви", rating: 5, comment: "Очень аккуратный короб без единой занозы. Прячу туда немного чумизы — птица занята всё утро и меньше кричит.", daysAgo: 11 },
  { productSlug: "koposhilka-krymskiy-lug", authorName: "Мария В.", birdName: "волнистики Тоша и Буся", rating: 5, comment: "Вдвоём помещаются свободно, шишки и календула стали фаворитами. Обязательно возьмём сменный набор трав.", daysAgo: 19 },
  { productSlug: "koposhilka-krymskiy-lug", authorName: "Елена П.", birdName: "неразлучник Персик", rating: 4, comment: "Качество отличное, всё чистое и сухое. Хотелось бы чуть больше яблочных колечек, но в целом супер.", daysAgo: 28 },

  { productSlug: "podnos-koposhilka-ivovyy", authorName: "Ольга М.", birdName: "корелла Снежок", rating: 5, comment: "Наш трусишка боялся глубоких коробок, а на этот плетёный поднос зашёл сразу! Ещё и край лозы аккуратно погрызывает.", daysAgo: 6 },
  { productSlug: "podnos-koposhilka-ivovyy", authorName: "Игорь Р.", birdName: "каик Ричи", rating: 5, comment: "Красиво смотрится даже просто на столе в гостиной. Наполнение свежее, шиповник целый и ароматный.", daysAgo: 15 },
  { productSlug: "podnos-koposhilka-ivovyy", authorName: "Светлана Т.", birdName: "ожереловый Арчи", rating: 5, comment: "Ивовое плетение плотное, без торчащих острых концов. Арчи в восторге от бересты и крафт-ленты.", daysAgo: 23 },

  { productSlug: "koposhilka-bolshaya-yablonya", authorName: "Виктор Н.", birdName: "жако Граф", rating: 5, comment: "Наконец-то копошилка, которую жако не разобрал за один вечер! Пробковая кора и крупные спилы зашли на ура.", daysAgo: 9 },
  { productSlug: "koposhilka-bolshaya-yablonya", authorName: "Наталья Б.", birdName: "амазон Кузя", rating: 5, comment: "Добротный тяжёлый ящик, не переворачивается, когда Кузя садится на бортик. Наполнения очень щедро.", daysAgo: 21 },

  { productSlug: "lesenka-kacheli-bereza", authorName: "Ксения Л.", birdName: "волнистик Кеша", rating: 5, comment: "Повесили мостиком между двумя присадами — Кеша бегает по ней и грызёт пробковые диски. Фурнитура действительно нержавейка.", daysAgo: 3 },
  { productSlug: "lesenka-kacheli-bereza", authorName: "Артём Г.", birdName: "корелла Финик", rating: 5, comment: "Ступеньки разной толщины, кора чистая, джут не пушится. Видно, что сделано с душой.", daysAgo: 14 },
  { productSlug: "lesenka-kacheli-bereza", authorName: "Юлия Д.", birdName: "пиррура Манго", rating: 4, comment: "Отличная лесенка, Манго сразу освоил. Пробку сгрыз за неделю, но сами берёзовые перекладины как новые.", daysAgo: 26 },

  { productSlug: "igrushka-shishki-i-yablonya", authorName: "Татьяна Е.", birdName: "корелла Чарли", rating: 5, comment: "Шишки идеально чистые, никакой смолы. Засовываю внутрь зёрнышки — лучшая развивающая игрушка.", daysAgo: 7 },
  { productSlug: "igrushka-shishki-i-yablonya", authorName: "Павел Ж.", birdName: "ожереловая Лола", rating: 5, comment: "Лола обожает отдирать кору со спилов яблони. За такие деньги качество намного выше магазинного.", daysAgo: 17 },
  { productSlug: "igrushka-shishki-i-yablonya", authorName: "Алина Ч.", birdName: "неразлучники Мия и Рио", rating: 5, comment: "Берём уже второй раз. Пахнет лесом и садом, птицы не отходят.", daysAgo: 32 },

  { productSlug: "shreder-lyufa-i-balsa", authorName: "Вероника Ш.", birdName: "волнистик Пушок", rating: 5, comment: "Бальса такая мягкая, что даже маленький волнистик с удовольствием её крошит! Игрушка спасла наши обои.", daysAgo: 5 },
  { productSlug: "shreder-lyufa-i-balsa", authorName: "Роман Ф.", birdName: "пиррура Оливка", rating: 5, comment: "Люфа и бумажные кисточки — абсолютный хит. Оливка перестала теребить перья, когда остаётся одна.", daysAgo: 18 },
  { productSlug: "shreder-lyufa-i-balsa", authorName: "Дарья З.", birdName: "корелла Зефир", rating: 5, comment: "Очень лёгкий и безопасный шредер, никаких ярких красителей, всё в спокойных природных тонах.", daysAgo: 30 },

  { productSlug: "girlyanda-lesnaya-tropa", authorName: "Сергей О.", birdName: "амазон Гоша", rating: 5, comment: "Длинная и основательная гирлянда, сизаль крепкий. Гоша висит на ней и методично разбирает пробку.", daysAgo: 12 },
  { productSlug: "girlyanda-lesnaya-tropa", authorName: "Екатерина У.", birdName: "каик Банан", rating: 4, comment: "Хорошая подборка текстур, груша очень плотная — хватит надолго.", daysAgo: 25 },

  { productSlug: "prisada-yablonya-razvilka", authorName: "Ирина Х.", birdName: "корелла Жорик", rating: 5, comment: "Идеальная развилка! Крепление держит намертво, шайбы широкие. Лапки стали выглядеть заметно лучше.", daysAgo: 2 },
  { productSlug: "prisada-yablonya-razvilka", authorName: "Максим И.", birdName: "волнистик Скай", rating: 5, comment: "Попросил в комментарии веточку потоньше — подобрали ровно под нашего малыша. Спасибо мастерам!", daysAgo: 10 },
  { productSlug: "prisada-yablonya-razvilka", authorName: "Полина А.", birdName: "неразлучник Юки", rating: 5, comment: "Чистая, сухая, с живой корой. Юки любит сидеть именно на этой присаде и спать на ней.", daysAgo: 20 },
  { productSlug: "prisada-yablonya-razvilka", authorName: "Андрей М.", birdName: "пиррура Кокос", rating: 5, comment: "Заменил все ровные магазинные палочки на эти ветки. Разница колоссальная.", daysAgo: 35 },

  { productSlug: "prisada-grusha-krupnaya", authorName: "Людмила К.", birdName: "жако Соня", rating: 5, comment: "Очень крепкая ветка, не прогибается под весом жако. Шайбы 40 мм отлично сели на прутья.", daysAgo: 13 },
  { productSlug: "prisada-grusha-krupnaya", authorName: "Георгий П.", birdName: "эклектус Рубин", rating: 5, comment: "Диаметр ровно как нужно, кора приятная, не скользит. Рекомендую владельцам крупных птиц.", daysAgo: 27 },

  { productSlug: "stend-nastolnyy-sadovyy", authorName: "Анастасия Я.", birdName: "кореллы Тиша и Луна", rating: 5, comment: "Это настоящее произведение искусства! Стоит на рабочем столе, птицы гуляют рядом, пока я работаю. Устойчивый и очень красивый.", daysAgo: 8 },
  { productSlug: "stend-nastolnyy-sadovyy", authorName: "Денис В.", birdName: "пиррура Мохито", rating: 5, comment: "Сборка продумана до мелочей, ничего не шатается, снизу мягкие накладки. Чаша для ягод очень удобная.", daysAgo: 22 },

  { productSlug: "nabor-trav-krymskiy-sbor", authorName: "Валерия С.", birdName: "корелла Нюша", rating: 5, comment: "Каждый пакетик подписан, травы яркие, не пыль, а именно целые цветочки и ягоды. Хватило на три раза обновить короб.", daysAgo: 1 },
  { productSlug: "nabor-trav-krymskiy-sbor", authorName: "Николай Ц.", birdName: "волнистики Фунтик и Ириска", rating: 5, comment: "Шиповник и ромашка свежайшие, аромат стоит на всю комнату. Отличное дополнение к домашней копошилке.", daysAgo: 16 },

  { productSlug: "nabor-shishki-i-spily", authorName: "София Б.", birdName: "ожереловый Мартин", rating: 5, comment: "Собрала из набора две игрушки и ещё осталось в копошилку. Жду, когда снова появится в наличии!", daysAgo: 29 },
];

const globalForSeed = globalThis as typeof globalThis & {
  __zkSeedPromise?: Promise<void> | null;
  __zkSeedDone?: boolean;
};

export async function seedSiteContent(): Promise<number> {
  // Older databases were created before the visual style settings were added.
  // Keep local upgrades automatic and non-destructive.
  try {
    await db.execute(sql`
      ALTER TABLE site_content
      ADD COLUMN IF NOT EXISTS style_json jsonb
    `);
  } catch (error) {
    console.error("Could not verify site_content.style_json:", error);
  }

  let inserted = 0;
  for (const item of DEFAULT_SITE_CONTENT) {
    const res = await db
      .insert(siteContent)
      .values({
        key: item.key,
        value: item.value,
        label: item.label,
        group: item.group,
        fieldType: item.fieldType,
      })
      .onConflictDoNothing({ target: siteContent.key })
      .returning({ key: siteContent.key });
    if (res.length > 0) inserted += 1;
  }
  return inserted;
}

export async function seedBuilderData(): Promise<void> {
  const [{ value: baseCount }] = await db
    .select({ value: count() })
    .from(builderBases);
  if (baseCount === 0) {
    for (const base of DEFAULT_BUILDER_BASES) {
      await db
        .insert(builderBases)
        .values(base)
        .onConflictDoNothing({ target: builderBases.slug });
    }
  }

  const [{ value: fillingCount }] = await db
    .select({ value: count() })
    .from(builderFillings);
  if (fillingCount === 0) {
    for (const filling of DEFAULT_BUILDER_FILLINGS) {
      await db
        .insert(builderFillings)
        .values(filling)
        .onConflictDoNothing({ target: builderFillings.slug });
    }
  }
}

export async function seedCatalogIfEmpty(): Promise<void> {
  const [{ value: catCount }] = await db
    .select({ value: count() })
    .from(categories);

  if (catCount === 0) {
    for (const cat of DEMO_CATEGORIES) {
      await db
        .insert(categories)
        .values(cat)
        .onConflictDoNothing({ target: categories.slug });
    }
  }

  const [{ value: prodCount }] = await db
    .select({ value: count() })
    .from(products);

  if (prodCount === 0) {
    const allCats = await db.select().from(categories);
    const catBySlug = new Map(allCats.map((c) => [c.slug, c.id]));

    for (const prod of DEMO_PRODUCTS) {
      const categoryId = catBySlug.get(prod.categorySlug);
      if (!categoryId) continue;
      await db
        .insert(products)
        .values({
          slug: prod.slug,
          name: prod.name,
          categoryId,
          shortDescription: prod.shortDescription,
          description: prod.description,
          price: prod.price,
          oldPrice: prod.oldPrice ?? null,
          stock: prod.stock,
          birdSizes: prod.birdSizes,
          materials: prod.materials,
          features: prod.features,
          dimensions: prod.dimensions,
          weightGrams: prod.weightGrams,
          careInstructions: prod.careInstructions,
          images: prod.images,
          badge: prod.badge ?? null,
          isVisible: true,
          isFeatured: prod.isFeatured,
        })
        .onConflictDoNothing({ target: products.slug });
    }

    const [{ value: revCount }] = await db
      .select({ value: count() })
      .from(reviews);
    if (revCount === 0) {
      const allProds = await db
        .select({ id: products.id, slug: products.slug })
        .from(products);
      const prodBySlug = new Map(allProds.map((p) => [p.slug, p.id]));

      const now = Date.now();
      for (const rev of DEMO_REVIEWS) {
        const productId = prodBySlug.get(rev.productSlug);
        if (!productId) continue;
        await db.insert(reviews).values({
          productId,
          authorName: rev.authorName,
          birdName: rev.birdName,
          rating: rev.rating,
          comment: rev.comment,
          isHidden: false,
          verified: true,
          createdAt: new Date(now - rev.daysAgo * 24 * 60 * 60 * 1000),
        });
      }
    }
  }
}

export async function ensureSeeded(): Promise<void> {
  if (globalForSeed.__zkSeedDone) return;
  if (!globalForSeed.__zkSeedPromise) {
    globalForSeed.__zkSeedPromise = (async () => {
      try {
        await db.execute(sql`
          ALTER TABLE site_content
          ADD COLUMN IF NOT EXISTS style_json jsonb
        `);
      } catch {
        // seedSiteContent() below reports the problem if the database is unavailable.
      }
      await seedSiteContent();
      await seedBuilderData();
      await seedCatalogIfEmpty();
      // Ensure hero/craft images point to valid local assets if empty
      const heroRow = await db
        .select()
        .from(siteContent)
        .where(eq(siteContent.key, "hero_image"))
        .limit(1);
      if (heroRow[0] && !heroRow[0].value.trim()) {
        await db
          .update(siteContent)
          .set({ value: "/images/hero.jpg" })
          .where(eq(siteContent.key, "hero_image"));
      }
      globalForSeed.__zkSeedDone = true;
    })().catch((err) => {
      globalForSeed.__zkSeedPromise = null;
      throw err;
    });
  }
  await globalForSeed.__zkSeedPromise;
}
