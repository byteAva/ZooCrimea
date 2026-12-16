export function formatPrice(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toLocaleString("ru-RU").replace(/\u00a0/g, " ")} ₽`;
}

export function formatWeight(grams: number): string {
  if (!Number.isFinite(grams) || grams <= 0) return "";
  if (grams >= 1000) {
    const kg = grams / 1000;
    return `${kg.toFixed(kg % 1 === 0 ? 0 : 1).replace(".", ",")} кг`;
  }
  return `${Math.round(grams)} г`;
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function pluralizeRu(
  count: number,
  one: string,
  few: string,
  many: string
): string {
  const mod10 = Math.abs(count) % 10;
  const mod100 = Math.abs(count) % 100;
  if (mod100 >= 11 && mod100 <= 14) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

export const BIRD_SIZE_LABELS: Record<string, string> = {
  small: "Мелкие",
  medium: "Средние",
  large: "Крупные",
  all: "Все размеры",
};

export const BIRD_SIZE_EXAMPLES: Record<string, string> = {
  small: "волнистые, неразлучники, воробьиные",
  medium: "кореллы, пирруры, каики, ожереловые",
  large: "жако, амазоны, какаду, ара",
  all: "подходит большинству видов",
};

export const FILLING_CATEGORY_LABELS: Record<string, string> = {
  herbs: "Крымские травы и цветы",
  wood: "Древесина и кора",
  cones: "Шишки и природные формы",
  treats: "Ягоды и сушёные фрукты",
  texture: "Текстуры для поиска",
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  new: "На уточнении",
  processing: "В производстве",
  agreement: "Согласование",
  assembly: "Собираем",
  payment: "Оплата",
  shipped: "Отправлено",
  delivered: "Доставлено",
  done: "Готово",
  cancelled: "Отменён",
};

export const ORDER_BOARD_COLUMNS = [
  "new",
  "processing",
  "agreement",
  "assembly",
  "payment",
  "shipped",
  "delivered",
] as const;

export const ORDER_STATUS_STYLES: Record<string, string> = {
  new: "bg-[#fef3c7] text-[#854d0e] border-[#fcd34d]",
  processing: "bg-[#dbeafe] text-[#1e40af] border-[#93c5fd]",
  agreement: "bg-[#ede9fe] text-[#5b21b6] border-[#c4b5fd]",
  assembly: "bg-[#dcfce7] text-[#166534] border-[#86efac]",
  payment: "bg-[#fae8ff] text-[#86198f] border-[#f0abfc]",
  shipped: "bg-[#cffafe] text-[#155e75] border-[#67e8f9]",
  delivered: "bg-[#f1f5f9] text-[#334155] border-[#cbd5e1]",
  done: "bg-[#dcfce7] text-[#166534] border-[#86efac]",
  cancelled: "bg-[#fee2e2] text-[#991b1b] border-[#fca5a5]",
};

export const GALLERY_PRESET_IMAGES = [
  { url: "/images/hero.jpg", label: "Главный баннер (попугай на присаде)" },
  { url: "/images/craft.jpg", label: "Мастерская (ручная обработка)" },
  { url: "/images/foraging-box.jpg", label: "Копошилка (деревянный короб)" },
  { url: "/images/foraging-tray.jpg", label: "Плетёный поднос-копошилка" },
  { url: "/images/herbs-mix.jpg", label: "Набор трав и наполнителей" },
  { url: "/images/toy-ladder.jpg", label: "Лесенка и качели из берёзы" },
  { url: "/images/toy-cones.jpg", label: "Игрушка из шишек и яблони" },
  { url: "/images/toy-shredder.jpg", label: "Игрушка-погрызушка (люфа/бальса)" },
  { url: "/images/perch-branch.jpg", label: "Присада-ветка с креплением" },
  { url: "/images/perch-stand.jpg", label: "Настольный игровой стенд" },
];

export function slugifyRu(input: string): string {
  const map: Record<string, string> = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "zh",
    з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o",
    п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts",
    ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
  };
  return input
    .toLowerCase()
    .trim()
    .split("")
    .map((ch) => (ch in map ? map[ch] : ch))
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export const DEFAULT_IMAGE_URL = "/images/foraging-box.jpg";

// Filenames used by the earlier storefront. The project ships illustrative
// replacements at these paths; a real image at the same path always takes priority.
export const LEGACY_IMAGE_PATHS = [
  "/images/product-forage-box.jpg",
  "/images/product-perch-branch.jpg",
  "/images/product-perch-ladder.jpg",
  "/images/product-pinecone.jpg",
  "/images/product-playground.jpg",
  "/images/product-rattan-ball.jpg",
  "/images/product-rope-swing.jpg",
  "/images/product-wood-blocks.jpg",
] as const;

export function extractImageUrl(value: unknown): string | null {
  if (typeof value === "string") return value.trim() || null;
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const entry = value as Record<string, unknown>;
    for (const key of ["url", "src", "path"]) {
      if (typeof entry[key] === "string" && entry[key].trim()) {
        return entry[key].trim();
      }
    }
  }
  return null;
}

export function normalizeImageUrl(value: unknown): string {
  const original = extractImageUrl(value);
  if (!original) return DEFAULT_IMAGE_URL;

  let url = original.replace(/\\/g, "/");
  if (/^\/?public\/images\//i.test(url)) url = url.replace(/^\/?public\//i, "/");
  if (/^images\//i.test(url)) url = `/${url}`;
  if (/^api\/product-images\//i.test(url)) url = `/${url}`;

  if (url.startsWith("/images/") || url.startsWith("/api/product-images/")) {
    return url;
  }

  if (/^https?:\/\//i.test(url)) {
    try {
      const parsed = new URL(url);
      const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname.toLowerCase());
      if (loopback && (parsed.pathname.startsWith("/images/") || parsed.pathname.startsWith("/api/product-images/"))) {
        return `${parsed.pathname}${parsed.search}`;
      }
      return url;
    } catch {
      return DEFAULT_IMAGE_URL;
    }
  }
  return DEFAULT_IMAGE_URL;
}
