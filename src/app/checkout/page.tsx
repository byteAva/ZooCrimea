/**
 * HANDOFF: оформление заявки. По требованию владельца здесь НЕТ блоков
 * оплаты, доставки, возврата и обмена: только контакты и комментарий.
 * Валидация и пересчёт цены выполняются в /api/orders.
 */
import type { Metadata } from "next";
import { CheckoutClient } from "@/components/checkout-client";

export const metadata: Metadata = {
  title: "Оформление заявки",
  description: "Оставьте контактные данные и комментарий для оформления заявки в мастерской ЗооКрым.",
};

export const dynamic = "force-dynamic";

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="mb-8 border-b border-[#D6C2A1]/40 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B86B43]">
          Последний шаг
        </p>
        <h1 className="font-display mt-2 text-4xl font-semibold text-[#1F2E26] sm:text-5xl">
          Оформление заявки
        </h1>
      </div>
      <CheckoutClient />
    </div>
  );
}
