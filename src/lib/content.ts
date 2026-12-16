/**
 * HANDOFF: редактируемый контент. DEFAULT_SITE_CONTENT — безопасный fallback,
 * строки site_content в БД перекрывают дефолты по key. Ключи используются
 * inline-редактором через data-edit-field / data-edit-media.
 */
import { db } from "@/db";
import { siteContent, type SiteContentEntry } from "@/db/schema";
import { asc } from "drizzle-orm";

export interface DefaultContentItem {
  key: string;
  value: string;
  label: string;
  group: string;
  fieldType: "text" | "textarea" | "image";
}

export const DEFAULT_SITE_CONTENT: DefaultContentItem[] = [
  // Главная — Hero
  {
    key: "hero_badge",
    value: "Крымская семейная мастерская",
    label: "Плашка над заголовком",
    group: "home",
    fieldType: "text",
  },
  {
    key: "hero_title",
    value: "Игрушки в которых живёт природа",
    label: "Главный заголовок",
    group: "home",
    fieldType: "text",
  },
  {
    key: "hero_subtitle",
    value:
      "Вручную создаём безопасные игрушки, присады из плодовых деревьев и ароматные копошилки с луговыми травами — чтобы каждый день вашей птицы был полон открытий.",
    label: "Подзаголовок на главной",
    group: "home",
    fieldType: "textarea",
  },
  {
    key: "hero_cta_primary",
    value: "Перейти в каталог",
    label: "Основная кнопка на главной",
    group: "home",
    fieldType: "text",
  },
  {
    key: "hero_cta_secondary",
    value: "Собрать копошилку",
    label: "Вторая кнопка на главной",
    group: "home",
    fieldType: "text",
  },
  {
    key: "hero_image",
    value: "/images/hero.jpg",
    label: "Фото главного экрана",
    group: "home",
    fieldType: "image",
  },

  // Статистика
  {
    key: "stat_1_value",
    value: "100%",
    label: "Показатель 1 — число",
    group: "home",
    fieldType: "text",
  },
  {
    key: "stat_1_label",
    value: "натуральное сырьё без клея и лака",
    label: "Показатель 1 — подпись",
    group: "home",
    fieldType: "text",
  },
  {
    key: "stat_2_value",
    value: "1 400+",
    label: "Показатель 2 — число",
    group: "home",
    fieldType: "text",
  },
  {
    key: "stat_2_label",
    value: "изделий собрано вручную",
    label: "Показатель 2 — подпись",
    group: "home",
    fieldType: "text",
  },
  {
    key: "stat_3_value",
    value: "28",
    label: "Показатель 3 — число",
    group: "home",
    fieldType: "text",
  },
  {
    key: "stat_3_label",
    value: "видов трав, коры и древесины",
    label: "Показатель 3 — подпись",
    group: "home",
    fieldType: "text",
  },
  {
    key: "stat_4_value",
    value: "4,9",
    label: "Показатель 4 — число",
    group: "home",
    fieldType: "text",
  },
  {
    key: "stat_4_label",
    value: "средняя оценка владельцев птиц",
    label: "Показатель 4 — подпись",
    group: "home",
    fieldType: "text",
  },

  // Блок мастерской на главной
  {
    key: "craft_title",
    value: "Каждая ветка проходит бережный отбор и сушку",
    label: "Заголовок блока о мастерской",
    group: "home",
    fieldType: "text",
  },
  {
    key: "craft_text",
    value:
      "Мы заготавливаем яблоню, грушу, берёзу, липу и иву вдали от дорог, тщательно моем, просушиваем и обрабатываем паром. В сборке используем только нержавеющую фурнитуру, некрашеный джут, сизаль и натуральную пробку.",
    label: "Текст блока о мастерской",
    group: "home",
    fieldType: "textarea",
  },
  {
    key: "craft_image",
    value: "/images/craft.jpg",
    label: "Фото мастерской",
    group: "home",
    fieldType: "image",
  },

  // Страница «О нас»
  {
    key: "about_hero_title",
    value: "Мастерская, рождённая из любви к пернатым",
    label: "Заголовок страницы «О нас»",
    group: "about",
    fieldType: "text",
  },
  {
    key: "about_hero_subtitle",
    value:
      "ЗооКрым — небольшая мастерская, где для домашних попугаев создают среду, близкую к естественной природе полуострова.",
    label: "Подзаголовок страницы «О нас»",
    group: "about",
    fieldType: "textarea",
  },
  {
    key: "about_story_title",
    value: "Как всё началось",
    label: "Заголовок раздела «История»",
    group: "about",
    fieldType: "text",
  },
  {
    key: "about_story_text",
    value:
      "Первые присады и погрызушки мы сделали для собственных корелл и пирруры, когда устали от пластика и ярко окрашенных деталей в зоомагазинах. Ветки из собственного сада, сушёная ромашка и шишки быстро стали любимым занятием птиц. Так домашнее хобби переросло в мастерскую ЗооКрым.",
    label: "Текст раздела «История»",
    group: "about",
    fieldType: "textarea",
  },
  {
    key: "about_materials_title",
    value: "Только проверенные природные материалы",
    label: "Заголовок раздела «Материалы»",
    group: "about",
    fieldType: "text",
  },
  {
    key: "about_materials_text",
    value:
      "Мы работаем исключительно с разрешёнными для попугаев породами: яблоней, грушей, берёзой, липой, ивой, рябиной и бальсой. Для копошилок собираем и бережно сушим календулу, ромашку, шиповник, лист малины, одуванчик и клевер. Никаких синтетических красителей, ароматизаторов, цинка или клея.",
    label: "Текст раздела «Материалы»",
    group: "about",
    fieldType: "textarea",
  },
  {
    key: "about_care_title",
    value: "Уход за натуральными изделиями",
    label: "Заголовок раздела «Уход»",
    group: "about",
    fieldType: "text",
  },
  {
    key: "about_care_text",
    value:
      "Деревянные присады достаточно протирать тёплой водой с мягкой щёткой и полностью просушивать вдали от батарей. Наполнение копошилки рекомендуется обновлять по мере того, как птица его перебирает и измельчает, а сам короб регулярно очищать сухой щёткой.",
    label: "Текст раздела «Уход»",
    group: "about",
    fieldType: "textarea",
  },

  // Контакты
  {
    key: "contact_phone",
    value: "+7 (978) 000-42-18",
    label: "Телефон",
    group: "contacts",
    fieldType: "text",
  },
  {
    key: "contact_email",
    value: "hello@zookrym.ru",
    label: "Электронная почта",
    group: "contacts",
    fieldType: "text",
  },
  {
    key: "contact_telegram",
    value: "@zookrym_craft",
    label: "Telegram",
    group: "contacts",
    fieldType: "text",
  },
  {
    key: "contact_city",
    value: "Республика Крым, г. Симферополь",
    label: "Город / регион",
    group: "contacts",
    fieldType: "text",
  },
  {
    key: "contact_hours",
    value: "Ежедневно с 10:00 до 19:00",
    label: "Часы работы мастерской",
    group: "contacts",
    fieldType: "text",
  },

  // Подвал
  {
    key: "footer_tagline",
    value:
      "Натуральные игрушки, присады и копошилки для попугаев ручной работы из Крыма.",
    label: "Описание в подвале",
    group: "footer",
    fieldType: "textarea",
  },
  {
    key: "footer_copyright",
    value: "© 2026 ЗооКрым. Мастерская натуральных изделий для птиц.",
    label: "Копирайт в подвале",
    group: "footer",
    fieldType: "text",
  },

  // Политика конфиденциальности
  {
    key: "privacy_title",
    value: "Политика обработки персональных данных",
    label: "Заголовок политики ПДн",
    group: "privacy",
    fieldType: "text",
  },
  {
    key: "privacy_body",
    value:
      "1. Общие положения\nНастоящая политика определяет порядок обработки и защиты персональных данных посетителей сайта мастерской «ЗооКрым».\n\n2. Какие данные мы собираем\nПри оформлении заявки на сайте пользователь добровольно указывает имя, номер телефона, а также по желанию адрес электронной почты, ник в Telegram и комментарий к заявке. При публикации отзыва указываются имя автора и кличка питомца (по желанию).\n\n3. Цели обработки\nПерсональные данные используются исключительно для связи с пользователем по оформленной заявке, уточнения состава изделий (в том числе индивидуальных копошилок) и публикации отзывов о товарах.\n\n4. Хранение и защита\nМы не передаём персональные данные третьим лицам, за исключением случаев, предусмотренных законодательством. Доступ к заявкам имеют только уполномоченные сотрудники мастерской.\n\n5. Права пользователя\nВы можете в любой момент запросить уточнение или удаление ваших контактных данных, написав нам по контактам, указанным на сайте.",
    label: "Текст политики ПДн",
    group: "privacy",
    fieldType: "textarea",
  },
];

export const CONTENT_GROUP_LABELS: Record<string, string> = {
  home: "Главная страница",
  about: "О мастерской",
  contacts: "Контакты",
  footer: "Подвал сайта",
  privacy: "Политика ПДн",
  general: "Прочее",
};

export function getDefaultContentMap(): Record<string, string> {
  const map: Record<string, string> = {};
  for (const item of DEFAULT_SITE_CONTENT) {
    map[item.key] = item.value;
  }
  return map;
}

export async function getSiteContentMap(): Promise<Record<string, string>> {
  const map = getDefaultContentMap();
  try {
    const rows = await db.select().from(siteContent);
    for (const row of rows) {
      map[row.key] = row.value;
    }
  } catch {
    // Fallback to defaults if DB isn't ready yet
  }
  return map;
}

export async function getAllSiteContentEntries(): Promise<SiteContentEntry[]> {
  const rows = await db
    .select()
    .from(siteContent)
    .orderBy(asc(siteContent.group), asc(siteContent.key));
  return rows;
}
