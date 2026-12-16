"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Trash2 } from "lucide-react";
import { formatDate } from "@/lib/format";
import { RatingStars } from "@/components/rating-stars";

export interface AdminReviewRow {
  id: number;
  productId: number;
  productName: string;
  productSlug: string;
  authorName: string;
  birdName: string | null;
  rating: number;
  comment: string;
  isHidden: boolean;
  verified: boolean;
  createdAt: Date | string;
}

export function ReviewsManager({
  initialReviews,
  canPurgeDemo,
}: {
  initialReviews: AdminReviewRow[];
  canPurgeDemo: boolean;
}) {
  const [items, setItems] = useState(initialReviews);
  const [filter, setFilter] = useState<"all" | "visible" | "hidden">("all");

  const filtered = items.filter((r) => {
    if (filter === "visible") return !r.isHidden;
    if (filter === "hidden") return r.isHidden;
    return true;
  });

  const demoCount = items.filter((r) => r.verified).length;

  const toggleHidden = async (r: AdminReviewRow) => {
    const res = await fetch(`/api/admin/reviews/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isHidden: !r.isHidden }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((x) => (x.id === r.id ? { ...x, isHidden: !r.isHidden } : x))
      );
    }
  };

  const purgeDemo = async () => {
    if (
      !window.confirm(
        `Удалить все демо-отзывы (${demoCount} шт.)? Пользовательские отзывы сохранятся.`
      )
    ) {
      return;
    }
    const res = await fetch("/api/admin/reviews/demo", { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((x) => !x.verified));
    }
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", `Все (${items.length})`],
              ["visible", `Видимые (${items.filter((r) => !r.isHidden).length})`],
              ["hidden", `Скрытые (${items.filter((r) => r.isHidden).length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                filter === key
                  ? "bg-[#1F2E26] text-white"
                  : "border border-[#D6C2A1]/60 bg-white text-[#1F2E26] hover:bg-[#F2EDE4]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {canPurgeDemo && demoCount > 0 && (
          <button
            type="button"
            onClick={purgeDemo}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Удалить демо-отзывы ({demoCount})
          </button>
        )}
      </div>

      <div className="space-y-3">
        {filtered.map((r) => (
          <div
            key={r.id}
            className={`rounded-2xl border bg-white p-5 transition ${
              r.isHidden
                ? "border-stone-300 opacity-65"
                : "border-[#D6C2A1]/40"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-[#1F2E26]">
                    {r.authorName}
                  </span>
                  {r.birdName && (
                    <span className="text-xs text-[#4A6B53]">· {r.birdName}</span>
                  )}
                  <RatingStars rating={r.rating} size="xs" />
                  {r.verified && (
                    <span className="rounded-full bg-[#F2EDE4] px-2 py-0.5 text-[10px] font-medium text-[#5A655E]">
                      Демо
                    </span>
                  )}
                  {r.isHidden && (
                    <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-semibold text-stone-700">
                      Скрыт
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[#5A655E]">
                  <Link
                    href={`/product/${r.productSlug}`}
                    className="hover:underline"
                  >
                    {r.productName}
                  </Link>{" "}
                  · {formatDate(r.createdAt)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => toggleHidden(r)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D6C2A1] px-3.5 py-1.5 text-xs font-semibold text-[#1F2E26] hover:bg-[#F2EDE4]"
              >
                {r.isHidden ? (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    Вернуть
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    Скрыть
                  </>
                )}
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#1F2E26]/85">
              {r.comment}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
