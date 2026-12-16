"use client";

import { useState } from "react";
import { Minus, Plus, ShoppingBag, Check, Star, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import type { Review } from "@/db/schema";
import type { ProductWithMeta } from "@/lib/catalog";
import { useCartStore } from "@/lib/cart-store";
import { formatDate } from "@/lib/format";
import { SafeImage } from "./safe-image";
import { RatingStars } from "./rating-stars";

export function ProductGallery({ images, name, badge, discount = 0 }: {
  images: string[];
  name: string;
  badge?: string | null;
  discount?: number;
}) {
  const safeImages = images.length > 0 ? images : ["/images/foraging-box.jpg"];
  const [active, setActive] = useState(0);
  const step = (direction: number) => setActive((value) => (value + direction + safeImages.length) % safeImages.length);

  return (
    <div>
      <div className="group relative aspect-square overflow-hidden rounded-[2rem] bg-[#e8dfcc]/60">
        <SafeImage src={safeImages[active]} alt={name} loading="eager" className="h-full w-full object-cover transition-transform duration-[1200ms] group-hover:scale-[1.04]" />
        <div className="absolute left-4 top-4 flex flex-col items-start gap-2">{badge && <span className="rounded-full bg-[#fffcf6]/95 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#183d33] shadow-sm">{badge}</span>}{discount > 0 && <span className="rounded-full bg-[#b85336] px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white shadow-sm">−{discount}%</span>}</div>
        {safeImages.length > 1 && <><button type="button" onClick={() => step(-1)} aria-label="Предыдущее фото" className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#fffcf6]/85 text-[#183d33] shadow transition hover:bg-[#fffcf6] sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"><ChevronLeft className="h-4 w-4" /></button><button type="button" onClick={() => step(1)} aria-label="Следующее фото" className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#fffcf6]/85 text-[#183d33] shadow transition hover:bg-[#fffcf6] sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"><ChevronRight className="h-4 w-4" /></button><span className="absolute bottom-4 right-4 rounded-full bg-[#102b24]/60 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#f6f3eb] backdrop-blur">{active + 1} / {safeImages.length}</span></>}
      </div>
      {safeImages.length > 1 && <div className="mt-3 grid grid-cols-4 gap-3">{safeImages.map((image, index) => <button key={`${image}-${index}`} type="button" onClick={() => setActive(index)} aria-label={`Показать фото ${index + 1}`} aria-pressed={active === index} className={`relative aspect-square overflow-hidden rounded-xl border-2 bg-[#e8dfcc] transition ${active === index ? "border-[#183d33]" : "border-transparent opacity-70 hover:opacity-100"}`}><SafeImage src={image} alt={`${name} — фото ${index + 1}`} className="h-full w-full object-cover" /></button>)}</div>}
    </div>
  );
}

export function AddToCartPanel({ product }: { product: ProductWithMeta }) {
  const addProduct = useCartStore((s) => s.addProduct);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const outOfStock = product.stock <= 0;

  const handleAdd = () => {
    if (outOfStock) return;
    addProduct({
      id: product.id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      stock: product.stock,
      imageUrl: product.images[0] || "/images/foraging-box.jpg",
      categoryName: product.categoryName,
      quantity: qty,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      {!outOfStock && (
        <div className="inline-flex items-center rounded-full border border-[#D6C2A1] bg-white p-1">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#1F2E26] hover:bg-[#F2EDE4]"
            aria-label="Уменьшить количество"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="min-w-9 text-center text-sm font-semibold tabular-nums">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#1F2E26] hover:bg-[#F2EDE4]"
            aria-label="Увеличить количество"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      )}

      <button
        type="button"
        disabled={outOfStock}
        onClick={handleAdd}
        className={`inline-flex flex-1 items-center justify-center gap-2 rounded-full px-7 py-3.5 text-xs font-bold uppercase tracking-[0.14em] transition sm:flex-initial ${
          outOfStock
            ? "cursor-not-allowed bg-[#e8dfcc] text-[#656a5e]"
            : added
              ? "bg-[#667e64] text-white"
              : "bg-[#183d33] text-[#f6f3eb] hover:bg-[#285447]"
        }`}
      >
        {added ? (
          <>
            <Check className="h-4 w-4" />
            Добавлено в корзину
          </>
        ) : outOfStock ? (
          "Временно нет в наличии"
        ) : (
          <>
            <ShoppingBag className="h-4 w-4" />
            Добавить в корзину
          </>
        )}
      </button>
    </div>
  );
}

export function ProductReviewsSection({
  slug,
  initialReviews,
}: {
  slug: string;
  initialReviews: Review[];
}) {
  const [reviewsList, setReviewsList] = useState<Review[]>(initialReviews);
  const [authorName, setAuthorName] = useState("");
  const [birdName, setBirdName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(slug)}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorName, birdName, rating, comment }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Не удалось отправить отзыв");
      setReviewsList((prev) => [data.review, ...prev]);
      setAuthorName("");
      setBirdName("");
      setRating(5);
      setComment("");
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка отправки");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-7">
        {reviewsList.length === 0 ? (
          <div className="rounded-2xl border border-[#D6C2A1]/40 bg-white p-8 text-center text-sm text-[#5A655E]">
            Пока нет отзывов — станьте первым, кто поделится впечатлениями своего питомца!
          </div>
        ) : (
          reviewsList.map((rev) => (
            <article
              key={rev.id}
              className="rounded-2xl border border-[#D6C2A1]/40 bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-sm font-semibold text-[#1F2E26]">
                    {rev.authorName}
                  </span>
                  {rev.birdName && (
                    <span className="ml-2 text-xs text-[#4A6B53]">
                      · {rev.birdName}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <RatingStars rating={rev.rating} size="xs" />
                  <span className="text-xs text-[#5A655E]">
                    {formatDate(rev.createdAt)}
                  </span>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#1F2E26]/85">
                {rev.comment}
              </p>
            </article>
          ))
        )}
      </div>

      <div className="lg:col-span-5">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#D6C2A1]/50 bg-white p-6"
        >
          <h3 className="font-display text-2xl font-semibold text-[#1F2E26]">
            Оставить отзыв
          </h3>
          <p className="mt-1 text-xs text-[#5A655E]">
            Расскажите, как ваш попугай отреагировал на изделие.
          </p>

          <div className="mt-4 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                Оценка
              </label>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-0.5 transition hover:scale-110"
                    aria-label={`Оценка ${star}`}
                  >
                    <Star
                      className={`h-6 w-6 ${
                        star <= rating
                          ? "fill-[#B86B43] text-[#B86B43]"
                          : "text-[#D6C2A1]"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                  Ваше имя *
                </label>
                <input
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Анна"
                  className="w-full rounded-xl border border-[#D6C2A1]/70 bg-[#FAF8F5] px-3.5 py-2 text-sm focus:border-[#4A6B53] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                  Питомец
                </label>
                <input
                  type="text"
                  value={birdName}
                  onChange={(e) => setBirdName(e.target.value)}
                  placeholder="корелла Лимон"
                  className="w-full rounded-xl border border-[#D6C2A1]/70 bg-[#FAF8F5] px-3.5 py-2 text-sm focus:border-[#4A6B53] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                Отзыв *
              </label>
              <textarea
                required
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Поделитесь впечатлениями о качестве и реакции птицы..."
                className="w-full rounded-xl border border-[#D6C2A1]/70 bg-[#FAF8F5] px-3.5 py-2 text-sm focus:border-[#4A6B53] focus:outline-none"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </p>
            )}
            {success && (
              <p className="rounded-xl bg-[#4A6B53]/10 px-3 py-2 text-xs text-[#2E4A36]">
                Спасибо! Ваш отзыв опубликован.
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1F2E26] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#4A6B53] disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Опубликовать отзыв
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
