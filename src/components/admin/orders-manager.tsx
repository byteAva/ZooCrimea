"use client";

/**
 * HANDOFF: компактный Kanban заказов. Перетаскивание карточки вызывает
 * PATCH /api/admin/orders/[id]; список статусов и подписи — в lib/format.ts.
 * Колонки сделаны узкими специально, чтобы 7 столбцов влезали в ряд.
 */
import { useMemo, useState } from "react";
import {
  CreditCard,
  GripVertical,
  Mail,
  MessageSquareText,
  PackageCheck,
  Phone,
  Search,
  Send,
  Sparkles,
  Truck,
  ClipboardList,
  CircleCheck,
  X,
} from "lucide-react";
import type { Order, OrderItem } from "@/db/schema";
import {
  formatDateTime,
  formatPrice,
  ORDER_BOARD_COLUMNS,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
} from "@/lib/format";

type OrderWithItems = Order & { items: OrderItem[] };

const COLUMN_ICONS: Record<string, typeof ClipboardList> = {
  new: ClipboardList,
  processing: PackageCheck,
  agreement: MessageSquareText,
  assembly: Sparkles,
  payment: CreditCard,
  shipped: Truck,
  delivered: CircleCheck,
};

export function OrdersManager({ initialOrders }: { initialOrders: OrderWithItems[] }) {
  const [orders, setOrders] = useState<OrderWithItems[]>(initialOrders);
  const [query, setQuery] = useState("");
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);
  const [selected, setSelected] = useState<OrderWithItems | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter((order) =>
      [order.orderNumber, order.customerName, order.customerPhone, order.customerEmail, order.customerTelegram]
        .some((value) => value?.toLowerCase().includes(q))
    );
  }, [orders, query]);

  const updateStatus = async (id: number, status: string) => {
    const previous = orders.find((order) => order.id === id);
    if (!previous || previous.status === status) return;
    setSavingId(id);
    setError(null);
    setOrders((prev) => prev.map((order) => (order.id === id ? { ...order, status } : order)));
    try {
      const res = await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Не удалось изменить статус");
    } catch (err) {
      setOrders((prev) => prev.map((order) => (order.id === id ? previous : order)));
      setError(err instanceof Error ? err.message : "Ошибка сохранения");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div>
      {error && (
        <p className="mb-4 rounded-xl bg-red-50 px-4 py-2.5 text-xs text-red-700" role="alert">
          {error}
        </p>
      )}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#536157]">
          <span className="rounded-full bg-[#173d32] px-3 py-1.5 text-white">Все заказы: {orders.length}</span>
          <span className="rounded-full border border-[#173d32]/20 bg-white px-3 py-1.5">В работе: {orders.filter((order) => order.status === "processing").length}</span>
        </div>
        <label className="relative block w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#81948a]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Номер, имя или телефон"
            aria-label="Поиск заказов"
            className="w-full rounded-full border border-[#173d32]/20 bg-white py-2.5 pl-9 pr-4 text-xs text-[#173d32] outline-none focus:border-[#173d32]"
          />
        </label>
      </div>

      <div className="-mx-4 overflow-x-auto px-4 pb-4">
        <div className="flex min-w-max items-start gap-2">
          {ORDER_BOARD_COLUMNS.map((status) => {
            const columnOrders = visible.filter((order) => order.status === status);
            const Icon = COLUMN_ICONS[status] ?? ClipboardList;
            const isOver = dragOverColumn === status;
            return (
              <section
                key={status}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragOverColumn(status);
                }}
                onDragLeave={() => setDragOverColumn((current) => (current === status ? null : current))}
                onDrop={(event) => {
                  event.preventDefault();
                  const id = Number(event.dataTransfer.getData("text/plain")) || draggedId;
                  if (id) void updateStatus(id, status);
                  setDraggedId(null);
                  setDragOverColumn(null);
                }}
                className={`flex w-[164px] shrink-0 flex-col rounded-xl border-2 p-1.5 transition ${
                  isOver
                    ? "border-[#a94d32] bg-[#fff4ec]"
                    : "border-[#d8e3d9] bg-[#f3f6f1]"
                }`}
              >
                <header className="mb-1.5 flex items-center gap-1 px-0.5 py-0.5">
                  <Icon className="h-3.5 w-3.5 shrink-0 text-[#5c7b68]" />
                  <span className="min-w-0 flex-1 truncate text-[11px] font-extrabold text-[#173d32]">{ORDER_STATUS_LABELS[status]}</span>
                  <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-white px-1 text-[10px] font-bold text-[#536157]">{columnOrders.length}</span>
                </header>

                <div className="flex min-h-[40px] flex-col gap-1.5">
                  {columnOrders.map((order) => (
                    <article
                      key={order.id}
                      draggable
                      onDragStart={(event) => {
                        event.dataTransfer.setData("text/plain", String(order.id));
                        event.dataTransfer.effectAllowed = "move";
                        setDraggedId(order.id);
                      }}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDragOverColumn(null);
                      }}
                      onClick={() => setSelected(order)}
                      className={`cursor-grab rounded-lg border border-[#cfdbd0] bg-white p-2 shadow-[0_1px_4px_rgba(23,61,50,.08)] transition hover:-translate-y-0.5 hover:shadow-[0_4px_10px_rgba(23,61,50,.14)] active:cursor-grabbing ${
                        draggedId === order.id ? "opacity-50" : ""
                      } ${savingId === order.id ? "opacity-70" : ""}`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <p className="truncate font-mono text-[9px] font-bold text-[#a94d32]">{order.orderNumber}</p>
                        <GripVertical className="h-3.5 w-3.5 shrink-0 text-[#b8c5bb]" />
                      </div>
                      <p className="mt-1 truncate text-[12px] font-extrabold leading-tight text-[#173d32]">{order.customerName}</p>
                      <p className="mt-1 truncate text-[10px] text-[#536157]">{order.customerPhone}</p>
                      <div className="mt-1.5 flex items-center justify-between gap-1 border-t border-[#e5ebe5] pt-1.5">
                        <span className="truncate text-[10px] font-bold text-[#173d32]">{formatPrice(order.totalAmount)}</span>
                        <span className="shrink-0 text-[9px] font-semibold text-[#81948a]">{order.items.length} поз.</span>
                      </div>
                    </article>
                  ))}
                  {columnOrders.length === 0 && (
                    <p className="rounded-xl border border-dashed border-[#c8d5ca] px-3 py-5 text-center text-[11px] text-[#81948a]">Перетащите заказ сюда</p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b2a21]/55 p-4" role="dialog" aria-modal="true" aria-label={`Заказ ${selected.orderNumber}`}>
          <button type="button" onClick={() => setSelected(null)} className="absolute inset-0" aria-label="Закрыть" />
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border-2 border-[#173d32] bg-[#fffdf8] p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-bold text-[#a94d32]">{selected.orderNumber}</p>
                <h2 className="font-display mt-1 text-2xl font-semibold text-[#173d32]">{selected.customerName}</h2>
                <p className="mt-1 text-xs text-[#536157]">{formatDateTime(selected.createdAt)}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Закрыть" className="grid h-9 w-9 place-items-center rounded-full border border-[#173d32]/25"><X className="h-4 w-4" /></button>
            </div>

            <div className="mt-4 grid gap-2 rounded-xl bg-[#f3f6f1] p-3 text-xs text-[#173d32]">
              <span className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-[#5c7b68]" />{selected.customerPhone}</span>
              {selected.customerEmail && <span className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-[#5c7b68]" />{selected.customerEmail}</span>}
              {selected.customerTelegram && <span className="flex items-center gap-2"><Send className="h-3.5 w-3.5 text-[#5c7b68]" />{selected.customerTelegram}</span>}
            </div>

            <label className="mt-4 block text-[11px] font-bold uppercase tracking-wider text-[#536157]">Статус</label>
            <select
              value={selected.status}
              onChange={(event) => {
                const status = event.target.value;
                setSelected({ ...selected, status });
                void updateStatus(selected.id, status);
              }}
              className="mt-1 w-full rounded-xl border-2 border-[#173d32]/25 bg-white px-3 py-2 text-sm text-[#173d32]"
            >
              {[...ORDER_BOARD_COLUMNS, "done", "cancelled"].map((status) => (
                <option key={status} value={status}>{ORDER_STATUS_LABELS[status]}</option>
              ))}
            </select>

            {selected.comment && (
              <div className="mt-4 rounded-xl border border-[#e2e8e2] bg-[#f7f4ec] p-3 text-xs text-[#173d32]">
                <strong>Комментарий:</strong> {selected.comment}
              </div>
            )}

            <div className="mt-4 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#536157]">Состав заказа</p>
              {selected.items.map((item) => (
                <div key={item.id} className="rounded-xl border border-[#e2e8e2] p-3 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold text-[#173d32]">{item.title} × {item.quantity}</span>
                    <span className="font-bold">{formatPrice(item.unitPrice * item.quantity)}</span>
                  </div>
                  {item.configJson && (
                    <p className="mt-1 text-[11px] text-[#536157]">
                      Основа: {item.configJson.baseName}; наполнение: {item.configJson.fillings.map((filling) => `${filling.name} ×${filling.quantity}`).join(", ")}
                    </p>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between border-t-2 border-[#173d32] pt-3">
              <span className="text-xs font-semibold text-[#536157]">Итого</span>
              <span className="font-display text-2xl font-bold text-[#173d32]">{formatPrice(selected.totalAmount)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
