/**
 * HANDOFF: слой каталога. Добавляет к товарам категорию, рейтинг и нормализованные
 * изображения; поддерживает старые форматы ссылок на фото. Фильтры применяются
 * в памяти после выборки — при росте каталога перенести их в SQL.
 */
import { db } from "@/db";
import {
  categories,
  products,
  reviews,
  type Category,
  type Product,
  type Review,
} from "@/db/schema";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { ensureSeeded } from "@/db/seed";
import { extractImageUrl, normalizeImageUrl } from "./format";

export interface ProductWithMeta extends Product {
  categoryName: string;
  categorySlug: string;
  avgRating: number;
  reviewCount: number;
}

export interface CatalogFilters {
  category?: string;
  birdSize?: string;
  material?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  search?: string;
  sort?: "featured" | "price_asc" | "price_desc" | "rating" | "newest";
  includeHidden?: boolean;
}

function normalizeProductImages(images: unknown): string[] {
  if (!Array.isArray(images)) return ["/images/foraging-box.jpg"];
  const cleaned = images
    .map((item) => extractImageUrl(item))
    .filter((item): item is string => Boolean(item))
    .map((item) => normalizeImageUrl(item));
  return cleaned.length > 0 ? cleaned : ["/images/foraging-box.jpg"];
}

export async function getCategories(): Promise<
  Array<Category & { productCount: number }>
> {
  await ensureSeeded();
  const [cats, counts] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.id)),
    db
      .select({
        categoryId: products.categoryId,
        cnt: sql<number>`count(*)::int`,
      })
      .from(products)
      .where(eq(products.isVisible, true))
      .groupBy(products.categoryId),
  ]);

  const countMap = new Map(counts.map((c) => [c.categoryId, c.cnt]));
  return cats.map((c) => ({
    ...c,
    imageUrl: normalizeImageUrl(c.imageUrl),
    productCount: countMap.get(c.id) ?? 0,
  }));
}

async function getRatingMap(): Promise<
  Map<number, { avg: number; count: number }>
> {
  const rows = await db
    .select({
      productId: reviews.productId,
      avg: sql<number>`coalesce(round(avg(${reviews.rating})::numeric, 1), 0)::float`,
      cnt: sql<number>`count(*)::int`,
    })
    .from(reviews)
    .where(eq(reviews.isHidden, false))
    .groupBy(reviews.productId);

  return new Map(rows.map((r) => [r.productId, { avg: r.avg, count: r.cnt }]));
}

export async function getCatalogProducts(
  filters: CatalogFilters = {}
): Promise<ProductWithMeta[]> {
  await ensureSeeded();

  const [prodRows, catRows, ratingMap] = await Promise.all([
    filters.includeHidden
      ? db.select().from(products)
      : db.select().from(products).where(eq(products.isVisible, true)),
    db.select().from(categories),
    getRatingMap(),
  ]);

  const catMap = new Map(catRows.map((c) => [c.id, c]));

  let list: ProductWithMeta[] = prodRows.map((p) => {
    const cat = catMap.get(p.categoryId);
    const rating = ratingMap.get(p.id) ?? { avg: 0, count: 0 };
    return {
      ...p,
      images: normalizeProductImages(p.images),
      birdSizes: Array.isArray(p.birdSizes) ? p.birdSizes : [],
      materials: Array.isArray(p.materials) ? p.materials : [],
      features: Array.isArray(p.features) ? p.features : [],
      categoryName: cat?.name ?? "Каталог",
      categorySlug: cat?.slug ?? "",
      avgRating: rating.avg,
      reviewCount: rating.count,
    };
  });

  if (filters.category) {
    list = list.filter((p) => p.categorySlug === filters.category);
  }
  if (filters.birdSize) {
    list = list.filter((p) => p.birdSizes.includes(filters.birdSize!));
  }
  if (filters.material) {
    const needle = filters.material.toLowerCase();
    list = list.filter((p) =>
      p.materials.some((m) => m.toLowerCase() === needle)
    );
  }
  if (typeof filters.minPrice === "number" && Number.isFinite(filters.minPrice)) {
    list = list.filter((p) => p.price >= filters.minPrice!);
  }
  if (typeof filters.maxPrice === "number" && Number.isFinite(filters.maxPrice)) {
    list = list.filter((p) => p.price <= filters.maxPrice!);
  }
  if (filters.inStock) {
    list = list.filter((p) => p.stock > 0);
  }
  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.materials.some((m) => m.toLowerCase().includes(q)) ||
        p.categoryName.toLowerCase().includes(q)
    );
  }

  switch (filters.sort) {
    case "price_asc":
      list.sort((a, b) => a.price - b.price);
      break;
    case "price_desc":
      list.sort((a, b) => b.price - a.price);
      break;
    case "rating":
      list.sort((a, b) => b.avgRating - a.avgRating || b.reviewCount - a.reviewCount);
      break;
    case "newest":
      list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      break;
    case "featured":
    default:
      list.sort(
        (a, b) =>
          Number(b.isFeatured) - Number(a.isFeatured) ||
          Number(b.stock > 0) - Number(a.stock > 0) ||
          b.avgRating - a.avgRating ||
          a.id - b.id
      );
      break;
  }

  return list;
}

export async function getProductBySlug(
  slug: string,
  includeHidden = false
): Promise<{
  product: ProductWithMeta;
  reviews: Review[];
  related: ProductWithMeta[];
} | null> {
  await ensureSeeded();

  const whereClause = includeHidden
    ? eq(products.slug, slug)
    : and(eq(products.slug, slug), eq(products.isVisible, true));

  const rows = await db.select().from(products).where(whereClause).limit(1);
  const prod = rows[0];
  if (!prod) return null;

  const [catRows, prodReviews, allProducts] = await Promise.all([
    db.select().from(categories).where(eq(categories.id, prod.categoryId)).limit(1),
    db
      .select()
      .from(reviews)
      .where(and(eq(reviews.productId, prod.id), eq(reviews.isHidden, false)))
      .orderBy(desc(reviews.createdAt)),
    getCatalogProducts({ sort: "featured" }),
  ]);

  const cat = catRows[0];
  const avgRating =
    prodReviews.length > 0
      ? Math.round(
          (prodReviews.reduce((acc, r) => acc + r.rating, 0) / prodReviews.length) *
            10
        ) / 10
      : 0;

  const product: ProductWithMeta = {
    ...prod,
    images: normalizeProductImages(prod.images),
    birdSizes: Array.isArray(prod.birdSizes) ? prod.birdSizes : [],
    materials: Array.isArray(prod.materials) ? prod.materials : [],
    features: Array.isArray(prod.features) ? prod.features : [],
    categoryName: cat?.name ?? "Каталог",
    categorySlug: cat?.slug ?? "",
    avgRating,
    reviewCount: prodReviews.length,
  };

  const related = allProducts
    .filter((p) => p.id !== prod.id)
    .sort((a, b) => {
      const aSame = a.categoryId === prod.categoryId ? 1 : 0;
      const bSame = b.categoryId === prod.categoryId ? 1 : 0;
      return bSame - aSame;
    })
    .slice(0, 4);

  return { product, reviews: prodReviews, related };
}

export async function getFeaturedReviews(limit = 6) {
  await ensureSeeded();
  const rows = await db
    .select({
      id: reviews.id,
      authorName: reviews.authorName,
      birdName: reviews.birdName,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      productName: products.name,
      productSlug: products.slug,
    })
    .from(reviews)
    .innerJoin(products, eq(reviews.productId, products.id))
    .where(and(eq(reviews.isHidden, false), eq(products.isVisible, true)))
    .orderBy(desc(reviews.rating), desc(reviews.createdAt))
    .limit(limit);
  return rows;
}

export async function getAllMaterials(): Promise<string[]> {
  await ensureSeeded();
  const rows = await db
    .select({ materials: products.materials })
    .from(products)
    .where(eq(products.isVisible, true));
  const set = new Set<string>();
  for (const row of rows) {
    if (Array.isArray(row.materials)) {
      for (const m of row.materials) {
        if (typeof m === "string" && m.trim()) set.add(m.trim());
      }
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, "ru"));
}
