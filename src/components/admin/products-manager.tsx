"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  X,
  Loader2,
  Search,
  ExternalLink,
} from "lucide-react";
import type { Category } from "@/db/schema";
import type { ProductWithMeta } from "@/lib/catalog";
import { BIRD_SIZE_LABELS, formatPrice } from "@/lib/format";
import { SafeImage } from "@/components/safe-image";
import { MultiImagePicker } from "./image-uploader";

interface FormState {
  id: number | null;
  name: string;
  slug: string;
  categoryId: number;
  shortDescription: string;
  description: string;
  price: string;
  oldPrice: string;
  stock: string;
  birdSizes: string[];
  materialsText: string;
  featuresText: string;
  dimensions: string;
  weightGrams: string;
  careInstructions: string;
  images: string[];
  badge: string;
  isVisible: boolean;
  isFeatured: boolean;
}

function emptyForm(defaultCategoryId: number): FormState {
  return {
    id: null,
    name: "",
    slug: "",
    categoryId: defaultCategoryId,
    shortDescription: "",
    description: "",
    price: "",
    oldPrice: "",
    stock: "10",
    birdSizes: ["small", "medium"],
    materialsText: "",
    featuresText: "",
    dimensions: "",
    weightGrams: "",
    careInstructions: "",
    images: ["/images/foraging-box.jpg"],
    badge: "",
    isVisible: true,
    isFeatured: false,
  };
}

function productToForm(p: ProductWithMeta): FormState {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    categoryId: p.categoryId,
    shortDescription: p.shortDescription,
    description: p.description,
    price: String(p.price),
    oldPrice: p.oldPrice ? String(p.oldPrice) : "",
    stock: String(p.stock),
    birdSizes: p.birdSizes,
    materialsText: p.materials.join(", "),
    featuresText: p.features.join("\n"),
    dimensions: p.dimensions,
    weightGrams: p.weightGrams ? String(p.weightGrams) : "",
    careInstructions: p.careInstructions,
    images: p.images,
    badge: p.badge || "",
    isVisible: p.isVisible,
    isFeatured: p.isFeatured,
  };
}

export function ProductsManager({
  initialProducts,
  categories,
}: {
  initialProducts: ProductWithMeta[];
  categories: Category[];
}) {
  const [items, setItems] = useState<ProductWithMeta[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<FormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = async () => {
    const res = await fetch("/api/admin/products", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setItems(data.products);
    }
  };

  const filtered = items.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.categoryName.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q)
    );
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: form.name,
        slug: form.slug,
        categoryId: Number(form.categoryId),
        shortDescription: form.shortDescription,
        description: form.description,
        price: Number(form.price),
        oldPrice: form.oldPrice ? Number(form.oldPrice) : null,
        stock: Number(form.stock) || 0,
        birdSizes: form.birdSizes,
        materials: form.materialsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        features: form.featuresText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        dimensions: form.dimensions,
        weightGrams: Number(form.weightGrams) || 0,
        careInstructions: form.careInstructions,
        images: form.images.length > 0 ? form.images : ["/images/foraging-box.jpg"],
        badge: form.badge.trim() || null,
        isVisible: form.isVisible,
        isFeatured: form.isFeatured,
      };

      const url = form.id
        ? `/api/admin/products/${form.id}`
        : "/api/admin/products";
      const method = form.id ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка сохранения");
      await reload();
      setForm(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка сохранения");
    } finally {
      setSaving(false);
    }
  };

  const toggleVisibility = async (p: ProductWithMeta) => {
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isVisible: !p.isVisible }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((x) => (x.id === p.id ? { ...x, isVisible: !p.isVisible } : x))
      );
    }
  };

  const handleDelete = async (p: ProductWithMeta) => {
    if (!window.confirm(`Удалить товар «${p.name}»? Это действие необратимо.`)) {
      return;
    }
    const res = await fetch(`/api/admin/products/${p.id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((x) => x.id !== p.id));
    }
  };

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A655E]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск товара..."
            className="w-full rounded-full border border-[#D6C2A1]/70 bg-white py-2 pl-10 pr-4 text-sm focus:border-[#4A6B53] focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setForm(emptyForm(categories[0]?.id ?? 1));
          }}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1F2E26] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4A6B53]"
        >
          <Plus className="h-4 w-4" />
          Добавить товар
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#D6C2A1]/40 bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-[#D6C2A1]/40 bg-[#FAF8F5] text-xs uppercase tracking-wider text-[#5A655E]">
            <tr>
              <th className="px-4 py-3">Товар</th>
              <th className="px-4 py-3">Категория</th>
              <th className="px-4 py-3">Цена</th>
              <th className="px-4 py-3">Остаток</th>
              <th className="px-4 py-3">Статус</th>
              <th className="px-4 py-3 text-right">Действия</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D6C2A1]/30">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-[#FAF8F5]/70">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-[#F2EDE4]">
                      <SafeImage
                        src={p.images[0]}
                        alt={p.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-[#1F2E26]">{p.name}</p>
                      <p className="text-xs text-[#5A655E]">/{p.slug}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-[#5A655E]">{p.categoryName}</td>
                <td className="px-4 py-3 font-semibold tabular-nums text-[#1F2E26]">
                  {formatPrice(p.price)}
                </td>
                <td className="px-4 py-3 tabular-nums">
                  <span
                    className={
                      p.stock === 0
                        ? "font-semibold text-[#B86B43]"
                        : "text-[#1F2E26]"
                    }
                  >
                    {p.stock} шт.
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      p.isVisible
                        ? "bg-[#4A6B53]/12 text-[#2E4A36]"
                        : "bg-stone-200 text-stone-600"
                    }`}
                  >
                    {p.isVisible ? "На витрине" : "Скрыт"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Link
                      href={`/product/${p.slug}`}
                      target="_blank"
                      className="rounded-lg p-2 text-[#5A655E] hover:bg-[#F2EDE4] hover:text-[#1F2E26]"
                      title="Открыть на сайте"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleVisibility(p)}
                      className="rounded-lg p-2 text-[#5A655E] hover:bg-[#F2EDE4] hover:text-[#1F2E26]"
                      title={p.isVisible ? "Скрыть" : "Показать"}
                    >
                      {p.isVisible ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setForm(productToForm(p));
                      }}
                      className="rounded-lg p-2 text-[#5A655E] hover:bg-[#F2EDE4] hover:text-[#1F2E26]"
                      title="Редактировать"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      className="rounded-lg p-2 text-[#5A655E] hover:bg-red-50 hover:text-red-600"
                      title="Удалить"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {form && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#1F2E26]/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSave}
            className="my-8 w-full max-w-2xl rounded-3xl border border-[#D6C2A1]/50 bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-3xl font-semibold text-[#1F2E26]">
                {form.id ? "Редактирование товара" : "Новый товар"}
              </h2>
              <button
                type="button"
                onClick={() => setForm(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#F2EDE4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                  Название *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                  Категория *
                </label>
                <select
                  value={form.categoryId}
                  onChange={(e) =>
                    setForm({ ...form, categoryId: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-3.5 py-2 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                  Slug (URL, заполнится автоматически)
                </label>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="avto-iz-nazvaniya"
                  className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                  Цена, ₽ *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-3.5 py-2 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                  Старая цена, ₽
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.oldPrice}
                  onChange={(e) => setForm({ ...form, oldPrice: e.target.value })}
                  className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-3.5 py-2 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                  Остаток, шт.
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-3.5 py-2 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                  Бейдж (Хит, Новинка...)
                </label>
                <input
                  type="text"
                  value={form.badge}
                  onChange={(e) => setForm({ ...form, badge: e.target.value })}
                  className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-3.5 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-[#5A655E]">
                  Размер птицы
                </label>
                <div className="flex flex-wrap gap-2">
                  {(["small", "medium", "large"] as const).map((sz) => {
                    const active = form.birdSizes.includes(sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            birdSizes: active
                              ? form.birdSizes.filter((x) => x !== sz)
                              : [...form.birdSizes, sz],
                          })
                        }
                        className={`rounded-full border px-3.5 py-1 text-xs font-medium ${
                          active
                            ? "border-[#4A6B53] bg-[#4A6B53] text-white"
                            : "border-[#D6C2A1] bg-[#FAF8F5] text-[#1F2E26]"
                        }`}
                      >
                        {BIRD_SIZE_LABELS[sz]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                  Краткое описание
                </label>
                <input
                  type="text"
                  value={form.shortDescription}
                  onChange={(e) =>
                    setForm({ ...form, shortDescription: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-3.5 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                  Полное описание
                </label>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                  Размеры
                </label>
                <input
                  type="text"
                  value={form.dimensions}
                  onChange={(e) => setForm({ ...form, dimensions: e.target.value })}
                  placeholder="25 × 18 × 5 см"
                  className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                  Вес, г
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.weightGrams}
                  onChange={(e) => setForm({ ...form, weightGrams: e.target.value })}
                  className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-3.5 py-2 text-sm tabular-nums"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                  Материалы (через запятую)
                </label>
                <input
                  type="text"
                  value={form.materialsText}
                  onChange={(e) =>
                    setForm({ ...form, materialsText: e.target.value })
                  }
                  placeholder="Берёза, Джут, Пробка"
                  className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-3.5 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                  Особенности (по одной на строку)
                </label>
                <textarea
                  rows={3}
                  value={form.featuresText}
                  onChange={(e) =>
                    setForm({ ...form, featuresText: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-3.5 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                  Уход за изделием
                </label>
                <textarea
                  rows={2}
                  value={form.careInstructions}
                  onChange={(e) =>
                    setForm({ ...form, careInstructions: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-3.5 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-[#5A655E]">
                  Фотографии
                </label>
                <MultiImagePicker
                  values={form.images}
                  onChange={(images) => setForm({ ...form, images })}
                />
              </div>

              <div className="flex flex-wrap gap-5 sm:col-span-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.isVisible}
                    onChange={(e) =>
                      setForm({ ...form, isVisible: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#4A6B53]"
                  />
                  Показывать на витрине
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) =>
                      setForm({ ...form, isFeatured: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#4A6B53]"
                  />
                  Популярный товар (на главной)
                </label>
              </div>
            </div>

            {error && (
              <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setForm(null)}
                className="rounded-full border border-[#D6C2A1] px-5 py-2.5 text-sm font-semibold text-[#1F2E26] hover:bg-[#F2EDE4]"
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-full bg-[#1F2E26] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#4A6B53] disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Сохранить
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
