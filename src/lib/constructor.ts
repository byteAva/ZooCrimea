import { db } from "@/db";
import {
  builderBases,
  builderFillings,
  type BuilderBase,
  type BuilderFilling,
  type CustomBoxConfig,
} from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { normalizeImageUrl } from "./format";

export interface BuilderData {
  bases: BuilderBase[];
  fillings: BuilderFilling[];
}

export interface BuilderSelectionInput {
  baseId: number;
  fillings: Array<{ id: number; quantity: number }>;
  birdName?: string;
  note?: string;
}

export interface BuilderQuote {
  unitPrice: number;
  totalWeightGrams: number;
  totalFillingUnits: number;
  config: CustomBoxConfig;
}

export const DEFAULT_BUILDER_BASES = [
  {
    slug: "korob-lipa-s",
    name: "Короб из липы S",
    description:
      "Компактный лёгкий короб из необработанной липы с низкими бортиками — удобно для волнистых и неразлучников.",
    birdSize: "small",
    dimensions: "18 × 14 × 4 см",
    price: 490,
    maxFillings: 4,
    imageUrl: "/images/foraging-box.jpg",
    isActive: true,
    sortOrder: 1,
  },
  {
    slug: "korob-bereza-m",
    name: "Короб из берёзы M",
    description:
      "Универсальная основа из гладкой берёзы для ежедневного фуражирования корелл, пиррур и каиков.",
    birdSize: "medium",
    dimensions: "25 × 18 × 5 см",
    price: 690,
    maxFillings: 6,
    imageUrl: "/images/foraging-box.jpg",
    isActive: true,
    sortOrder: 2,
  },
  {
    slug: "podnos-iva-ml",
    name: "Плетёный поднос из ивы",
    description:
      "Фактурный поднос ручного плетения из очищенной ивовой лозы — края тоже можно с удовольствием погрызть.",
    birdSize: "all",
    dimensions: "Ø 26 × 4,5 см",
    price: 820,
    maxFillings: 7,
    imageUrl: "/images/foraging-tray.jpg",
    isActive: true,
    sortOrder: 3,
  },
  {
    slug: "yashchik-yablonya-l",
    name: "Большой ящик из яблони L",
    description:
      "Прочная глубокая копошилка для жако, амазонов, какаду и пар средних попугаев с запасом для крупных шишек.",
    birdSize: "large",
    dimensions: "32 × 24 × 6,5 см",
    price: 1090,
    maxFillings: 10,
    imageUrl: "/images/foraging-box.jpg",
    isActive: true,
    sortOrder: 4,
  },
];

export const DEFAULT_BUILDER_FILLINGS = [
  {
    slug: "kalendula-lepestki",
    name: "Лепестки календулы",
    category: "herbs",
    description: "Яркие солнечные соцветия бережной теневой сушки, богатые каротиноидами.",
    price: 140,
    weightGrams: 25,
    imageUrl: "/images/herbs-mix.jpg",
    isActive: true,
    sortOrder: 1,
  },
  {
    slug: "romashka-aptechnaya",
    name: "Ромашка цельная",
    category: "herbs",
    description: "Ароматные целые корзинки крымской ромашки для мягкого успокаивающего поиска.",
    price: 130,
    weightGrams: 25,
    imageUrl: "/images/herbs-mix.jpg",
    isActive: true,
    sortOrder: 2,
  },
  {
    slug: "sbor-lugovoy",
    name: "Луговой сбор (клевер, одуванчик, лист малины)",
    category: "herbs",
    description: "Шуршащая травяная подушка, в которой удобно прятать мелкие зёрна и ягоды.",
    price: 170,
    weightGrams: 40,
    imageUrl: "/images/foraging-tray.jpg",
    isActive: true,
    sortOrder: 3,
  },
  {
    slug: "shchepa-lipa",
    name: "Щепа липы и берёзы",
    category: "wood",
    description: "Чистая обеспыленная крупная стружка — идеальный базовый слой для копошения.",
    price: 110,
    weightGrams: 60,
    imageUrl: "/images/foraging-box.jpg",
    isActive: true,
    sortOrder: 4,
  },
  {
    slug: "kora-probkovaya",
    name: "Кусочки пробковой коры",
    category: "wood",
    description: "Мягкая упругая кора, которую обожают крошить клювом и мелкие, и крупные птицы.",
    price: 190,
    weightGrams: 35,
    imageUrl: "/images/herbs-mix.jpg",
    isActive: true,
    sortOrder: 5,
  },
  {
    slug: "spily-yabloni",
    name: "Тонкие спилы яблони с корой",
    category: "wood",
    description: "Натуральные кружочки садовой яблони для перекладывания и стачивания клюва.",
    price: 150,
    weightGrams: 50,
    imageUrl: "/images/toy-cones.jpg",
    isActive: true,
    sortOrder: 6,
  },
  {
    slug: "shishki-sosna-mini",
    name: "Крымские сосновые шишки (мини)",
    category: "cones",
    description: "Промытые и прокалённые открытые шишки без смолы — отлично удерживают семена.",
    price: 160,
    weightGrams: 45,
    imageUrl: "/images/toy-cones.jpg",
    isActive: true,
    sortOrder: 7,
  },
  {
    slug: "shishki-olha",
    name: "Ольховые шишечки",
    category: "cones",
    description: "Миниатюрные лёгкие шишечки для волнистых, неразлучников и корелл.",
    price: 120,
    weightGrams: 30,
    imageUrl: "/images/herbs-mix.jpg",
    isActive: true,
    sortOrder: 8,
  },
  {
    slug: "shipovnik-yagody",
    name: "Плоды шиповника сушёные",
    category: "treats",
    description: "Целые крымские ягоды — источник витамина C и интересная «добыча» в коробке.",
    price: 180,
    weightGrams: 40,
    imageUrl: "/images/foraging-tray.jpg",
    isActive: true,
    sortOrder: 9,
  },
  {
    slug: "yabloko-koltsa",
    name: "Кольца сушёного яблока",
    category: "treats",
    description: "Натуральные ломтики без сахара и серы из крымских садовых яблок.",
    price: 170,
    weightGrams: 35,
    imageUrl: "/images/herbs-mix.jpg",
    isActive: true,
    sortOrder: 10,
  },
  {
    slug: "lyufa-lomtiki",
    name: "Ломтики натуральной люфы",
    category: "texture",
    description: "Пористые растительные губки, в ячейки которых можно засыпать чумизу.",
    price: 160,
    weightGrams: 20,
    imageUrl: "/images/toy-shredder.jpg",
    isActive: true,
    sortOrder: 11,
  },
  {
    slug: "kraft-struzhka",
    name: "Небелёная крафт-лента и береста",
    category: "texture",
    description: "Лёгкий шуршащий слой из завитой бересты и экологичной бумажной ленты.",
    price: 120,
    weightGrams: 30,
    imageUrl: "/images/foraging-tray.jpg",
    isActive: true,
    sortOrder: 12,
  },
];

export async function getBuilderData(includeInactive = false): Promise<BuilderData> {
  const [basesRows, fillingsRows] = await Promise.all([
    includeInactive
      ? db
          .select()
          .from(builderBases)
          .orderBy(asc(builderBases.sortOrder), asc(builderBases.id))
      : db
          .select()
          .from(builderBases)
          .where(eq(builderBases.isActive, true))
          .orderBy(asc(builderBases.sortOrder), asc(builderBases.id)),
    includeInactive
      ? db
          .select()
          .from(builderFillings)
          .orderBy(asc(builderFillings.sortOrder), asc(builderFillings.id))
      : db
          .select()
          .from(builderFillings)
          .where(eq(builderFillings.isActive, true))
          .orderBy(asc(builderFillings.sortOrder), asc(builderFillings.id)),
  ]);

  return {
    bases: basesRows.map((b) => ({
      ...b,
      imageUrl: normalizeImageUrl(b.imageUrl),
    })),
    fillings: fillingsRows.map((f) => ({
      ...f,
      imageUrl: normalizeImageUrl(f.imageUrl),
    })),
  };
}

export function calculateBuilderQuote(
  data: BuilderData,
  input: BuilderSelectionInput
): BuilderQuote {
  const base = data.bases.find((b) => b.id === input.baseId && b.isActive);
  if (!base) {
    throw new Error("Выбранная основа копошилки недоступна");
  }

  const fillingMap = new Map(
    data.fillings.filter((f) => f.isActive).map((f) => [f.id, f])
  );

  const normalizedFillings: CustomBoxConfig["fillings"] = [];
  let totalFillingUnits = 0;
  let fillingsPrice = 0;
  let totalWeightGrams = 0;

  // Deduplicate IDs and sum quantities
  const merged = new Map<number, number>();
  for (const item of input.fillings) {
    const qty = Math.floor(Number(item.quantity) || 0);
    if (qty <= 0) continue;
    merged.set(item.id, (merged.get(item.id) ?? 0) + qty);
  }

  for (const [id, qty] of merged.entries()) {
    const filling = fillingMap.get(id);
    if (!filling) {
      throw new Error("Один из выбранных наполнителей больше недоступен");
    }
    if (qty > 4) {
      throw new Error(`Максимум 4 порции ингредиента «${filling.name}»`);
    }
    totalFillingUnits += qty;
    fillingsPrice += filling.price * qty;
    totalWeightGrams += filling.weightGrams * qty;
    normalizedFillings.push({
      id: filling.id,
      name: filling.name,
      category: filling.category,
      price: filling.price,
      weightGrams: filling.weightGrams,
      quantity: qty,
    });
  }

  if (totalFillingUnits < 1) {
    throw new Error("Добавьте хотя бы один наполнитель в копошилку");
  }

  if (totalFillingUnits > base.maxFillings) {
    throw new Error(
      `Для основы «${base.name}» доступно не более ${base.maxFillings} порций наполнения`
    );
  }

  const unitPrice = base.price + fillingsPrice;

  return {
    unitPrice,
    totalWeightGrams,
    totalFillingUnits,
    config: {
      baseId: base.id,
      baseName: base.name,
      basePrice: base.price,
      baseDimensions: base.dimensions,
      birdName: input.birdName?.trim().slice(0, 60) || undefined,
      note: input.note?.trim().slice(0, 240) || undefined,
      totalWeightGrams,
      fillings: normalizedFillings,
    },
  };
}
