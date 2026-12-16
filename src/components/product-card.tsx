"use client";

import Link from "next/link";
import { ArrowUpRight, Check, ShoppingCart } from "lucide-react";
import { useState } from "react";
import type { ProductWithMeta } from "@/lib/catalog";
import { BIRD_SIZE_LABELS, formatPrice } from "@/lib/format";
import { useCartStore } from "@/lib/cart-store";
import { SafeImage } from "./safe-image";
import { RatingStars } from "./rating-stars";

export function ProductCard({ product }: { product: ProductWithMeta }) {
  const addProduct = useCartStore((state) => state.addProduct);
  const [justAdded, setJustAdded] = useState(false);
  const outOfStock = product.stock <= 0;
  const cover = product.images[0] || "/images/foraging-box.jpg";
  const discount = product.oldPrice && product.oldPrice > product.price ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;

  const handleAdd = () => {
    if (outOfStock) return;
    addProduct({ id: product.id, slug: product.slug, name: product.name, price: product.price, stock: product.stock, imageUrl: cover, categoryName: product.categoryName, quantity: 1 });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[20px] border-2 border-[#173d32] bg-[#fffdf8] shadow-[0_4px_0_rgba(11,42,33,.13)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_8px_0_rgba(11,42,33,.16)]">
      <div className="relative bg-[#e8dfcc]">
        <Link href={`/product/${product.slug}`} aria-label={product.name} className="relative block aspect-[4/5] overflow-hidden">
          <SafeImage src={cover} alt={product.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b2a21]/25 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
        </Link>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {product.badge && <span className="rounded-full border border-[#173d32]/30 bg-[#fffdf8]/95 px-3 py-1 text-[9px] font-extrabold uppercase tracking-[.14em] text-[#173d32] shadow-sm">{product.badge}</span>}
          {discount > 0 && <span className="rounded-full bg-[#a94d32] px-3 py-1 text-[9px] font-extrabold uppercase tracking-[.14em] text-white shadow-sm">−{discount}%</span>}
          {outOfStock && <span className="rounded-full bg-[#0b2a21]/85 px-3 py-1 text-[9px] font-extrabold uppercase tracking-[.14em] text-[#fffdf8]">Нет в наличии</span>}
        </div>
        {!outOfStock && <button type="button" onClick={handleAdd} aria-label={`Добавить «${product.name}» в корзину`} className="absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full border-2 border-[#fffdf8] bg-[#173d32] text-[#fffdf8] shadow-lg transition hover:scale-105 hover:bg-[#a94d32] sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:focus:translate-y-0 sm:focus:opacity-100">{justAdded ? <Check className="h-5 w-5" /> : <ShoppingCart className="h-5 w-5" strokeWidth={1.8} />}</button>}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[.14em] text-[#5c7b68]"><span>{product.categoryName}</span>{product.birdSizes.length > 0 && <><span className="h-1 w-1 rounded-full bg-[#cbb895]" /><span>{product.birdSizes.map((size) => BIRD_SIZE_LABELS[size] ?? size).join(", ")}</span></>}</div>
        <h3 className="font-display mt-2 text-[25px] font-semibold leading-[1.05] text-[#0b2a21]"><Link href={`/product/${product.slug}`} className="transition hover:text-[#a94d32]">{product.name}</Link></h3>
        <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-[#45564a]">{product.shortDescription}</p>
        <div className="mt-3 flex items-center gap-2">{product.reviewCount > 0 ? <><RatingStars rating={product.avgRating} size="xs" /><span className="text-[11px] font-semibold text-[#45564a]">{product.avgRating.toFixed(1).replace(".", ",")} · {product.reviewCount} отз.</span></> : <span className="text-[11px] font-semibold text-[#5c7b68]">Новинка</span>}</div>
        <div className="mt-auto flex items-end justify-between gap-2 border-t border-[#173d32]/15 pt-4">
          <div><span className="font-display block text-[27px] font-bold leading-none text-[#0b2a21]">{formatPrice(product.price)}</span>{product.oldPrice && product.oldPrice > product.price && <span className="text-[12px] font-semibold text-[#a94d32] line-through">{formatPrice(product.oldPrice)}</span>}</div>
          <Link href={`/product/${product.slug}`} aria-label={`Открыть ${product.name}`} className="grid h-10 w-10 place-items-center rounded-full border-2 border-[#173d32] text-[#173d32] transition hover:bg-[#173d32] hover:text-white"><ArrowUpRight className="h-4 w-4" /></Link>
        </div>
      </div>
    </article>
  );
}
