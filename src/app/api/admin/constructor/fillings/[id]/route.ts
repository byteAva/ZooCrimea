import { z } from "zod";
import { db } from "@/db";
import { builderFillings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { recordAudit, requireAdmin } from "@/lib/auth";
import { normalizeImageUrl } from "@/lib/format";
import { adminJson } from "@/lib/security";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  name: z.string().trim().min(2).max(140).optional(),
  category: z.enum(["herbs", "wood", "cones", "treats", "texture"]).optional(),
  description: z.string().trim().max(500).optional(),
  price: z.coerce.number().int().min(1).max(100000).optional(),
  weightGrams: z.coerce.number().int().min(1).max(5000).optional(),
  imageUrl: z.string().trim().max(500).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(req, "constructor.write");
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

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return adminJson({ error: "Ошибка валидации" }, 400);
  }

  const d = parsed.data;
  const patch: Partial<typeof builderFillings.$inferInsert> = {};
  if (d.name !== undefined) patch.name = d.name;
  if (d.category !== undefined) patch.category = d.category;
  if (d.description !== undefined) patch.description = d.description;
  if (d.price !== undefined) patch.price = d.price;
  if (d.weightGrams !== undefined) patch.weightGrams = d.weightGrams;
  if (d.imageUrl !== undefined) patch.imageUrl = normalizeImageUrl(d.imageUrl);
  if (d.isActive !== undefined) patch.isActive = d.isActive;
  if (d.sortOrder !== undefined) patch.sortOrder = d.sortOrder;

  const [updated] = await db
    .update(builderFillings)
    .set(patch)
    .where(eq(builderFillings.id, numId))
    .returning();

  if (!updated) return adminJson({ error: "Наполнитель не найден" }, 404);

  await recordAudit({
    actor: auth.user,
    action: "builder_filling.update",
    targetType: "builder_filling",
    targetId: updated.id,
    details: updated.name,
  });

  return adminJson({ filling: updated });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(req, "constructor.write");
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const numId = Number.parseInt(id, 10);
  if (!Number.isFinite(numId) || numId <= 0) {
    return adminJson({ error: "Некорректный ID" }, 400);
  }

  const [deleted] = await db
    .delete(builderFillings)
    .where(eq(builderFillings.id, numId))
    .returning({ id: builderFillings.id, name: builderFillings.name });

  if (!deleted) return adminJson({ error: "Наполнитель не найден" }, 404);

  await recordAudit({
    actor: auth.user,
    action: "builder_filling.delete",
    targetType: "builder_filling",
    targetId: deleted.id,
    details: deleted.name,
  });

  return adminJson({ ok: true });
}
