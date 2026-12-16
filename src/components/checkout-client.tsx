"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Loader2, ShoppingBag, CheckCircle2 } from "lucide-react";
import { getCartTotals, useCartStore } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format";
import { SafeImage } from "./safe-image";

export function CheckoutClient() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const hasHydrated = useCartStore((s) => s.hasHydrated);
  const clearCart = useCartStore((s) => s.clearCart);
  const { amount } = getCartTotals(items);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerTelegram, setCustomerTelegram] = useState("");
  const [comment, setComment] = useState("");
  const [consent, setConsent] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) {
      setError("Подтвердите согласие на обработку персональных данных");
      return;
    }
    setSubmitting(true);
    setError(null);

    try {
      const payloadItems = items.map((item) => {
        if (item.itemType === "custom_box" && item.config) {
          return {
            itemType: "custom_box" as const,
            quantity: item.quantity,
            baseId: item.config.baseId,
            fillings: item.config.fillings.map((f) => ({
              id: f.id,
              quantity: f.quantity,
            })),
            birdName: item.config.birdName,
            note: item.config.note,
          };
        }
        return {
          itemType: "product" as const,
          productId: item.productId!,
          quantity: item.quantity,
        };
      });

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          customerTelegram,
          comment,
          items: payloadItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Не удалось оформить заявку");

      clearCart();
      router.push(`/order/${encodeURIComponent(data.orderNumber)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка отправки заявки");
      setSubmitting(false);
    }
  };

  if (!hasHydrated) {
    return (
      <div className="flex items-center justify-center py-20 text-[#5A655E]">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-[#D6C2A1]/40 bg-white p-12 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#F2EDE4] text-[#4A6B53]">
          <ShoppingBag className="h-7 w-7" strokeWidth={1.5} />
        </div>
        <h2 className="font-display text-3xl font-semibold text-[#1F2E26]">
          Корзина пуста
        </h2>
        <p className="mt-2 text-sm text-[#5A655E]">
          Добавьте изделия из каталога или соберите копошилку в конструкторе, чтобы оставить заявку.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/catalog"
            className="rounded-full bg-[#1F2E26] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#4A6B53]"
          >
            Перейти в каталог
          </Link>
          <Link
            href="/constructor"
            className="rounded-full border border-[#D6C2A1] px-6 py-2.5 text-sm font-semibold text-[#1F2E26] hover:bg-[#F2EDE4]"
          >
            Собрать копошилку
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-3xl border border-[#D6C2A1]/40 bg-white p-6 sm:p-8 lg:col-span-7"
      >
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#1F2E26]">
            Контактные данные
          </h2>
          <p className="mt-1 text-sm text-[#5A655E]">
            Оставьте контакты и пожелания — мастер свяжется с вами для подтверждения деталей заявки.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A655E]">
              Имя *
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Как к вам обращаться"
              className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-4 py-3 text-sm text-[#1F2E26] focus:border-[#4A6B53] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A655E]">
              Телефон *
            </label>
            <input
              type="tel"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="+7 (978) 000-00-00"
              className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-4 py-3 text-sm text-[#1F2E26] focus:border-[#4A6B53] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A655E]">
              Telegram
            </label>
            <input
              type="text"
              value={customerTelegram}
              onChange={(e) => setCustomerTelegram(e.target.value)}
              placeholder="@username"
              className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-4 py-3 text-sm text-[#1F2E26] focus:border-[#4A6B53] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A655E]">
              Электронная почта
            </label>
            <input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-4 py-3 text-sm text-[#1F2E26] focus:border-[#4A6B53] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A655E]">
              Комментарий к заявке
            </label>
            <textarea
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Например: вид и возраст попугая, желаемая толщина ветки или удобное время для связи..."
              className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-4 py-3 text-sm text-[#1F2E26] focus:border-[#4A6B53] focus:outline-none"
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#5A655E]">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#4A6B53]"
          />
          <span>
            Я соглашаюсь с{" "}
            <Link href="/privacy" className="underline hover:text-[#1F2E26]">
              политикой обработки персональных данных
            </Link>
            .
          </span>
        </label>

        {error && (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Link
            href="/catalog"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5A655E] hover:text-[#1F2E26]"
          >
            <ArrowLeft className="h-4 w-4" />
            Вернуться в каталог
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1F2E26] px-8 py-3.5 text-sm font-semibold text-[#FAF8F5] transition hover:bg-[#4A6B53] disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            Отправить заявку
          </button>
        </div>
      </form>

      <aside className="lg:col-span-5">
        <div className="sticky top-24 rounded-3xl border border-[#D6C2A1]/40 bg-[#F2EDE4]/60 p-6">
          <h3 className="font-display text-2xl font-semibold text-[#1F2E26]">
            Состав заявки
          </h3>
          <ul className="mt-4 divide-y divide-[#D6C2A1]/40">
            {items.map((item) => (
              <li key={item.key} className="flex gap-3.5 py-3.5">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-white">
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
                  {item.itemType === "custom_box" && item.config && (
                    <p className="mt-1 text-[11px] leading-relaxed text-[#5A655E]">
                      {item.config.baseName}:{" "}
                      {item.config.fillings
                        .map((f) =>
                          f.quantity > 1 ? `${f.name} ×${f.quantity}` : f.name
                        )
                        .join(", ")}
                    </p>
                  )}
                </div>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-[#1F2E26]">
                  {formatPrice(item.unitPrice * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex items-baseline justify-between border-t border-[#D6C2A1]/60 pt-4">
            <span className="text-sm font-medium text-[#5A655E]">Итого</span>
            <span className="font-display text-3xl font-semibold tabular-nums text-[#1F2E26]">
              {formatPrice(amount)}
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}
