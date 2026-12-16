"use client";

import Link from "next/link";
import { X, Minus, Plus, Trash2, ShoppingBag, ArrowRight, Sparkles } from "lucide-react";
import { useEffect } from "react";
import { getCartTotals, useCartStore } from "@/lib/cart-store";
import { formatPrice, pluralizeRu } from "@/lib/format";
import { SafeImage } from "./safe-image";

export function CartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeItem } = useCartStore();
  const { count, amount } = getCartTotals(items);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [isOpen, closeCart]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Корзина">
      <button
        type="button"
        aria-label="Закрыть корзину"
        onClick={closeCart}
        className="fixed inset-0 bg-[#1F2E26]/40 backdrop-blur-[2px] transition-opacity"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#FAF8F5] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#D6C2A1]/40 px-6 py-5">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1F2E26]">
              Корзина
            </h2>
            <p className="text-xs text-[#5A655E]">
              {count === 0
                ? "Пока пусто"
                : `${count} ${pluralizeRu(count, "позиция", "позиции", "позиций")}`}
            </p>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D6C2A1]/50 bg-white text-[#1F2E26] transition hover:bg-[#F2EDE4]"
            aria-label="Закрыть"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#F2EDE4] text-[#4A6B53]">
                <ShoppingBag className="h-7 w-7" strokeWidth={1.5} />
              </div>
              <p className="font-display text-2xl font-semibold text-[#1F2E26]">
                В корзине ничего нет
              </p>
              <p className="mt-2 max-w-xs text-sm text-[#5A655E]">
                Загляните в каталог или соберите индивидуальную копошилку для своего попугая.
              </p>
              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <Link
                  href="/catalog"
                  onClick={closeCart}
                  className="rounded-full bg-[#1F2E26] px-5 py-2.5 text-sm font-medium text-[#FAF8F5] transition hover:bg-[#4A6B53]"
                >
                  В каталог
                </Link>
                <Link
                  href="/constructor"
                  onClick={closeCart}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#D6C2A1] bg-white px-5 py-2.5 text-sm font-medium text-[#1F2E26] transition hover:bg-[#F2EDE4]"
                >
                  <Sparkles className="h-4 w-4 text-[#B86B43]" />
                  Конструктор
                </Link>
              </div>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={item.key}
                  className="flex gap-3.5 rounded-2xl border border-[#D6C2A1]/40 bg-white p-3.5"
                >
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F2EDE4]">
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {item.slug ? (
                          <Link
                            href={`/product/${item.slug}`}
                            onClick={closeCart}
                            className="line-clamp-2 text-sm font-semibold text-[#1F2E26] hover:text-[#4A6B53]"
                          >
                            {item.title}
                          </Link>
                        ) : (
                          <p className="line-clamp-2 text-sm font-semibold text-[#1F2E26]">
                            {item.title}
                          </p>
                        )}
                        {item.subtitle && (
                          <p className="mt-0.5 text-xs text-[#5A655E]">
                            {item.subtitle}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        className="shrink-0 rounded-lg p-1 text-[#5A655E]/70 transition hover:bg-[#F2EDE4] hover:text-[#B86B43]"
                        aria-label="Удалить"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {item.itemType === "custom_box" && item.config && (
                      <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[#5A655E]">
                        {item.config.fillings
                          .map((f) => (f.quantity > 1 ? `${f.name} ×${f.quantity}` : f.name))
                          .join(", ")}
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-[#D6C2A1]/60 bg-[#FAF8F5]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-full text-[#1F2E26] transition hover:bg-[#F2EDE4]"
                          aria-label="Уменьшить"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[1.75rem] text-center text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-full text-[#1F2E26] transition hover:bg-[#F2EDE4]"
                          aria-label="Увеличить"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold tabular-nums text-[#1F2E26]">
                        {formatPrice(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#D6C2A1]/40 bg-white px-6 py-5">
            <div className="mb-4 flex items-baseline justify-between">
              <span className="text-sm text-[#5A655E]">Итого</span>
              <span className="font-display text-3xl font-semibold tabular-nums text-[#1F2E26]">
                {formatPrice(amount)}
              </span>
            </div>
            <Link
              href="/checkout"
              onClick={closeCart}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1F2E26] px-6 py-3.5 text-sm font-semibold text-[#FAF8F5] transition hover:bg-[#4A6B53]"
            >
              Оформить заявку
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
