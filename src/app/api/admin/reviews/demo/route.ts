import { db } from "@/db";
import { reviews } from "@/db/schema";
import { eq } from "drizzle-orm";
import { recordAudit, requireAdmin } from "@/lib/auth";
import { adminJson } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function DELETE(req: Request) {
  const auth = await requireAdmin(req, "reviews.purge_demo");
  if ("error" in auth) return auth.error;

  const deleted = await db
    .delete(reviews)
    .where(eq(reviews.verified, true))
    .returning({ id: reviews.id });

  await recordAudit({
    actor: auth.user,
    action: "review.purge_demo",
    targetType: "review",
    details: `Удалено демо-отзывов: ${deleted.length}`,
  });

  return adminJson({ deletedCount: deleted.length });
}
