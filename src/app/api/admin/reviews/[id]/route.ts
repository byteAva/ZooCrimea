import { z } from "zod";
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { eq } from "drizzle-orm";
import { recordAudit, requireAdmin } from "@/lib/auth";
import { adminJson } from "@/lib/security";

export const dynamic = "force-dynamic";

const schema = z.object({
  isHidden: z.boolean(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(req, "reviews.moderate");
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

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return adminJson({ error: "Укажите isHidden" }, 400);
  }

  const [updated] = await db
    .update(reviews)
    .set({ isHidden: parsed.data.isHidden })
    .where(eq(reviews.id, numId))
    .returning();

  if (!updated) {
    return adminJson({ error: "Отзыв не найден" }, 404);
  }

  await recordAudit({
    actor: auth.user,
    action: parsed.data.isHidden ? "review.hide" : "review.restore",
    targetType: "review",
    targetId: updated.id,
    details: `${updated.authorName} (★${updated.rating})`,
  });

  return adminJson({ review: updated });
}
