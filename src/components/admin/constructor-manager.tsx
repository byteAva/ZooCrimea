"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, X, Loader2 } from "lucide-react";
import type { BuilderBase, BuilderFilling } from "@/db/schema";
import {
  BIRD_SIZE_LABELS,
  FILLING_CATEGORY_LABELS,
  formatPrice,
  formatWeight,
} from "@/lib/format";
import { SafeImage } from "@/components/safe-image";
import { SingleImagePicker } from "./image-uploader";

export function ConstructorManager({
  initialBases,
  initialFillings,
}: {
  initialBases: BuilderBase[];
  initialFillings: BuilderFilling[];
}) {
  const [tab, setTab] = useState<"bases" | "fillings">("bases");
  const [bases, setBases] = useState<BuilderBase[]>(initialBases);
  const [fillings, setFillings] = useState<BuilderFilling[]>(initialFillings);

  const [baseForm, setBaseForm] = useState<Partial<BuilderBase> | null>(null);
  const [fillingForm, setFillingForm] = useState<Partial<BuilderFilling> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = async () => {
    const [bRes, fRes] = await Promise.all([
      fetch("/api/admin/constructor/bases", { cache: "no-store" }),
      fetch("/api/admin/constructor/fillings", { cache: "no-store" }),
    ]);
    if (bRes.ok) setBases((await bRes.json()).bases);
    if (fRes.ok) setFillings((await fRes.json()).fillings);
  };

  const saveBase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!baseForm) return;
    setSaving(true);
    setError(null);
    try {
      const url = baseForm.id
        ? `/api/admin/constructor/bases/${baseForm.id}`
        : "/api/admin/constructor/bases";
      const res = await fetch(url, {
        method: baseForm.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: baseForm.name,
          description: baseForm.description ?? "",
          birdSize: baseForm.birdSize ?? "all",
          dimensions: baseForm.dimensions ?? "",
          price: Number(baseForm.price),
          maxFillings: Number(baseForm.maxFillings) || 6,
          imageUrl: baseForm.imageUrl || "/images/foraging-box.jpg",
          isActive: baseForm.isActive ?? true,
          sortOrder: Number(baseForm.sortOrder) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка сохранения");
      await reload();
      setBaseForm(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка");
    } finally {
      setSaving(false);
    }
  };

  const saveFilling = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fillingForm) return;
    setSaving(true);
    setError(null);
    try {
      const url = fillingForm.id
        ? `/api/admin/constructor/fillings/${fillingForm.id}`
        : "/api/admin/constructor/fillings";
      const res = await fetch(url, {
        method: fillingForm.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fillingForm.name,
          category: fillingForm.category ?? "herbs",
          description: fillingForm.description ?? "",
          price: Number(fillingForm.price),
          weightGrams: Number(fillingForm.weightGrams) || 30,
          imageUrl: fillingForm.imageUrl || "/images/herbs-mix.jpg",
          isActive: fillingForm.isActive ?? true,
          sortOrder: Number(fillingForm.sortOrder) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка сохранения");
      await reload();
      setFillingForm(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка");
    } finally {
      setSaving(false);
    }
  };

  const deleteBase = async (b: BuilderBase) => {
    if (!window.confirm(`Удалить основу «${b.name}»?`)) return;
    const res = await fetch(`/api/admin/constructor/bases/${b.id}`, {
      method: "DELETE",
    });
    if (res.ok) setBases((prev) => prev.filter((x) => x.id !== b.id));
  };

  const deleteFilling = async (f: BuilderFilling) => {
    if (!window.confirm(`Удалить наполнитель «${f.name}»?`)) return;
    const res = await fetch(`/api/admin/constructor/fillings/${f.id}`, {
      method: "DELETE",
    });
    if (res.ok) setFillings((prev) => prev.filter((x) => x.id !== f.id));
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-[#D6C2A1]/60 bg-white p-1">
          <button
            type="button"
            onClick={() => setTab("bases")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              tab === "bases" ? "bg-[#1F2E26] text-white" : "text-[#1F2E26]"
            }`}
          >
            Основы ({bases.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("fillings")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              tab === "fillings" ? "bg-[#1F2E26] text-white" : "text-[#1F2E26]"
            }`}
          >
            Наполнители ({fillings.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setError(null);
            if (tab === "bases") {
              setBaseForm({
                name: "",
                description: "",
                birdSize: "medium",
                dimensions: "",
                price: 690,
                maxFillings: 6,
                imageUrl: "/images/foraging-box.jpg",
                isActive: true,
                sortOrder: bases.length + 1,
              });
            } else {
              setFillingForm({
                name: "",
                category: "herbs",
                description: "",
                price: 150,
                weightGrams: 30,
                imageUrl: "/images/herbs-mix.jpg",
                isActive: true,
                sortOrder: fillings.length + 1,
              });
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#1F2E26] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4A6B53]"
        >
          <Plus className="h-4 w-4" />
          {tab === "bases" ? "Добавить основу" : "Добавить наполнитель"}
        </button>
      </div>

      {tab === "bases" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {bases.map((b) => (
            <div
              key={b.id}
              className="flex gap-4 rounded-2xl border border-[#D6C2A1]/40 bg-white p-4"
            >
              <div className="h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-[#F2EDE4]">
                <SafeImage
                  src={b.imageUrl}
                  alt={b.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#1F2E26]">
                      {b.name}
                    </h3>
                    <p className="text-xs text-[#5A655E]">
                      {BIRD_SIZE_LABELS[b.birdSize] ?? b.birdSize} · {b.dimensions} · до{" "}
                      {b.maxFillings} порц.
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      b.isActive
                        ? "bg-[#4A6B53]/12 text-[#2E4A36]"
                        : "bg-stone-200 text-stone-600"
                    }`}
                  >
                    {b.isActive ? "Активна" : "Скрыта"}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs text-[#5A655E]">
                  {b.description}
                </p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-sm font-semibold tabular-nums">
                    {formatPrice(b.price)}
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setBaseForm(b);
                      }}
                      className="rounded-lg p-1.5 text-[#5A655E] hover:bg-[#F2EDE4]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteBase(b)}
                      className="rounded-lg p-1.5 text-[#5A655E] hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {fillings.map((f) => (
            <div
              key={f.id}
              className="flex gap-3 rounded-2xl border border-[#D6C2A1]/40 bg-white p-3.5"
            >
              <div className="h-18 w-18 shrink-0 overflow-hidden rounded-xl bg-[#F2EDE4]">
                <SafeImage
                  src={f.imageUrl}
                  alt={f.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-1">
                  <h3 className="text-sm font-semibold leading-snug text-[#1F2E26]">
                    {f.name}
                  </h3>
                  {!f.isActive && (
                    <span className="rounded bg-stone-200 px-1.5 py-0.5 text-[10px] text-stone-600">
                      Скрыт
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#4A6B53]">
                  {FILLING_CATEGORY_LABELS[f.category] ?? f.category}
                </p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs font-semibold tabular-nums">
                    {formatPrice(f.price)} · {formatWeight(f.weightGrams)}
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setFillingForm(f);
                      }}
                      className="rounded-lg p-1 text-[#5A655E] hover:bg-[#F2EDE4]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteFilling(f)}
                      className="rounded-lg p-1 text-[#5A655E] hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Base Modal */}
      {baseForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2E26]/50 p-4">
          <form
            onSubmit={saveBase}
            className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-2xl font-semibold">
                {baseForm.id ? "Редактировать основу" : "Новая основа"}
              </h3>
              <button
                type="button"
                onClick={() => setBaseForm(null)}
                className="rounded-full p-1.5 hover:bg-[#F2EDE4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-[#5A655E]">Название *</label>
                <input
                  required
                  value={baseForm.name ?? ""}
                  onChange={(e) => setBaseForm({ ...baseForm, name: e.target.value })}
                  className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#5A655E]">Размер птицы</label>
                <select
                  value={baseForm.birdSize ?? "all"}
                  onChange={(e) =>
                    setBaseForm({ ...baseForm, birdSize: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3 py-2 text-sm"
                >
                  {Object.entries(BIRD_SIZE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#5A655E]">Габариты</label>
                <input
                  value={baseForm.dimensions ?? ""}
                  onChange={(e) =>
                    setBaseForm({ ...baseForm, dimensions: e.target.value })
                  }
                  placeholder="25 × 18 × 5 см"
                  className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#5A655E]">Цена, ₽ *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={baseForm.price ?? ""}
                  onChange={(e) =>
                    setBaseForm({ ...baseForm, price: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#5A655E]">
                  Макс. порций
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={baseForm.maxFillings ?? 6}
                  onChange={(e) =>
                    setBaseForm({ ...baseForm, maxFillings: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-[#5A655E]">Описание</label>
                <textarea
                  rows={2}
                  value={baseForm.description ?? ""}
                  onChange={(e) =>
                    setBaseForm({ ...baseForm, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <SingleImagePicker
                  label="Фото"
                  value={baseForm.imageUrl || "/images/foraging-box.jpg"}
                  onChange={(imageUrl) => setBaseForm({ ...baseForm, imageUrl })}
                />
              </div>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input
                  type="checkbox"
                  checked={baseForm.isActive ?? true}
                  onChange={(e) =>
                    setBaseForm({ ...baseForm, isActive: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#4A6B53]"
                />
                Активна в конструкторе
              </label>
            </div>
            {error && <p className="mt-3 text-xs text-red-600">{error}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBaseForm(null)}
                className="rounded-full border border-[#D6C2A1] px-4 py-2 text-xs font-semibold"
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1F2E26] px-5 py-2 text-xs font-semibold text-white"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Сохранить
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filling Modal */}
      {fillingForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2E26]/50 p-4">
          <form
            onSubmit={saveFilling}
            className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-2xl font-semibold">
                {fillingForm.id ? "Редактировать наполнитель" : "Новый наполнитель"}
              </h3>
              <button
                type="button"
                onClick={() => setFillingForm(null)}
                className="rounded-full p-1.5 hover:bg-[#F2EDE4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-[#5A655E]">Название *</label>
                <input
                  required
                  value={fillingForm.name ?? ""}
                  onChange={(e) =>
                    setFillingForm({ ...fillingForm, name: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-[#5A655E]">Группа</label>
                <select
                  value={fillingForm.category ?? "herbs"}
                  onChange={(e) =>
                    setFillingForm({ ...fillingForm, category: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3 py-2 text-sm"
                >
                  {Object.entries(FILLING_CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#5A655E]">Цена, ₽ *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={fillingForm.price ?? ""}
                  onChange={(e) =>
                    setFillingForm({ ...fillingForm, price: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#5A655E]">Вес, г *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={fillingForm.weightGrams ?? 30}
                  onChange={(e) =>
                    setFillingForm({
                      ...fillingForm,
                      weightGrams: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-[#5A655E]">Описание</label>
                <textarea
                  rows={2}
                  value={fillingForm.description ?? ""}
                  onChange={(e) =>
                    setFillingForm({ ...fillingForm, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <SingleImagePicker
                  label="Фото"
                  value={fillingForm.imageUrl || "/images/herbs-mix.jpg"}
                  onChange={(imageUrl) =>
                    setFillingForm({ ...fillingForm, imageUrl })
                  }
                />
              </div>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input
                  type="checkbox"
                  checked={fillingForm.isActive ?? true}
                  onChange={(e) =>
                    setFillingForm({ ...fillingForm, isActive: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#4A6B53]"
                />
                Активен в конструкторе
              </label>
            </div>
            {error && <p className="mt-3 text-xs text-red-600">{error}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFillingForm(null)}
                className="rounded-full border border-[#D6C2A1] px-4 py-2 text-xs font-semibold"
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1F2E26] px-5 py-2 text-xs font-semibold text-white"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Сохранить
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
