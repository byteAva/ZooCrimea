import { z } from "zod";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { eq } from "drizzle-orm";
import { recordAudit, requireAdmin } from "@/lib/auth";
import { adminJson } from "@/lib/security";

export const dynamic = "force-dynamic";

const schema = z.object({
  status: z.enum([
    "new",
    "processing",
    "agreement",
    "assembly",
    "payment",
    "shipped",
    "delivered",
    "done",
    "cancelled",
  ]),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(req, "orders.write");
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
    return adminJson({ error: "Некорректный статус" }, 400);
  }

  const [updated] = await db
    .update(orders)
    .set({ status: parsed.data.status })
    .where(eq(orders.id, numId))
    .returning();

  if (!updated) return adminJson({ error: "Заказ не найден" }, 404);

  await recordAudit({
    actor: auth.user,
    action: "order.status",
    targetType: "order",
    targetId: updated.orderNumber,
    details: `Статус: ${updated.status}`,
  });

  return adminJson({ order: updated });
}
