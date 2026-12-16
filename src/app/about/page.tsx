/**
 * HANDOFF: страница «О нас». Галерея пока использует демонстрационные
 * фото из public/images; массив SLIDES в AboutGallery — точка замены на
 * реальные снимки производства, деревьев и материалов.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Feather, Heart, Leaf, Scissors, Star } from "lucide-react";
import { ensureSeeded } from "@/db/seed";
import { getSiteContentMap } from "@/lib/content";
import { getCatalogProducts, getFeaturedReviews } from "@/lib/catalog";
import { formatDate, pluralizeRu } from "@/lib/format";
import { SafeImage } from "@/components/safe-image";
import { RatingStars } from "@/components/rating-stars";
import AboutGallery from "@/components/about-gallery";

export const metadata: Metadata = {
  title: "О мастерской",
  description: "История мастерской ЗооКрым, природные материалы и рекомендации по уходу за деревянными изделиями и копошилками.",
};

export const dynamic = "force-dynamic";

const PROCESS = [
  { title: "Отбираем сырьё", text: "Выбираем натуральные ветки, травы и другие подходящие материалы." },
  { title: "Моем и сушим", text: "Тщательно очищаем каждую заготовку и даём ей полностью высохнуть." },
  { title: "Собираем вручную", text: "Соединяем детали и внимательно проверяем каждое крепление." },
  { title: "Проверяем результат", text: "Осматриваем готовое изделие, гладкость деталей и качество сборки." },
];

const VALUES = [
  { icon: Heart, title: "Бережно к птице", text: "Подбираем материалы, формы и размер с заботой о пернатом характере." },
  { icon: Leaf, title: "Бережно к природе", text: "Любим живые текстуры и сохраняем естественную красоту природных материалов." },
  { icon: Star, title: "Бережно к вам", text: "Создаём вещи, которые приятно видеть дома и удобно использовать каждый день." },
];

export default async function AboutPage() {
  await ensureSeeded();
  const [content, products, featuredReviews] = await Promise.all([
    getSiteContentMap(),
    getCatalogProducts(),
    getFeaturedReviews(3),
  ]);
  const reviewsCount = products.reduce((total, product) => total + product.reviewCount, 0);
  const averageRating = reviewsCount ? products.reduce((total, product) => total + product.avgRating * product.reviewCount, 0) / reviewsCount : 0;

  return (
    <div>
      <section className="border-b border-[#183d33]/15 bg-[#e8ede4] py-14 lg:py-20">
        <div className="studio-container grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div className="studio-fade-up max-w-[540px]">
            <p className="flex items-center gap-3 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#819681]"><span className="h-px w-8 bg-[#9aab99]" />Мастерская ЗооКрым</p>
            <h1 data-edit-field="about_hero_title" className="font-display mt-7 text-[49px] font-medium leading-[1.03] tracking-[-0.035em] text-[#173d31] sm:text-[62px]">{content.about_hero_title}</h1>
            <p data-edit-field="about_hero_subtitle" className="mt-6 max-w-[490px] text-[14px] leading-[1.9] text-[#778378]">{content.about_hero_subtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link href="/catalog" className="studio-button">Посмотреть каталог <ArrowRight className="h-4 w-4" /></Link><Link href="#reviews" className="studio-button studio-button-outline">Отзывы</Link></div>
          </div>
          <div className="relative pb-5">
            <div className="aspect-[4/3] overflow-hidden rounded-[28px] bg-[#e7ddcb]"><SafeImage src={content.hero_image || "/images/hero.jpg"} alt="Попугай на натуральной присаде" dataEditMedia="hero_image" loading="eager" className="h-full w-full object-cover object-[center_42%]" /></div>
            {reviewsCount > 0 && <div className="absolute bottom-0 left-5 flex items-center gap-3 rounded-2xl bg-[#fdfbf5] px-5 py-4 shadow-[0_8px_22px_rgba(34,54,41,0.14)]"><RatingStars rating={averageRating} size="xs" /><span className="font-display text-lg text-[#31594a]">{averageRating.toFixed(1).replace(".", ",")}</span><span className="text-[10px] text-[#879388]">{reviewsCount} {pluralizeRu(reviewsCount, "отзыв", "отзыва", "отзывов")}</span></div>}
          </div>
        </div>
      </section>

      <section className="bg-[#f6f3eb] py-14 lg:py-20">
        <div className="studio-container grid gap-4 sm:grid-cols-3">
          {[2, 3, 4].map((n) => <div key={n} className="rounded-[23px] border border-[#e9e2d4] bg-[#fdfbf5] px-6 py-7"><p data-edit-field={`stat_${n}_value`} className="font-display text-[32px] leading-none text-[#31594a]">{content[`stat_${n}_value`]}</p><p data-edit-field={`stat_${n}_label`} className="mt-2 text-[10px] uppercase tracking-[0.09em] text-[#899389]">{content[`stat_${n}_label`]}</p></div>)}
        </div>
      </section>

      <section id="process" className="scroll-mt-20 border-t border-[#183d33]/10 bg-[#f1e7d8] py-16 lg:py-24">
        <div className="studio-container grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="relative pb-5">
            <div className="aspect-[5/5.5] overflow-hidden rounded-[28px] bg-[#e5dbc9] lg:aspect-[5/6]"><SafeImage src={content.craft_image || "/images/craft.jpg"} alt="Процесс изготовления натуральной игрушки" dataEditMedia="craft_image" className="h-full w-full object-cover" /></div>
            <div className="absolute bottom-0 right-5 max-w-[205px] rounded-2xl bg-[#173d31] p-5 text-[#f9f8f1] shadow-lg"><Leaf className="h-4 w-4 fill-[#c4aa66] text-[#c4aa66]" /><p className="font-display mt-2 text-[19px] leading-tight">Каждую вещь собираем с заботой</p></div>
          </div>
          <div>
            <p className="studio-eyebrow">Как это делается</p>
            <h2 className="font-display mt-4 max-w-xl text-[40px] font-medium leading-[1.1] tracking-[-0.025em] text-[#173d31] sm:text-[49px]">Четыре шага до счастливого клюва</h2>
            <div className="mt-5"><h3 data-edit-field="about_story_title" className="font-display text-[20px] font-semibold text-[#31594a]">{content.about_story_title}</h3><p data-edit-field="about_story_text" className="mt-1 max-w-xl text-[12px] leading-[1.8] text-[#7d877c]">{content.about_story_text}</p></div>
            <ol className="mt-7 space-y-4">{PROCESS.map((step, index) => <li key={step.title} className="flex gap-4"><span className="font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#d7d4c5] text-[15px] text-[#557866]">{String(index + 1).padStart(2, "0")}</span><div><h3 className="font-display text-[20px] font-semibold leading-tight text-[#31594a]">{step.title}</h3><p className="mt-1 text-[12px] leading-[1.7] text-[#7e887e]">{step.text}</p></div></li>)}</ol>
             <div className="mt-7 grid gap-2 sm:grid-cols-3">{[{icon: Leaf, label: "Природные материалы"}, {icon: Scissors, label: "Ручная сборка"}, {icon: Check, label: "Внимание к деталям"}].map(({ icon: Icon, label }) => <span key={label} className="studio-feature-chip"><Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />{label}</span>)}</div>
          </div>
        </div>
      </section>

      <AboutGallery />

      <section className="bg-[#f7f4ec] py-16 lg:py-20">
        <div className="studio-container">
          <div className="mx-auto max-w-[700px] text-center"><p className="studio-eyebrow">Во что мы верим</p><h2 className="font-display mt-3 text-[40px] font-medium leading-[1.1] tracking-[-0.02em] text-[#173d31] sm:text-[49px]">Попугай — не декорация,<br className="hidden sm:block" /> а сосед по дому</h2><p className="mt-5 text-[14px] leading-[1.8] text-[#818a80]">Ему нужно грызть, искать, качаться и разбирать. Мы создаём вещи, которые помогут наполнить его день интересными открытиями.</p></div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">{VALUES.map(({icon: Icon, title, text}) => <div key={title} className="rounded-[23px] border-2 border-[#143a2e] bg-[#fffcf6] p-6 shadow-[0_3px_0_rgba(13,43,34,.16)]"><span className="studio-feature-icon"><Icon className="h-4 w-4" strokeWidth={2} /></span><h3 className="font-display mt-4 text-[21px] font-semibold text-[#0d2b22]">{title}</h3><p className="mt-2 text-[12px] leading-[1.8] text-[#4d5e51]">{text}</p></div>)}</div>
          <div className="mt-8 grid gap-4 md:grid-cols-2"><div className="rounded-[23px] border border-[#e9e2d4] bg-[#fdfbf5] p-6"><p className="studio-eyebrow">Материалы</p><h3 data-edit-field="about_materials_title" className="font-display mt-2 text-[26px] font-medium text-[#31594a]">{content.about_materials_title}</h3><p data-edit-field="about_materials_text" className="mt-2 text-[12px] leading-[1.8] text-[#879188]">{content.about_materials_text}</p></div><div className="rounded-[23px] border border-[#e9e2d4] bg-[#fdfbf5] p-6"><p className="studio-eyebrow">Забота</p><h3 data-edit-field="about_care_title" className="font-display mt-2 text-[26px] font-medium text-[#31594a]">{content.about_care_title}</h3><p data-edit-field="about_care_text" className="mt-2 text-[12px] leading-[1.8] text-[#879188]">{content.about_care_text}</p></div></div>
        </div>
      </section>

      <section id="reviews" className="scroll-mt-20 border-t border-[#183d33]/10 bg-[#e8ede4] py-16 lg:py-20">
        <div className="studio-container">
          <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="studio-eyebrow">Отзывы</p><h2 className="font-display mt-3 text-[40px] font-medium leading-tight tracking-[-0.02em] text-[#173d31] sm:text-[49px]">Что говорят владельцы</h2></div>{reviewsCount > 0 && <div className="flex items-center gap-3 rounded-full border border-[#e5dfd0] bg-[#fdfbf5] px-5 py-3"><RatingStars rating={averageRating} size="xs" /><span className="font-display text-[18px] text-[#31594a]">{averageRating.toFixed(1).replace(".", ",")}</span></div>}</div>
          {featuredReviews.length ? <div className="mt-10 grid gap-4 md:grid-cols-3">{featuredReviews.map((review) => <article key={review.id} className="flex h-full flex-col rounded-2xl border border-[#e6e3d6] bg-[#f8f7ef]/75 p-5"><div className="flex items-center justify-between gap-3"><RatingStars rating={review.rating} size="xs" /><span className="text-[9px] uppercase tracking-wider text-[#9aa79b]">{formatDate(review.createdAt)}</span></div><p className="mt-4 flex-1 text-[13px] leading-[1.8] text-[#748076]">«{review.comment}»</p><div className="mt-5 border-t border-[#dde4d8] pt-3"><p className="font-display text-[19px] font-semibold text-[#31594a]">{review.authorName}</p>{review.birdName && <p className="mt-0.5 text-[10px] text-[#94a394]">{review.birdName}</p>}<Link href={`/product/${review.productSlug}`} className="mt-2 inline-block text-[10px] font-bold text-[#658270] hover:text-[#173d31]">{review.productName} →</Link></div></article>)}</div> : <p className="mt-8 text-sm text-[#7d897e]">Здесь появятся отзывы о наших изделиях.</p>}
        </div>
      </section>
    </div>
  );
}
