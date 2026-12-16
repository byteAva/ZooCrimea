import path from "node:path";
import { access, stat } from "node:fs/promises";
import { constants } from "node:fs";
import { config } from "dotenv";
import { inArray, sql } from "drizzle-orm";
import { products, categories, siteContent, productImages, builderBases, builderFillings } from "../src/db/schema";
import { DEFAULT_IMAGE_URL, GALLERY_PRESET_IMAGES, LEGACY_IMAGE_PATHS, extractImageUrl, normalizeImageUrl } from "../src/lib/format";

const root = process.cwd();
const publicDir = path.resolve(root, "public");
config({ path: path.join(root, ".env.local"), quiet: true });
config({ path: path.join(root, ".env"), quiet: true });

type Reference = { source: unknown; description: string };

async function localFileExists(url: string): Promise<boolean> {
  try {
    const pathname = decodeURIComponent(new URL(url, "http://local.invalid").pathname);
    if (!pathname.startsWith("/images/")) return false;
    const resolved = path.resolve(publicDir, `.${pathname}`);
    if (!resolved.startsWith(`${publicDir}${path.sep}`)) return false;
    await access(resolved, constants.R_OK);
    const file = await stat(resolved);
    return file.isFile() && file.size > 0;
  } catch {
    return false;
  }
}

async function main() {
  console.log("=== Проверка изображений ЗооКрым ===");
  const expected = [...GALLERY_PRESET_IMAGES.map((item) => item.url), ...LEGACY_IMAGE_PATHS, "/images/zookrym-logo.svg"];
  const missingFiles: string[] = [];
  for (const url of expected) if (!(await localFileExists(url))) missingFiles.push(url);
  console.log(`Файлы проекта: ${expected.length - missingFiles.length} из ${expected.length}`);
  if (missingFiles.length) {
    console.log("Не найдены файлы:");
    for (const url of missingFiles) console.log(`  ${url}`);
    console.log("Скопируйте папку public/images из обновлённого архива проекта.");
    process.exitCode = 1;
  }

  if (!process.env.DATABASE_URL) {
    console.log("Проверка базы пропущена: DATABASE_URL не задан.");
    process.exitCode = 1;
    return;
  }

  const { db, pool } = await import("../src/db");
  try {
    await db.execute(sql`select 1`);
    const references: Reference[] = [];
    const productRows = await db.select({ name: products.name, images: products.images }).from(products);
    for (const product of productRows) {
      if (Array.isArray(product.images)) {
        for (const image of product.images as unknown[]) references.push({ source: image, description: `Товар «${product.name}»` });
      }
    }

    const contentRows = await db.select({ key: siteContent.key, value: siteContent.value }).from(siteContent)
      .where(inArray(siteContent.key, ["hero_image", "craft_image"]));
    for (const item of contentRows) references.push({ source: item.value, description: `Контент ${item.key}` });

    try {
      const categoryRows = await db.select({ name: categories.name, image: categories.imageUrl }).from(categories);
      for (const item of categoryRows) references.push({ source: item.image, description: `Категория «${item.name}»` });
    } catch {
      // The earlier project used categories.image instead of categories.image_url.
      try {
        const result = await db.execute<{ name: string; image: string }>(sql`SELECT name, image FROM categories`);
        for (const item of result.rows) references.push({ source: item.image, description: `Категория «${item.name}»` });
      } catch {
        console.log("Категории не удалось проверить; остальные ссылки будут проверены.");
      }
    }

    try {
      const bases = await db.select({ name: builderBases.name, image: builderBases.imageUrl }).from(builderBases);
      const fillings = await db.select({ name: builderFillings.name, image: builderFillings.imageUrl }).from(builderFillings);
      for (const item of [...bases, ...fillings]) references.push({ source: item.image, description: `Конструктор «${item.name}»` });
    } catch {
      // The original project did not have builder tables.
    }

    let uploadedRows: Array<{ id: number; hasData: boolean }>;
    try {
      uploadedRows = await db.select({
        id: productImages.id,
        hasData: sql<boolean>`coalesce(length(${productImages.dataBase64}) > 0, false)`,
      }).from(productImages);
    } catch {
      const result = await db.execute<{ id: number; has_data: boolean }>(sql`
        SELECT id, coalesce(length(data) > 0, false) AS has_data FROM product_images
      `);
      uploadedRows = result.rows.map((row) => ({ id: row.id, hasData: row.has_data }));
    }
    const uploadedIds = new Set(uploadedRows.filter((row) => row.hasData).map((row) => row.id));
    const problems: string[] = [];
    let externalCount = 0;

    for (const reference of references) {
      const original = extractImageUrl(reference.source);
      if (!original) continue;
      const normalized = normalizeImageUrl(original);
      if (/^https?:\/\//i.test(normalized)) {
        externalCount++;
      } else if (normalized.startsWith("/images/")) {
        const cleanOriginal = original.replace(/\\/g, "/");
        const recognizablePath = /^\/?(?:public\/)?images\//i.test(cleanOriginal) || /^\/?api\/product-images\//i.test(cleanOriginal) || /^https?:\/\//i.test(cleanOriginal);
        if (normalized === DEFAULT_IMAGE_URL && !recognizablePath) {
          problems.push(`${reference.description}: неподдерживаемый путь к изображению`);
        } else if (!(await localFileExists(normalized))) {
          problems.push(`${reference.description}: отсутствует ${new URL(normalized, "http://local.invalid").pathname}`);
        }
      } else {
        const match = /^\/api\/product-images\/([1-9]\d*)(?:[?#]|$)/.exec(normalized);
        if (!match || !uploadedIds.has(Number(match[1]))) {
          problems.push(`${reference.description}: фото из базы не найдено или не содержит данных`);
        }
      }
    }

    console.log(`Ссылок в базе проверено: ${references.length}`);
    if (externalCount) console.log(`Внешних ссылок: ${externalCount} (их доступность зависит от сети и отдельно не проверялась).`);
    if (problems.length) {
      console.log("Проблемы со ссылками:");
      for (const problem of problems) console.log(`  ${problem}`);
      console.log("Для фото из базы восстановите резервную копию PostgreSQL либо загрузите изображения заново через админ-панель.");
      process.exitCode = 1;
    } else {
      console.log("Локальные ссылки и записи загруженных фотографий найдены.");
    }
  } catch {
    console.log("Не удалось проверить базу: убедитесь, что PostgreSQL запущен, а DATABASE_URL указывает на нужную базу.");
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main().catch(() => {
  console.error("Не удалось завершить проверку изображений.");
  process.exitCode = 1;
});
