import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { desc, inArray } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { adminJson } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireAdmin(req, "orders.read");
  if ("error" in auth) return auth.error;

  const orderRows = await db
    .select()
    .from(orders)
    .orderBy(desc(orders.createdAt))
    .limit(200);

  const ids = orderRows.map((o) => o.id);
  const items =
    ids.length > 0
      ? await db.select().from(orderItems).where(inArray(orderItems.orderId, ids))
      : [];

  const itemsByOrder = new Map<number, typeof items>();
  for (const it of items) {
    const arr = itemsByOrder.get(it.orderId) ?? [];
    arr.push(it);
    itemsByOrder.set(it.orderId, arr);
  }

  return adminJson({
    orders: orderRows.map((o) => ({
      ...o,
      items: itemsByOrder.get(o.id) ?? [],
    })),
  });
}
