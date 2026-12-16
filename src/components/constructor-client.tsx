"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  RotateCcw,
  Leaf,
  Loader2,
  Scale,
  ArrowRight,
} from "lucide-react";
import type { BuilderBase, BuilderFilling } from "@/db/schema";
import {
  BIRD_SIZE_LABELS,
  FILLING_CATEGORY_LABELS,
  formatPrice,
  formatWeight,
  pluralizeRu,
} from "@/lib/format";
import { useCartStore } from "@/lib/cart-store";
import { SafeImage } from "./safe-image";
import { StudioSectionRule } from "./studio-section-rule";

const CATEGORY_ORDER = ["herbs", "wood", "cones", "treats", "texture"];

const PRESETS = [
  {
    kind: "gentle",
    name: "Нежный микс",
    description: "Лёгкие текстуры, травы и цветы для знакомства с копошилкой.",
    accent: "from-[#e5ead2] to-[#f6f3eb]",
    slugs: ["shchepa-lipa", "romashka-aptechnaya", "kalendula-lepestki", "kraft-struzhka", "lyufa-lomtiki"],
  },
  {
    kind: "forest",
    name: "Лесной",
    description: "Шишки, древесина и кора для увлекательного поиска.",
    accent: "from-[#e6dcc8] to-[#f6f3eb]",
    slugs: ["shchepa-lipa", "kora-probkovaya", "spily-yabloni", "shishki-sosna-mini", "shishki-olha", "sbor-lugovoy"],
  },
  {
    kind: "berry",
    name: "Ягодный",
    description: "Травы, сушёные ягоды и фруктовые нотки в одном наборе.",
    accent: "from-[#eedbd1] to-[#f6f3eb]",
    slugs: ["sbor-lugovoy", "shipovnik-yagody", "yabloko-koltsa", "kalendula-lepestki", "kraft-struzhka", "shishki-olha"],
  },
] as const;

export function ConstructorClient({
  bases,
  fillings,
}: {
  bases: BuilderBase[];
  fillings: BuilderFilling[];
}) {
  const addCustomBox = useCartStore((s) => s.addCustomBox);

  const [selectedBaseId, setSelectedBaseId] = useState<number>(
    bases[1]?.id ?? bases[0]?.id ?? 0
  );
  const [quantities, setQuantities] = useState<Record<number, number>>(() => {
    // Pre-select 2 starter fillings so the live box feels immediately rewarding
    const initial: Record<number, number> = {};
    if (fillings[0]) initial[fillings[0].id] = 1;
    const wood = fillings.find((f) => f.category === "wood");
    if (wood) initial[wood.id] = 1;
    return initial;
  });
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [birdName, setBirdName] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  const selectedBase = useMemo(
    () => bases.find((b) => b.id === selectedBaseId) ?? bases[0] ?? null,
    [bases, selectedBaseId]
  );

  const selectedFillings = useMemo(
    () =>
      fillings
        .filter((f) => (quantities[f.id] ?? 0) > 0)
        .map((f) => ({ ...f, quantity: quantities[f.id] })),
    [fillings, quantities]
  );

  const totalUnits = useMemo(
    () => selectedFillings.reduce((sum, f) => sum + f.quantity, 0),
    [selectedFillings]
  );

  const totalWeight = useMemo(
    () => selectedFillings.reduce((sum, f) => sum + f.weightGrams * f.quantity, 0),
    [selectedFillings]
  );

  const fillingsPrice = useMemo(
    () => selectedFillings.reduce((sum, f) => sum + f.price * f.quantity, 0),
    [selectedFillings]
  );

  const totalPrice = (selectedBase?.price ?? 0) + fillingsPrice;
  const maxFillings = selectedBase?.maxFillings ?? 6;
  const fillPercent = Math.min(100, Math.round((totalUnits / Math.max(1, maxFillings)) * 100));

  const groupedCategories = useMemo(() => {
    const present = new Set(fillings.map((f) => f.category));
    return CATEGORY_ORDER.filter((c) => present.has(c));
  }, [fillings]);

  const visibleFillings = useMemo(
    () =>
      activeCategory === "all"
        ? fillings
        : fillings.filter((f) => f.category === activeCategory),
    [fillings, activeCategory]
  );

  const handleSelectBase = (base: BuilderBase) => {
    setSelectedBaseId(base.id);
    setError(null);
    // Trim quantities if new base has smaller capacity
    if (totalUnits > base.maxFillings) {
      let remaining = base.maxFillings;
      const next: Record<number, number> = {};
      for (const f of fillings) {
        const q = quantities[f.id] ?? 0;
        if (q > 0 && remaining > 0) {
          const take = Math.min(q, remaining);
          next[f.id] = take;
          remaining -= take;
        }
      }
      setQuantities(next);
    }
  };

  const changeQty = (fillingId: number, delta: number) => {
    setError(null);
    setQuantities((prev) => {
      const current = prev[fillingId] ?? 0;
      const nextVal = current + delta;
      if (nextVal <= 0) {
        const copy = { ...prev };
        delete copy[fillingId];
        return copy;
      }
      if (nextVal > 4) return prev;
      if (delta > 0 && totalUnits >= maxFillings) return prev;
      return { ...prev, [fillingId]: nextVal };
    });
  };

  const handlePreset = (kind: "gentle" | "forest" | "berry") => {
    if (!selectedBase) return;
    const preset = PRESETS.find((item) => item.kind === kind);
    if (!preset) return;
    const next: Record<number, number> = {};
    let used = 0;
    for (const slug of preset.slugs) {
      if (used >= selectedBase.maxFillings) break;
      const filling = fillings.find((item) => item.slug === slug);
      if (filling) {
        next[filling.id] = 1;
        used += 1;
      }
    }
    setQuantities(next);
    setError(null);
  };

  const handleAddToCart = async () => {
    if (!selectedBase) return;
    if (selectedFillings.length === 0) {
      setError("Добавьте хотя бы один наполнитель в копошилку");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      // Server-verified quote to guarantee price consistency
      const res = await fetch("/api/constructor/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseId: selectedBase.id,
          fillings: selectedFillings.map((f) => ({ id: f.id, quantity: f.quantity })),
          birdName: birdName.trim() || undefined,
          note: note.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка расчёта");

      const title = data.config.birdName
        ? `Копошилка для ${data.config.birdName}`
        : `Собранная копошилка (${selectedBase.name})`;

      addCustomBox({
        title,
        unitPrice: data.unitPrice,
        imageUrl: selectedBase.imageUrl,
        config: data.config,
      });
      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось добавить в корзину");
    } finally {
      setSubmitting(false);
    }
  };

  if (bases.length === 0) {
    return (
      <div className="studio-container mb-16 rounded-3xl border border-[#e8dfcc] bg-[#fffcf6] p-12 text-center">
        <p className="font-display text-3xl text-[#183d33]">Основы для конструктора временно не настроены</p>
        <p className="mt-2 text-sm text-[#656a5e]">Загляните в раздел готовых копошилок в каталоге или зайдите чуть позже.</p>
      </div>
    );
  }

  return (
    <>
      <section id="recipes" className="scroll-mt-24 border-t border-[#183d33]/10 bg-[#fffcf6] py-16 lg:py-20">
        <div className="studio-container">
          <StudioSectionRule left="01 / Готовые сочетания" right="Можно изменить любой ингредиент" className="mb-10" />
          <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="studio-eyebrow">Три готовых варианта</p><h2 className="font-display mt-2 text-3xl leading-tight text-[#183d33] sm:text-4xl">Начните с рецепта — дальше меняйте всё</h2></div><p className="max-w-sm text-xs leading-relaxed text-[#656a5e]">Нажмите на карточку, чтобы загрузить сочетание в конструктор. Основу и наполнение можно изменить.</p></div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {PRESETS.map((preset) => {
              const presetFillings = preset.slugs.flatMap((slug) => {
                const item = fillings.find((filling) => filling.slug === slug);
                return item ? [item] : [];
              }).slice(0, selectedBase?.maxFillings ?? 0);
              const price = (selectedBase?.price ?? 0) + presetFillings.reduce((sum, filling) => sum + filling.price, 0);
              const weight = presetFillings.reduce((sum, filling) => sum + filling.weightGrams, 0);
              const active = presetFillings.length > 0 && selectedFillings.length === presetFillings.length && selectedFillings.every((filling) => filling.quantity === 1 && presetFillings.some((item) => item.id === filling.id));
              return <button key={preset.kind} type="button" disabled={presetFillings.length === 0} onClick={() => { handlePreset(preset.kind); document.getElementById("builder")?.scrollIntoView({ behavior: "smooth" }); }} className={`group relative flex flex-col overflow-hidden rounded-[1.5rem] border bg-gradient-to-br ${preset.accent} p-5 text-left transition hover:-translate-y-1 hover:shadow-[0_24px_60px_-40px_rgba(22,55,43,.8)] disabled:cursor-not-allowed disabled:opacity-50 ${active ? "border-[#183d33]" : "border-[#e8dfcc]"}`}><span className="flex items-center justify-between gap-2"><span className="rounded-full bg-[#fffcf6]/80 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-[#183d33]/70">{weight > 0 ? formatWeight(weight) : "Нет наполнения"}</span><span className="rounded-full bg-[#fffcf6]/80 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-[#183d33]/70">Готовый вариант</span></span><span className="font-display mt-4 text-2xl leading-tight text-[#183d33]">{preset.name}</span><span className="mt-2 text-xs leading-relaxed text-[#656a5e]">{preset.description}</span><span className="mt-4 flex flex-wrap gap-1.5">{presetFillings.slice(0, 5).map((filling) => <span key={filling.id} className="rounded-full border border-[#e8dfcc] bg-[#fffcf6]/70 px-2 py-0.5 text-[10px] text-[#183d33]/70">{filling.name}</span>)}</span><span className="mt-auto flex w-full items-center justify-between border-t border-[#d3c4aa]/60 pt-4 text-sm"><span className="font-semibold text-[#183d33]">{formatPrice(price)}</span><span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#b85336]">{active ? <><Check className="h-3.5 w-3.5" />Выбрано</> : <>Выбрать <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" /></>}</span></span></button>;
            })}
          </div>
        </div>
      </section>
      <section id="builder" className="scroll-mt-24 border-t border-[#183d33]/10 bg-[#e9ece3] py-16 lg:py-20">
        <div className="studio-container">
          <StudioSectionRule left="02 / Ваш рецепт" right="Соберите свою копошилку" className="mb-10" />
          <div className="grid gap-8 lg:grid-cols-12">
      {/* Left: Builder steps */}
      <div className="space-y-10 lg:col-span-8">
        {/* Step 1: Base */}
        <section>
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B86B43]">
                Шаг 1 из 3
              </span>
              <h2 className="font-display text-3xl font-semibold text-[#1F2E26]">
                Выберите основу копошилки
              </h2>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {bases.map((base) => {
              const active = selectedBase?.id === base.id;
              return (
                <button
                  key={base.id}
                  type="button"
                  onClick={() => handleSelectBase(base)}
                  className={`group flex flex-col overflow-hidden rounded-2xl border-2 bg-white text-left transition-all ${
                    active
                      ? "border-[#1F2E26] shadow-[0_12px_30px_rgba(31,46,38,0.1)]"
                      : "border-[#D6C2A1]/40 hover:border-[#D6C2A1]"
                  }`}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F2EDE4]">
                    <SafeImage
                      src={base.imageUrl}
                      alt={base.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium text-[#1F2E26] backdrop-blur-xs">
                      {BIRD_SIZE_LABELS[base.birdSize] ?? base.birdSize}
                    </span>
                    {active && (
                      <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#1F2E26] text-white">
                        <Check className="h-4 w-4" />
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-xl font-semibold text-[#1F2E26]">
                        {base.name}
                      </h3>
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-[#1F2E26]">
                        {formatPrice(base.price)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#5A655E]">
                      {base.description}
                    </p>
                    <div className="mt-3 flex items-center gap-3 text-[11px] font-medium text-[#4A6B53]">
                      <span>{base.dimensions}</span>
                      <span>·</span>
                      <span>до {base.maxFillings} порций</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Step 2: Fillings */}
        <section>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B86B43]">
                Шаг 2 из 3
              </span>
              <h2 className="font-display text-3xl font-semibold text-[#1F2E26]">
                Подберите наполнение
              </h2>
              <p className="mt-1 text-sm text-[#5A655E]">
                Можно добавить до {maxFillings}{" "}
                {pluralizeRu(maxFillings, "порции", "порций", "порций")} (до 4 одного вида).
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => handlePreset("gentle")}
                className="rounded-full border border-[#D6C2A1] bg-white px-3 py-1.5 text-xs font-medium text-[#1F2E26] hover:bg-[#F2EDE4]"
              >
                Нежный микс
              </button>
              <button
                type="button"
                onClick={() => handlePreset("forest")}
                className="rounded-full border border-[#D6C2A1] bg-white px-3 py-1.5 text-xs font-medium text-[#1F2E26] hover:bg-[#F2EDE4]"
              >
                Лесной
              </button>
              <button
                type="button"
                onClick={() => handlePreset("berry")}
                className="rounded-full border border-[#D6C2A1] bg-white px-3 py-1.5 text-xs font-medium text-[#1F2E26] hover:bg-[#F2EDE4]"
              >
                Ягодный
              </button>
            </div>
          </div>

          {/* Category pills */}
          <div className="mb-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                activeCategory === "all"
                  ? "bg-[#1F2E26] text-white"
                  : "bg-[#F2EDE4] text-[#1F2E26] hover:bg-[#E7DCC8]"
              }`}
            >
              Все ({fillings.length})
            </button>
            {groupedCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  activeCategory === cat
                    ? "bg-[#1F2E26] text-white"
                    : "bg-[#F2EDE4] text-[#1F2E26] hover:bg-[#E7DCC8]"
                }`}
              >
                {FILLING_CATEGORY_LABELS[cat] ?? cat}
              </button>
            ))}
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {visibleFillings.map((filling) => {
              const qty = quantities[filling.id] ?? 0;
              const atCap = totalUnits >= maxFillings;
              return (
                <div
                  key={filling.id}
                  className={`flex gap-3.5 rounded-2xl border bg-white p-3.5 transition ${
                    qty > 0
                      ? "border-[#4A6B53] bg-[#4A6B53]/[0.03]"
                      : "border-[#D6C2A1]/40"
                  }`}
                >
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F2EDE4]">
                    <SafeImage
                      src={filling.imageUrl}
                      alt={filling.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <h3 className="text-sm font-semibold leading-snug text-[#1F2E26]">
                      {filling.name}
                    </h3>
                    <p className="mt-0.5 line-clamp-2 text-xs text-[#5A655E]">
                      {filling.description}
                    </p>
                    <div className="mt-auto flex items-center justify-between pt-2.5">
                      <span className="text-xs font-semibold tabular-nums text-[#1F2E26]">
                        +{formatPrice(filling.price)}{" "}
                        <span className="font-normal text-[#5A655E]">
                          · {formatWeight(filling.weightGrams)}
                        </span>
                      </span>

                      {qty === 0 ? (
                        <button
                          type="button"
                          disabled={atCap}
                          onClick={() => changeQty(filling.id, 1)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#1F2E26] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#4A6B53] disabled:cursor-not-allowed disabled:bg-[#F2EDE4] disabled:text-[#5A655E]"
                        >
                          <Plus className="h-3 w-3" />
                          Добавить
                        </button>
                      ) : (
                        <div className="inline-flex items-center rounded-full border border-[#4A6B53] bg-white">
                          <button
                            type="button"
                            onClick={() => changeQty(filling.id, -1)}
                            className="flex h-7 w-7 items-center justify-center rounded-full text-[#1F2E26] hover:bg-[#F2EDE4]"
                            aria-label="Убрать порцию"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-6 text-center text-xs font-bold tabular-nums text-[#2E4A36]">
                            {qty}
                          </span>
                          <button
                            type="button"
                            disabled={atCap || qty >= 4}
                            onClick={() => changeQty(filling.id, 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-full text-[#1F2E26] hover:bg-[#F2EDE4] disabled:opacity-35"
                            aria-label="Добавить порцию"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Step 3: Personalize */}
        <section className="rounded-2xl border border-[#D6C2A1]/40 bg-white p-6">
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B86B43]">
            Шаг 3 из 3 · По желанию
          </span>
          <h2 className="mt-1 font-display text-2xl font-semibold text-[#1F2E26]">
            Персонализация для вашего питомца
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                Кличка и вид попугая
              </label>
              <input
                type="text"
                maxLength={60}
                value={birdName}
                onChange={(e) => setBirdName(e.target.value)}
                placeholder="Например: корелла Лимон"
                className="w-full rounded-xl border border-[#D6C2A1]/70 bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#4A6B53] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                Пожелание мастеру
              </label>
              <input
                type="text"
                maxLength={240}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Например: положить шишки помельче"
                className="w-full rounded-xl border border-[#D6C2A1]/70 bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#4A6B53] focus:outline-none"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Right: Sticky summary */}
      <aside className="lg:col-span-4">
        <div className="sticky top-24 overflow-hidden rounded-3xl border border-[#D6C2A1]/50 bg-white shadow-[0_18px_40px_rgba(31,46,38,0.08)]">
          {selectedBase && (
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F2EDE4]">
              <SafeImage
                src={selectedBase.imageUrl}
                alt={selectedBase.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1F2E26]/75 via-[#1F2E26]/15 to-transparent" />
              <div className="absolute inset-x-4 bottom-4 text-white">
                <p className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-[#D6C2A1]">
                  <Sparkles className="h-3 w-3" />
                  Ваша копошилка
                </p>
                <h3 className="font-display text-2xl font-semibold leading-tight">
                  {birdName.trim()
                    ? `Для ${birdName.trim()}`
                    : selectedBase.name}
                </h3>
              </div>
            </div>
          )}

          <div className="p-6">
            {/* Fill meter */}
            <div className="mb-5">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-[#5A655E]">Наполненность</span>
                <span className="font-semibold tabular-nums text-[#1F2E26]">
                  {totalUnits} / {maxFillings} порций
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#F2EDE4]">
                <div
                  className="h-full rounded-full bg-[#4A6B53] transition-all duration-300"
                  style={{ width: `${fillPercent}%` }}
                />
              </div>
            </div>

            {/* Breakdown */}
            <div className="space-y-2.5 border-b border-[#D6C2A1]/40 pb-4 text-sm">
              {selectedBase && (
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-[#1F2E26]">{selectedBase.name}</p>
                    <p className="text-xs text-[#5A655E]">{selectedBase.dimensions}</p>
                  </div>
                  <span className="shrink-0 font-semibold tabular-nums text-[#1F2E26]">
                    {formatPrice(selectedBase.price)}
                  </span>
                </div>
              )}

              {selectedFillings.length === 0 ? (
                <p className="rounded-xl bg-[#FAF8F5] px-3 py-3 text-xs text-[#5A655E]">
                  Выберите хотя бы один природный ингредиент слева.
                </p>
              ) : (
                <ul className="space-y-1.5 pt-1">
                  {selectedFillings.map((f) => (
                    <li
                      key={f.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="flex items-center gap-1.5 text-[#1F2E26]/85">
                        <Leaf className="h-3 w-3 shrink-0 text-[#4A6B53]" />
                        <span>
                          {f.name}
                          {f.quantity > 1 && (
                            <strong className="ml-1 text-[#4A6B53]">
                              ×{f.quantity}
                            </strong>
                          )}
                        </span>
                      </span>
                      <span className="shrink-0 tabular-nums text-[#5A655E]">
                        {formatPrice(f.price * f.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-[#5A655E]">
              <span className="inline-flex items-center gap-1.5">
                <Scale className="h-3.5 w-3.5" />
                Вес наполнения
              </span>
              <span className="font-semibold tabular-nums text-[#1F2E26]">
                {totalWeight > 0 ? formatWeight(totalWeight) : "—"}
              </span>
            </div>

            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-sm font-medium text-[#5A655E]">Итого</span>
              <span className="font-display text-4xl font-semibold tabular-nums text-[#1F2E26]">
                {formatPrice(totalPrice)}
              </span>
            </div>

            {error && (
              <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </p>
            )}

            <button
              type="button"
              disabled={submitting || selectedFillings.length === 0}
              onClick={handleAddToCart}
              className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold transition ${
                added
                  ? "bg-[#4A6B53] text-white"
                  : "bg-[#1F2E26] text-[#FAF8F5] hover:bg-[#4A6B53] disabled:cursor-not-allowed disabled:bg-[#F2EDE4] disabled:text-[#5A655E]"
              }`}
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : added ? (
                <Check className="h-4 w-4" />
              ) : (
                <ShoppingBag className="h-4 w-4" />
              )}
              {added ? "Добавлено в корзину" : "Добавить в корзину"}
            </button>

            {selectedFillings.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setQuantities({});
                  setError(null);
                }}
                className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-xs font-medium text-[#5A655E] transition hover:text-[#1F2E26]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Очистить наполнение
              </button>
            )}
          </div>
        </div>
      </aside>
          </div>
        </div>
      </section>
    </>
  );
}
