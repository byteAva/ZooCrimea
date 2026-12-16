import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, ArrowRight, Sparkles } from "lucide-react";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  formatDateTime,
  formatPrice,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
} from "@/lib/format";
import { SafeImage } from "@/components/safe-image";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Заявка принята",
};

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  const { number } = await params;
  const decoded = decodeURIComponent(number);

  const orderRows = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, decoded))
    .limit(1);

  const order = orderRows[0];
  if (!order) notFound();

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="rounded-[2rem] border border-[#D6C2A1]/50 bg-white p-7 shadow-[0_18px_45px_rgba(31,46,38,0.06)] sm:p-10">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#4A6B53]/15 text-[#4A6B53]">
            <CheckCircle2 className="h-9 w-9" strokeWidth={1.6} />
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-[#4A6B53]">
            Заявка успешно создана
          </p>
          <h1 className="font-display mt-2 text-4xl font-semibold text-[#1F2E26] sm:text-5xl">
            Спасибо, {order.customerName}!
          </h1>
          <p className="mt-2 max-w-md text-sm text-[#5A655E]">
            Мы получили вашу заявку и свяжемся с вами по указанным контактам, чтобы уточнить детали.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <span className="rounded-full bg-[#F2EDE4] px-4 py-1.5 text-sm font-semibold tabular-nums text-[#1F2E26]">
              № {order.orderNumber}
            </span>
            <span
              className={`rounded-full border px-3.5 py-1 text-xs font-semibold ${
                ORDER_STATUS_STYLES[order.status] ?? ORDER_STATUS_STYLES.new
              }`}
            >
              {ORDER_STATUS_LABELS[order.status] ?? order.status}
            </span>
          </div>
          <p className="mt-2 text-xs text-[#5A655E]">
            {formatDateTime(order.createdAt)}
          </p>
        </div>

        <div className="mt-8 border-t border-[#D6C2A1]/40 pt-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5A655E]">
            Контакты
          </h2>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[#5A655E]">Телефон</dt>
              <dd className="font-medium text-[#1F2E26]">{order.customerPhone}</dd>
            </div>
            {order.customerTelegram && (
              <div>
                <dt className="text-xs text-[#5A655E]">Telegram</dt>
                <dd className="font-medium text-[#1F2E26]">{order.customerTelegram}</dd>
              </div>
            )}
            {order.customerEmail && (
              <div>
                <dt className="text-xs text-[#5A655E]">Email</dt>
                <dd className="font-medium text-[#1F2E26]">{order.customerEmail}</dd>
              </div>
            )}
            {order.comment && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#5A655E]">Комментарий</dt>
                <dd className="text-[#1F2E26]">{order.comment}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="mt-8 border-t border-[#D6C2A1]/40 pt-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5A655E]">
            Состав заявки
          </h2>
          <ul className="mt-4 divide-y divide-[#D6C2A1]/30">
            {items.map((item) => (
              <li key={item.id} className="flex gap-3.5 py-3.5">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F2EDE4]">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#1F2E26]">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#5A655E]">
                    {item.quantity} × {formatPrice(item.unitPrice)}
                  </p>
                  {item.itemType === "custom_box" && item.configJson && (
                    <div className="mt-1.5 rounded-xl bg-[#FAF8F5] p-2.5 text-[11px] text-[#5A655E]">
                      <p className="font-medium text-[#1F2E26]">
                        Основа: {item.configJson.baseName} ({item.configJson.baseDimensions})
                      </p>
                      <p className="mt-0.5">
                        Наполнение:{" "}
                        {item.configJson.fillings
                          .map((f) =>
                            f.quantity > 1 ? `${f.name} ×${f.quantity}` : f.name
                          )
                          .join(", ")}
                      </p>
                      {item.configJson.note && (
                        <p className="mt-0.5 italic">
                          Пожелание: {item.configJson.note}
                        </p>
                      )}
                    </div>
                  )}
                </div>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-[#1F2E26]">
                  {formatPrice(item.unitPrice * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex items-baseline justify-between border-t border-[#D6C2A1]/50 pt-4">
            <span className="text-sm font-medium text-[#5A655E]">Итого</span>
            <span className="font-display text-3xl font-semibold tabular-nums text-[#1F2E26]">
              {formatPrice(order.totalAmount)}
            </span>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/catalog"
            className="inline-flex items-center gap-2 rounded-full bg-[#1F2E26] px-6 py-3 text-sm font-semibold text-white hover:bg-[#4A6B53]"
          >
            В каталог
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/constructor"
            className="inline-flex items-center gap-2 rounded-full border border-[#D6C2A1] px-6 py-3 text-sm font-semibold text-[#1F2E26] hover:bg-[#F2EDE4]"
          >
            <Sparkles className="h-4 w-4 text-[#B86B43]" />
            Собрать ещё копошилку
          </Link>
        </div>
      </div>
    </div>
  );
}
