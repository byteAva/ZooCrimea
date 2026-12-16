import { z } from "zod";
import { db } from "@/db";
import { products } from "@/db/schema";
import { and, eq, ne } from "drizzle-orm";
import { recordAudit, requireAdmin } from "@/lib/auth";
import { normalizeImageUrl, slugifyRu } from "@/lib/format";
import { adminJson } from "@/lib/security";

export const dynamic = "force-dynamic";

const updateSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  slug: z.string().trim().max(100).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  shortDescription: z.string().trim().max(400).optional(),
  description: z.string().trim().max(5000).optional(),
  price: z.coerce.number().int().min(1).max(1000000).optional(),
  oldPrice: z.union([z.coerce.number().int().min(0).max(1000000), z.null(), z.literal("")]).optional(),
  stock: z.coerce.number().int().min(0).max(100000).optional(),
  birdSizes: z.array(z.enum(["small", "medium", "large"])).optional(),
  materials: z.array(z.string().trim().min(1).max(60)).optional(),
  features: z.array(z.string().trim().min(1).max(200)).optional(),
  dimensions: z.string().trim().max(120).optional(),
  weightGrams: z.coerce.number().int().min(0).max(100000).optional(),
  careInstructions: z.string().trim().max(2000).optional(),
  images: z.array(z.string().trim().min(1).max(500)).optional(),
  badge: z.string().trim().max(40).nullable().optional(),
  isVisible: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(req, "products.write");
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const numId = Number.parseInt(id, 10);
  if (!Number.isFinite(numId) || numId <= 0) {
    return adminJson({ error: "Некорректный ID" }, 400);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return adminJson({ error: "Некорректный JSON" }, 400);
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return adminJson(
      { error: parsed.error.issues[0]?.message || "Ошибка валидации" },
      400
    );
  }

  const d = parsed.data;
  const patch: Partial<typeof products.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (d.name !== undefined) patch.name = d.name;
  if (d.slug !== undefined && d.slug.trim()) {
    const clean = slugifyRu(d.slug);
    if (clean) {
      const conflict = await db
        .select({ id: products.id })
        .from(products)
        .where(and(eq(products.slug, clean), ne(products.id, numId)))
        .limit(1);
      if (conflict[0]) {
        return adminJson({ error: "Такой адрес (slug) уже занят" }, 409);
      }
      patch.slug = clean;
    }
  }
  if (d.categoryId !== undefined) patch.categoryId = d.categoryId;
  if (d.shortDescription !== undefined) patch.shortDescription = d.shortDescription;
  if (d.description !== undefined) patch.description = d.description;
  if (d.price !== undefined) patch.price = d.price;
  if (d.oldPrice !== undefined) {
    patch.oldPrice =
      typeof d.oldPrice === "number" && d.oldPrice > 0 ? d.oldPrice : null;
  }
  if (d.stock !== undefined) patch.stock = d.stock;
  if (d.birdSizes !== undefined) patch.birdSizes = d.birdSizes;
  if (d.materials !== undefined) patch.materials = d.materials;
  if (d.features !== undefined) patch.features = d.features;
  if (d.dimensions !== undefined) patch.dimensions = d.dimensions;
  if (d.weightGrams !== undefined) patch.weightGrams = d.weightGrams;
  if (d.careInstructions !== undefined) patch.careInstructions = d.careInstructions;
  if (d.images !== undefined) {
    patch.images =
      d.images.length > 0
        ? d.images.map((u) => normalizeImageUrl(u))
        : ["/images/foraging-box.jpg"];
  }
  if (d.badge !== undefined) patch.badge = d.badge?.trim() || null;
  if (d.isVisible !== undefined) patch.isVisible = d.isVisible;
  if (d.isFeatured !== undefined) patch.isFeatured = d.isFeatured;

  const [updated] = await db
    .update(products)
    .set(patch)
    .where(eq(products.id, numId))
    .returning();

  if (!updated) {
    return adminJson({ error: "Товар не найден" }, 404);
  }

  await recordAudit({
    actor: auth.user,
    action: "product.update",
    targetType: "product",
    targetId: updated.id,
    details: updated.name,
  });

  return adminJson({ product: updated });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(req, "products.write");
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const numId = Number.parseInt(id, 10);
  if (!Number.isFinite(numId) || numId <= 0) {
    return adminJson({ error: "Некорректный ID" }, 400);
  }

  const [deleted] = await db
    .delete(products)
    .where(eq(products.id, numId))
    .returning({ id: products.id, name: products.name });

  if (!deleted) {
    return adminJson({ error: "Товар не найден" }, 404);
  }

  await recordAudit({
    actor: auth.user,
    action: "product.delete",
    targetType: "product",
    targetId: deleted.id,
    details: deleted.name,
  });

  return adminJson({ ok: true });
}
