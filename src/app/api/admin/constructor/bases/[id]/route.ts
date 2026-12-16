import { z } from "zod";
import { db } from "@/db";
import { builderBases } from "@/db/schema";
import { eq } from "drizzle-orm";
import { recordAudit, requireAdmin } from "@/lib/auth";
import { normalizeImageUrl } from "@/lib/format";
import { adminJson } from "@/lib/security";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).optional(),
  birdSize: z.enum(["small", "medium", "large", "all"]).optional(),
  dimensions: z.string().trim().max(80).optional(),
  price: z.coerce.number().int().min(1).max(100000).optional(),
  maxFillings: z.coerce.number().int().min(1).max(20).optional(),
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
  const patch: Partial<typeof builderBases.$inferInsert> = {};
  if (d.name !== undefined) patch.name = d.name;
  if (d.description !== undefined) patch.description = d.description;
  if (d.birdSize !== undefined) patch.birdSize = d.birdSize;
  if (d.dimensions !== undefined) patch.dimensions = d.dimensions;
  if (d.price !== undefined) patch.price = d.price;
  if (d.maxFillings !== undefined) patch.maxFillings = d.maxFillings;
  if (d.imageUrl !== undefined) patch.imageUrl = normalizeImageUrl(d.imageUrl);
  if (d.isActive !== undefined) patch.isActive = d.isActive;
  if (d.sortOrder !== undefined) patch.sortOrder = d.sortOrder;

  const [updated] = await db
    .update(builderBases)
    .set(patch)
    .where(eq(builderBases.id, numId))
    .returning();

  if (!updated) return adminJson({ error: "Основа не найдена" }, 404);

  await recordAudit({
    actor: auth.user,
    action: "builder_base.update",
    targetType: "builder_base",
    targetId: updated.id,
    details: updated.name,
  });

  return adminJson({ base: updated });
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
    .delete(builderBases)
    .where(eq(builderBases.id, numId))
    .returning({ id: builderBases.id, name: builderBases.name });

  if (!deleted) return adminJson({ error: "Основа не найдена" }, 404);

  await recordAudit({
    actor: auth.user,
    action: "builder_base.delete",
    targetType: "builder_base",
    targetId: deleted.id,
    details: deleted.name,
  });

  return adminJson({ ok: true });
}
