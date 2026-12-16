"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X, RotateCcw } from "lucide-react";
import type { Category } from "@/db/schema";
import type { ProductWithMeta } from "@/lib/catalog";
import { BIRD_SIZE_LABELS, pluralizeRu } from "@/lib/format";
import { ProductCard } from "./product-card";
import { StudioSectionRule } from "./studio-section-rule";

interface CatalogClientProps {
  initialProducts: ProductWithMeta[];
  categories: Array<Category & { productCount: number }>;
  materials: string[];
}

const SHORT_CATEGORIES: Record<string, string> = {
  igrushki: "Игрушки",
  prisady: "Присады",
  koposhilki: "Копошилки",
  nabory: "Наборы и травы",
};

export function CatalogClient({ initialProducts, categories, materials }: CatalogClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const category = searchParams.get("category") || "";
  const birdSize = searchParams.get("birdSize") || "";
  const material = searchParams.get("material") || "";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const inStock = searchParams.get("inStock") === "1";
  const sort = searchParams.get("sort") || "featured";
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const updateFilters = (updates: Record<string, string | boolean>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === false || value === "" || (key === "sort" && value === "featured")) params.delete(key);
      else params.set(key, value === true ? "1" : value);
    }
    const query = params.toString();
    router.replace(query ? `/catalog?${query}` : "/catalog", { scroll: false });
  };

  const filtered = useMemo(() => {
    let list = [...initialProducts];
    if (category) list = list.filter((product) => product.categorySlug === category);
    if (birdSize) list = list.filter((product) => product.birdSizes.includes(birdSize));
    if (material) list = list.filter((product) => product.materials.some((item) => item.toLowerCase() === material.toLowerCase()));
    const min = minPrice ? Number(minPrice) : NaN;
    const max = maxPrice ? Number(maxPrice) : NaN;
    if (Number.isFinite(min)) list = list.filter((product) => product.price >= min);
    if (Number.isFinite(max)) list = list.filter((product) => product.price <= max);
    if (inStock) list = list.filter((product) => product.stock > 0);
    if (search.trim()) {
      const query = search.trim().toLowerCase();
      list = list.filter((product) => product.name.toLowerCase().includes(query) || product.shortDescription.toLowerCase().includes(query) || product.materials.some((item) => item.toLowerCase().includes(query)) || product.categoryName.toLowerCase().includes(query));
    }
    switch (sort) {
      case "price_asc": list.sort((a, b) => a.price - b.price); break;
      case "price_desc": list.sort((a, b) => b.price - a.price); break;
      case "rating": list.sort((a, b) => b.avgRating - a.avgRating || b.reviewCount - a.reviewCount); break;
      case "newest": list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); break;
      default: list.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || Number(b.stock > 0) - Number(a.stock > 0) || b.avgRating - a.avgRating);
    }
    return list;
  }, [initialProducts, category, birdSize, material, minPrice, maxPrice, inStock, search, sort]);

  const hasActiveFilters = Boolean(category || birdSize || material || minPrice || maxPrice || inStock || search.trim());
  const resetFilters = () => { setSearch(""); router.replace("/catalog", { scroll: false }); };
  const topCategories = categories.filter((item) => ["igrushki", "prisady", "koposhilki"].includes(item.slug));
  const activeCategory = categories.find((item) => item.slug === category);

  const filterPanel = (
    <div className="space-y-8">
      <div>
        <h3 className="mb-4 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#8c988c]">Категория</h3>
        <div className="space-y-1">
          <button type="button" onClick={() => updateFilters({ category: "" })} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] transition ${!category ? "bg-[#e6ece1] font-bold text-[#173d31]" : "text-[#638071] hover:bg-[#f1f1e9]"}`}><span>Все изделия</span><span className="text-[11px] opacity-70">{initialProducts.length}</span></button>
          {categories.map((item) => <button key={item.id} type="button" onClick={() => updateFilters({ category: category === item.slug ? "" : item.slug })} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] transition ${category === item.slug ? "bg-[#e6ece1] font-bold text-[#173d31]" : "text-[#638071] hover:bg-[#f1f1e9]"}`}><span>{SHORT_CATEGORIES[item.slug] || item.name}</span><span className="text-[11px] opacity-70">{item.productCount}</span></button>)}
        </div>
      </div>
      <div>
        <h3 className="mb-4 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#8c988c]">Материал</h3>
        <div className="flex flex-wrap gap-1.5">{materials.map((item) => {
          const count = initialProducts.filter((product) => product.materials.some((value) => value.toLowerCase() === item.toLowerCase())).length;
          const active = material === item;
          return <button key={item} type="button" onClick={() => updateFilters({ material: active ? "" : item })} className={`rounded-full border px-2.5 py-1.5 text-[10px] transition ${active ? "border-[#173d31] bg-[#173d31] text-white" : "border-[#e7dfd0] bg-[#fdfbf5] text-[#789184] hover:border-[#afc3ad]"}`}>{item} <span className="opacity-70">{count}</span></button>;
        })}</div>
      </div>
      <div>
        <h3 className="mb-4 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#8c988c]">Размер птицы</h3>
        <div className="flex flex-wrap gap-1.5">{(["small", "medium", "large"] as const).map((size) => <button key={size} type="button" onClick={() => updateFilters({ birdSize: birdSize === size ? "" : size })} className={`rounded-full border px-3 py-1.5 text-[11px] transition ${birdSize === size ? "border-[#173d31] bg-[#173d31] text-white" : "border-[#e7dfd0] bg-[#fdfbf5] text-[#789184] hover:border-[#afc3ad]"}`}>{BIRD_SIZE_LABELS[size]}</button>)}</div>
      </div>
      <div>
        <h3 className="mb-4 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#8c988c]">Цена, ₽</h3>
        <div className="grid grid-cols-2 gap-2"><input type="number" min={0} aria-label="Цена от" placeholder="от" value={minPrice} onChange={(event) => updateFilters({ minPrice: event.target.value })} className="w-full rounded-xl border border-[#e7dfd0] bg-[#fdfbf5] px-3 py-2.5 text-xs text-[#173d31] focus:border-[#829782] focus:outline-none" /><input type="number" min={0} aria-label="Цена до" placeholder="до" value={maxPrice} onChange={(event) => updateFilters({ maxPrice: event.target.value })} className="w-full rounded-xl border border-[#e7dfd0] bg-[#fdfbf5] px-3 py-2.5 text-xs text-[#173d31] focus:border-[#829782] focus:outline-none" /></div>
      </div>
      <label className="flex cursor-pointer items-center gap-2.5 text-[12px] text-[#638071]"><input type="checkbox" checked={inStock} onChange={(event) => updateFilters({ inStock: event.target.checked })} className="h-4 w-4 accent-[#173d31]" /> Только в наличии</label>
      {hasActiveFilters && <button type="button" onClick={resetFilters} className="inline-flex items-center gap-2 text-[11px] font-bold text-[#b45a43] hover:text-[#173d31]"><RotateCcw className="h-3.5 w-3.5" /> Сбросить фильтры</button>}
    </div>
  );

  return (
    <div>
      <section className="border-b border-[#183d33]/15 bg-[#e8ede4] py-12 lg:py-20">
        <div className="studio-container">
          <div className="mb-8 flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#656a5e]"><Link href="/" className="hover:text-[#183d33]">Главная</Link><span>/</span>{activeCategory ? <><Link href="/catalog" className="hover:text-[#183d33]">Каталог</Link><span>/</span><span className="text-[#183d33]">{SHORT_CATEGORIES[activeCategory.slug] || activeCategory.name}</span></> : <span className="text-[#183d33]">Каталог</span>}</div>
          <StudioSectionRule left="Каталог / Коллекции" right="Выбирайте с заботой" />
          <div className="mt-9 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div><h1 className="font-display text-5xl font-medium leading-[1.02] text-[#183d33] sm:text-6xl">{activeCategory ? (SHORT_CATEGORIES[activeCategory.slug] || activeCategory.name) : "Каталог мастерской"}</h1><p className="mt-4 max-w-[545px] text-[15px] leading-relaxed text-[#656a5e]">{activeCategory ? activeCategory.description : "Игрушки, присады и копошилки из натуральных материалов. Всё собрано вручную в Крыму — с заботой о ваших птицах."}</p></div>
            <div className="flex flex-wrap gap-2"><button type="button" onClick={() => updateFilters({ category: "" })} className={`rounded-full border px-4 py-2 text-[10px] font-extrabold uppercase tracking-[0.08em] ${!category ? "border-[#173d31] bg-[#173d31] text-white" : "border-[#e9e2d4] bg-[#f9f7ee] text-[#5c796a]"}`}>Всё</button>{topCategories.map((item) => <button key={item.id} type="button" onClick={() => updateFilters({ category: item.slug })} className={`rounded-full border px-4 py-2 text-[10px] font-extrabold uppercase tracking-[0.08em] ${category === item.slug ? "border-[#173d31] bg-[#173d31] text-white" : "border-[#e9e2d4] bg-[#f9f7ee] text-[#5c796a] hover:border-[#b8cbb7]"}`}>{SHORT_CATEGORIES[item.slug] || item.name}</button>)}</div>
          </div>
        </div>
      </section>
      <section className="bg-[#fffcf6] py-16 lg:py-20">
        <div className="studio-container">
          <StudioSectionRule left="Подобрать своё" right="Натурально и без лишнего" />
          <div className="mt-9 grid gap-9 lg:grid-cols-12 lg:gap-12">
            <aside className="hidden lg:col-span-3 lg:block"><div className="sticky top-28 pr-3">{filterPanel}</div></aside>
            <div className="lg:col-span-9">
              <div className="mb-7 flex flex-wrap items-center justify-between gap-3 border-b border-[#e8e3d8] pb-5">
                <p className="text-[12px] text-[#879187]"><strong className="text-[#365d4d]">{filtered.length}</strong> {pluralizeRu(filtered.length, "товар", "товара", "товаров")}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#91a395]" /><input id="catalog-search" type="search" aria-label="Поиск по каталогу" placeholder="Поиск по каталогу" value={search} onChange={(event) => { setSearch(event.target.value); updateFilters({ q: event.target.value }); }} className="w-[170px] rounded-full border border-[#e9e2d4] bg-[#fdfbf5] py-2.5 pl-9 pr-3 text-[11px] text-[#173d31] placeholder:text-[#a2aea3] focus:border-[#829782] focus:outline-none sm:w-[210px]" /></div>
                  <button type="button" onClick={() => setMobileFiltersOpen(true)} className="inline-flex items-center gap-1.5 rounded-full border border-[#e9e2d4] bg-[#fdfbf5] px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#557465] lg:hidden"><SlidersHorizontal className="h-3.5 w-3.5" />Фильтры</button>
                  <select value={sort} onChange={(event) => updateFilters({ sort: event.target.value })} aria-label="Сортировка" className="rounded-full border border-[#e9e2d4] bg-[#fdfbf5] px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.06em] text-[#557465] focus:border-[#829782] focus:outline-none"><option value="featured">Популярные</option><option value="price_asc">Сначала дешевле</option><option value="price_desc">Сначала дороже</option><option value="rating">По рейтингу</option><option value="newest">Новинки</option></select>
                </div>
              </div>
              {filtered.length === 0 ? <div className="rounded-[24px] border border-[#eae5d9] bg-[#f8f6ef] px-6 py-16 text-center"><p className="font-display text-3xl text-[#173d31]">Ничего не нашлось</p><p className="mt-2 text-sm text-[#879187]">Попробуйте изменить фильтры или поиск.</p><button type="button" onClick={resetFilters} className="studio-button mt-6">Показать все товары</button></div> : <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{filtered.map((product) => <ProductCard key={product.id} product={product} />)}</div>}
            </div>
          </div>
        </div>
      </section>
      {mobileFiltersOpen && <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Фильтры каталога"><button type="button" onClick={() => setMobileFiltersOpen(false)} className="fixed inset-0 bg-[#102e25]/45" aria-label="Закрыть фильтры" /><div className="relative z-10 h-full w-full max-w-sm overflow-y-auto bg-[#fcfaf4] p-6 shadow-2xl"><div className="mb-7 flex items-center justify-between"><h2 className="font-display text-3xl text-[#173d31]">Фильтры</h2><button type="button" onClick={() => setMobileFiltersOpen(false)} aria-label="Закрыть" className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e7dfd0]"><X className="h-4 w-4" /></button></div>{filterPanel}<button type="button" onClick={() => setMobileFiltersOpen(false)} className="studio-button mt-8 w-full">Показать ({filtered.length})</button></div></div>}
    </div>
  );
}
