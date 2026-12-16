import { z } from "zod";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { eq } from "drizzle-orm";
import { recordAudit, requireAdmin } from "@/lib/auth";
import { getCatalogProducts, getCategories } from "@/lib/catalog";
import { normalizeImageUrl, slugifyRu } from "@/lib/format";
import { adminJson } from "@/lib/security";

export const dynamic = "force-dynamic";

const productInputSchema = z.object({
  name: z.string().trim().min(2, "Укажите название").max(160),
  slug: z.string().trim().max(100).optional().or(z.literal("")),
  categoryId: z.coerce.number().int().positive("Выберите категорию"),
  shortDescription: z.string().trim().max(400).default(""),
  description: z.string().trim().max(5000).default(""),
  price: z.coerce.number().int().min(1, "Цена должна быть больше 0").max(1000000),
  oldPrice: z.union([z.coerce.number().int().min(0).max(1000000), z.null(), z.literal("")]).optional(),
  stock: z.coerce.number().int().min(0).max(100000).default(0),
  birdSizes: z.array(z.enum(["small", "medium", "large"])).default(["medium"]),
  materials: z.array(z.string().trim().min(1).max(60)).default([]),
  features: z.array(z.string().trim().min(1).max(200)).default([]),
  dimensions: z.string().trim().max(120).default(""),
  weightGrams: z.coerce.number().int().min(0).max(100000).default(0),
  careInstructions: z.string().trim().max(2000).default(""),
  images: z.array(z.string().trim().min(1).max(500)).default(["/images/foraging-box.jpg"]),
  badge: z.string().trim().max(40).nullable().optional(),
  isVisible: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});

export async function GET(req: Request) {
  const auth = await requireAdmin(req, "products.read");
  if ("error" in auth) return auth.error;

  const [items, cats] = await Promise.all([
    getCatalogProducts({ includeHidden: true, sort: "newest" }),
    getCategories(),
  ]);

  return adminJson({ products: items, categories: cats });
}

export async function POST(req: Request) {
  const auth = await requireAdmin(req, "products.write");
  if ("error" in auth) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return adminJson({ error: "Некорректный JSON" }, 400);
  }

  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) {
    return adminJson(
      { error: parsed.error.issues[0]?.message || "Ошибка валидации" },
      400
    );
  }

  const d = parsed.data;

  // Verify category exists
  const cat = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.id, d.categoryId))
    .limit(1);
  if (!cat[0]) {
    return adminJson({ error: "Категория не найдена" }, 400);
  }

  let slug = (d.slug ? slugifyRu(d.slug) : slugifyRu(d.name)) || `tovar-${Date.now()}`;
  const existing = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.slug, slug))
    .limit(1);
  if (existing[0]) {
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  }

  const oldPriceVal =
    typeof d.oldPrice === "number" && d.oldPrice > 0 ? d.oldPrice : null;
  const images =
    d.images.length > 0
      ? d.images.map((u) => normalizeImageUrl(u))
      : ["/images/foraging-box.jpg"];

  const [created] = await db
    .insert(products)
    .values({
      name: d.name,
      slug,
      categoryId: d.categoryId,
      shortDescription: d.shortDescription,
      description: d.description,
      price: d.price,
      oldPrice: oldPriceVal,
      stock: d.stock,
      birdSizes: d.birdSizes,
      materials: d.materials,
      features: d.features,
      dimensions: d.dimensions,
      weightGrams: d.weightGrams,
      careInstructions: d.careInstructions,
      images,
      badge: d.badge?.trim() || null,
      isVisible: d.isVisible,
      isFeatured: d.isFeatured,
    })
    .returning();

  await recordAudit({
    actor: auth.user,
    action: "product.create",
    targetType: "product",
    targetId: created.id,
    details: created.name,
  });

  return adminJson({ product: created }, 201);
}
