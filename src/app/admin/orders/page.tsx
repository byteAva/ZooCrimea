/**
 * HANDOFF: серверная часть доски заказов. Загружает заказы и позиции,
 * проверяет право orders.read и передаёт данные в компактный KanbanUI.
 * Вкладка «Заявки» намеренно убрана; доступ — через кнопку «Доска».
 */
import { redirect } from "next/navigation";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { desc, inArray } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { AdminShell } from "@/components/admin/admin-shell";
import { OrdersManager } from "@/components/admin/orders-manager";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  if (!hasPermission(user.role, "orders.read")) redirect("/admin/account");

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

  const map = new Map<number, typeof items>();
  for (const it of items) {
    const arr = map.get(it.orderId) ?? [];
    arr.push(it);
    map.set(it.orderId, arr);
  }

  const enriched = orderRows.map((o) => ({ ...o, items: map.get(o.id) ?? [] }));

  return (
    <AdminShell
      user={user}
      title="Заказы · доска"
      subtitle="Перетаскивайте карточки между этапами — статус сохраняется автоматически. Нажмите на карточку, чтобы увидеть состав и контакты."
    >
      <OrdersManager initialOrders={enriched} />
    </AdminShell>
  );
}
