import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, ChevronDown, Feather, Leaf, Scissors, ShieldCheck, Sparkles } from "lucide-react";
import { getProductBySlug } from "@/lib/catalog";
import { BIRD_SIZE_EXAMPLES, BIRD_SIZE_LABELS, formatPrice, formatWeight, pluralizeRu } from "@/lib/format";
import { RatingStars } from "@/components/rating-stars";
import { AddToCartPanel, ProductGallery, ProductReviewsSection } from "@/components/product-detail-client";
import { ProductCard } from "@/components/product-card";
import { StudioSectionRule } from "@/components/studio-section-rule";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProductBySlug(slug);
  return data ? { title: data.product.name, description: data.product.shortDescription || data.product.description.slice(0, 160) } : { title: "Товар не найден" };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getProductBySlug(slug);
  if (!data) notFound();
  const { product, reviews, related } = data;
  const discount = product.oldPrice && product.oldPrice > product.price ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;

  return (
    <div>
      <div className="border-b border-[#183d33]/15 bg-[#e8ede4]">
        <div className="studio-container pt-7"><nav aria-label="Хлебные крошки" className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-[#656a5e]"><Link href="/" className="hover:text-[#183d33]">Главная</Link><span>/</span><Link href="/catalog" className="hover:text-[#183d33]">Каталог</Link>{product.categorySlug && <><span>/</span><Link href={`/catalog?category=${encodeURIComponent(product.categorySlug)}`} className="hover:text-[#183d33]">{product.categoryName}</Link></>}<span>/</span><span className="text-[#183d33]">{product.name}</span></nav></div>
        <section className="studio-container grid gap-10 py-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 lg:py-16">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <ProductGallery images={product.images} name={product.name} badge={product.badge} discount={discount} />
            <div className="mt-4 grid grid-cols-3 gap-2.5">{[{ icon: Leaf, label: "Натуральные материалы" }, { icon: Scissors, label: "Ручная сборка" }, { icon: ShieldCheck, label: "Проверка мастера" }].map(({ icon: Icon, label }) => <div key={label} className="flex flex-col items-center gap-1.5 rounded-xl border border-[#e8dfcc] bg-[#fffcf6]/60 px-2 py-3 text-center"><Icon className="h-4 w-4 text-[#667e64]" /><span className="text-[10px] leading-tight text-[#183d33]/70">{label}</span></div>)}</div>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#667e64]"><span className="rounded-full bg-[#e8dfcc]/60 px-3 py-1">{product.categoryName}</span>{product.badge && <span className="rounded-full bg-[#b85336]/10 px-3 py-1 text-[#b85336]">{product.badge}</span>}<span className={product.stock > 0 ? "text-[#667e64]" : "text-[#b85336]"}>{product.stock > 0 ? `В наличии: ${product.stock} шт.` : "Нет в наличии"}</span></div>
            <h1 className="font-display mt-4 text-[2.6rem] font-medium leading-[1.03] text-[#183d33] sm:text-5xl">{product.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-3">{product.reviewCount > 0 ? <a href="#reviews" className="flex items-center gap-2"><RatingStars rating={product.avgRating} size="md" showValue /><span className="text-xs text-[#656a5e]">{product.reviewCount} {pluralizeRu(product.reviewCount, "отзыв", "отзыва", "отзывов")}</span></a> : <a href="#reviews" className="text-xs text-[#656a5e] underline-offset-4 hover:underline">Станьте первым, кто оставит отзыв</a>}</div>
            <p className="mt-5 text-[15px] leading-relaxed text-[#23271f]/75">{product.shortDescription || product.description}</p>
            <div className="mt-6 flex flex-wrap items-baseline gap-3"><span className="font-display text-4xl text-[#183d33]">{formatPrice(product.price)}</span>{product.oldPrice && product.oldPrice > product.price && <span className="text-base text-[#656a5e]/70 line-through">{formatPrice(product.oldPrice)}</span>}</div>
            <div className="mt-5"><AddToCartPanel product={product} /></div>
            {product.features.length > 0 && <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">{product.features.map((feature, index) => <li key={`${feature}-${index}`} className="flex items-start gap-2 text-sm text-[#183d33]/80"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#667e64]" />{feature}</li>)}</ul>}
            {product.categorySlug === "koposhilki" && <Link href="/constructor" className="group mt-6 flex items-center justify-between gap-4 rounded-2xl border border-[#b85336]/25 bg-[#b85336]/[0.06] px-5 py-4 transition hover:border-[#b85336]/50"><span><span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-[#b85336]">Конструктор копошилки</span><span className="font-display mt-1 block text-lg leading-tight text-[#183d33]">Хотите другой состав? Соберите свою</span></span><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#183d33] text-[#f6f3eb] transition group-hover:bg-[#b85336]"><ArrowRight className="h-4 w-4" /></span></Link>}
            <div className="mt-7 divide-y divide-[#d3c4aa]/70 border-y border-[#d3c4aa]/70">
              {product.description && <details open className="group py-4"><summary className="font-display flex cursor-pointer list-none items-center justify-between gap-4 text-xl text-[#183d33]">Описание<ChevronDown className="h-4 w-4 text-[#667e64] transition group-open:rotate-180" /></summary><p className="whitespace-pre-line pt-3 text-sm leading-relaxed text-[#656a5e]">{product.description}</p></details>}
              {(product.materials.length > 0 || product.careInstructions) && <details className="group py-4"><summary className="font-display flex cursor-pointer list-none items-center justify-between gap-4 text-xl text-[#183d33]">Материалы и уход<ChevronDown className="h-4 w-4 text-[#667e64] transition group-open:rotate-180" /></summary><div className="space-y-4 pt-3 text-sm leading-relaxed text-[#656a5e]">{product.materials.length > 0 && <div><p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#183d33]">Состав</p><div className="mt-2 flex flex-wrap gap-1.5">{product.materials.map((material) => <Link key={material} href={`/catalog?material=${encodeURIComponent(material)}`} className="rounded-full border border-[#d3c4aa]/70 bg-[#fffcf6]/60 px-3 py-1 text-xs hover:border-[#183d33]/50">{material}</Link>)}</div></div>}{product.careInstructions && <div><p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#183d33]">Уход</p><p className="mt-1">{product.careInstructions}</p></div>}</div></details>}
              <details className="group py-4"><summary className="font-display flex cursor-pointer list-none items-center justify-between gap-4 text-xl text-[#183d33]">Размеры и для кого<ChevronDown className="h-4 w-4 text-[#667e64] transition group-open:rotate-180" /></summary><dl className="grid gap-2 pt-3 text-sm text-[#656a5e]">{product.dimensions && <div className="flex justify-between gap-4"><dt>Габариты</dt><dd className="text-right text-[#183d33]">{product.dimensions}</dd></div>}{product.weightGrams > 0 && <div className="flex justify-between gap-4"><dt>Вес</dt><dd className="text-right text-[#183d33]">{formatWeight(product.weightGrams)}</dd></div>}{product.birdSizes.length > 0 && <div><dt>Подходит для</dt><dd className="mt-1 text-[#183d33]">{product.birdSizes.map((size) => `${BIRD_SIZE_LABELS[size] ?? size}${BIRD_SIZE_EXAMPLES[size] ? ` (${BIRD_SIZE_EXAMPLES[size]})` : ""}`).join("; ")}</dd></div>}</dl></details>
            </div>
            <Link href="/about#process" className="mt-6 flex items-center justify-between gap-4 rounded-2xl bg-[#e8dfcc]/40 px-5 py-4 text-xs text-[#183d33]/80"><span className="flex items-center gap-2"><Feather className="h-4 w-4 text-[#667e64]" />Сделано с заботой о птицах</span><span className="flex items-center gap-1.5 font-semibold text-[#b85336]">О мастерской <ArrowRight className="h-3.5 w-3.5" /></span></Link>
          </div>
        </section>
      </div>
      <section id="reviews" className="scroll-mt-24 border-t border-[#183d33]/10 bg-[#fffcf6] py-16 lg:py-20"><div className="studio-container"><StudioSectionRule left="Мнения владельцев" right="Отзывы о товаре" /><div className="mb-10 mt-10 flex flex-wrap items-end justify-between gap-4"><div><p className="studio-eyebrow">Впечатления</p><h2 className="font-display mt-2 text-4xl text-[#183d33] sm:text-5xl">Отзывы о товаре</h2></div>{product.reviewCount > 0 && <div className="flex items-center gap-3 rounded-full border border-[#e8dfcc] bg-[#f6f3eb] px-5 py-2.5"><RatingStars rating={product.avgRating} size="md" showValue /><span className="text-xs text-[#656a5e]">{product.reviewCount} {pluralizeRu(product.reviewCount, "отзыв", "отзыва", "отзывов")}</span></div>}</div><ProductReviewsSection slug={product.slug} initialReviews={reviews} /></div></section>
      {related.length > 0 && <section className="border-t border-[#183d33]/10 bg-[#f1e7d8] py-16 lg:py-20"><div className="studio-container"><StudioSectionRule left="Продолжить знакомство" right="Подобрано для вас" /><div className="mb-8 mt-10 flex flex-wrap items-end justify-between gap-4"><div><p className="studio-eyebrow">Вам также может понравиться</p><h2 className="font-display mt-2 text-4xl text-[#183d33]">С этим часто берут</h2></div><Link href="/catalog" className="flex items-center gap-2 border-b border-[#183d33]/25 pb-1 text-xs font-bold uppercase tracking-[0.14em] text-[#183d33] hover:text-[#b85336]">Весь каталог <ArrowRight className="h-4 w-4" /></Link></div><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{related.map((item) => <ProductCard key={item.id} product={item} />)}</div></div></section>}
    </div>
  );
}
