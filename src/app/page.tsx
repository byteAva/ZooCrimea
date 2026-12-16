/**
 * HANDOFF: публичная главная.
 * Источники данных: site_content (hero/статистика), категории и товары из
 * PostgreSQL, настройки конструктора. Последнее слово hero_title выделяется
 * курсивом как акцент. Все тексты редактируются в /admin/content.
 */
import Link from "next/link";
import { ArrowRight, Feather, Leaf, Scissors, Sparkles } from "lucide-react";
import { getCatalogProducts, getCategories } from "@/lib/catalog";
import { getSiteContentMap } from "@/lib/content";
import { getBuilderData } from "@/lib/constructor";
import { ensureSeeded } from "@/db/seed";
import { SafeImage } from "@/components/safe-image";
import { StudioSectionRule } from "@/components/studio-section-rule";
import { formatPrice, pluralizeRu } from "@/lib/format";

export const dynamic = "force-dynamic";

const COLLECTIONS: Record<string, { title: string; caption: string }> = {
  igrushki: { title: "Игрушки", caption: "Клювом, лапой, сердцем" },
  prisady: { title: "Присады", caption: "Своя ветка в вашем доме" },
  koposhilki: { title: "Копошилки", caption: "Занятость вместо скуки" },
};

const BIRD_OPTIONS = [
  { size: "small", label: "Малые", examples: "Волнистые, неразлучники, воробьиные" },
  { size: "medium", label: "Средние", examples: "Кореллы, пирруры, каики" },
  { size: "large", label: "Крупные", examples: "Жако, амазоны, какаду, ара" },
];

export default async function HomePage() {
  await ensureSeeded();
  const [content, categories, allProducts, builder] = await Promise.all([
    getSiteContentMap(),
    getCategories(),
    getCatalogProducts({ sort: "featured" }),
    getBuilderData(false),
  ]);
  const collections = categories.filter((category) => COLLECTIONS[category.slug]).slice(0, 3);
  const featuredProduct = allProducts.find((product) => product.stock > 0) ?? allProducts[0];
  const boxProducts = allProducts.filter((product) => product.categorySlug === "koposhilki").slice(0, 2);
  const titleWords = (content.hero_title || "").trim().split(/\s+/).filter(Boolean);
  const titleAccent = titleWords.length > 1 ? titleWords.pop() : "";
  const titleLead = titleWords.join(" ");

  return (
    <div className="overflow-hidden">
      <section className="studio-hero-bg border-b border-[#173d32]/12">
        <div className="studio-container grid items-center gap-12 py-16 lg:min-h-[760px] lg:grid-cols-12 lg:gap-10 lg:py-20">
          <div className="studio-fade-up lg:col-span-7">
            <div className="flex items-center gap-3">
              <span className="h-px w-10 bg-[#5c7b68]" />
              <p data-edit-field="hero_badge" className="text-[11px] font-bold uppercase tracking-[.24em] text-[#3f624f]">{content.hero_badge}</p>
            </div>
            <h1 data-edit-field="hero_title" className="font-display mt-7 max-w-[820px] text-[clamp(3.25rem,7vw,6.75rem)] font-medium leading-[.9] text-[#0b2a21]">
              {titleLead}{titleAccent && <> <em className="studio-hero-accent">{titleAccent}</em></>}
            </h1>
            <p data-edit-field="hero_subtitle" className="mt-9 max-w-[540px] border-l-[3px] border-[#a94d32] pl-5 text-[16px] leading-[1.85] text-[#3c4c41]">{content.hero_subtitle}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/catalog" className="studio-button"><span data-edit-field="hero_cta_primary">{content.hero_cta_primary}</span><ArrowRight className="h-4 w-4" /></Link>
              <Link href="/constructor" className="studio-button studio-button-outline"><span data-edit-field="hero_cta_secondary">{content.hero_cta_secondary}</span></Link>
            </div>
            <div className="mt-12 flex max-w-[520px] flex-wrap gap-x-8 gap-y-4 border-t border-[#173d32]/18 pt-6">
              {[1, 2].map((n) => (
                <div key={n}>
                  <p data-edit-field={`stat_${n}_value`} className="font-display text-3xl font-semibold leading-none text-[#173d32]">{content[`stat_${n}_value`]}</p>
                  <p data-edit-field={`stat_${n}_label`} className="mt-2 max-w-[200px] text-[10px] font-bold uppercase tracking-[.12em] text-[#536157]">{content[`stat_${n}_label`]}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="studio-fade-in relative mx-auto w-full max-w-[470px] pb-6 lg:col-span-5 lg:ml-auto">
            <div className="studio-arch aspect-[4/5] bg-[#e8dfcc]">
              <SafeImage src={content.hero_image || "/images/hero.jpg"} alt="Попугай на натуральной деревянной присаде ЗооКрым" loading="eager" dataEditMedia="hero_image" className="h-full w-full object-cover object-center" />
            </div>
            <div className="absolute -left-5 top-12 z-10 flex items-center gap-2.5 rounded-full bg-[#fffdf8] py-2 pl-2 pr-5 shadow-lg sm:-left-8">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#173d32] text-[#fffdf8]"><Leaf className="h-4 w-4" /></span>
              <span className="text-[9px] font-extrabold uppercase tracking-[.12em] text-[#173d32]">100% натурально</span>
            </div>
            <div className="studio-float absolute -bottom-2 -right-4 z-10 grid h-24 w-24 place-items-center rounded-full border-[3px] border-[#173d32] bg-[#f7f4ec] text-center shadow-lg sm:-right-7">
              <span className="px-2 text-[9px] font-extrabold uppercase leading-tight tracking-[.08em] text-[#173d32]">Сделано<br />вручную</span>
            </div>
            {featuredProduct && (
              <Link href={`/product/${featuredProduct.slug}`} className="group absolute -bottom-5 -left-3 z-10 flex w-[248px] items-center gap-3 rounded-2xl border-2 border-[#173d32] bg-[#fffdf8] p-2.5 shadow-lg transition hover:-translate-y-1">
                <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#e8dfcc]"><SafeImage src={featuredProduct.images[0]} alt="" className="h-full w-full object-cover" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[8px] font-extrabold uppercase tracking-[.14em] text-[#a94d32]">Выбор мастерской</span>
                  <span className="font-display mt-0.5 block truncate text-[17px] font-semibold leading-tight text-[#0b2a21]">{featuredProduct.name}</span>
                  <span className="mt-0.5 block text-[11px] font-bold text-[#3f624f]">{formatPrice(featuredProduct.price)}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#5c7b68] transition group-hover:translate-x-1" />
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="border-t border-[#173d32]/10 bg-[#fffdf8] py-16 lg:py-24">
        <div className="studio-container">
          <StudioSectionRule left="01 / Вдохновение" right="Коллекции мастерской" />
          <div className="mb-10 mt-12 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="max-w-[700px]">
              <p className="studio-eyebrow">Коллекции</p>
              <h2 className="font-display mt-3 text-[clamp(2.5rem,4.5vw,4.5rem)] leading-[.97] text-[#0b2a21]">Три способа занять попугая</h2>
              <p className="mt-5 max-w-[600px] text-[15px] leading-[1.8] text-[#536157]">Игрушки для клюва, присады для лап и копошилки для ума — собранные в одну систему, где птице всегда есть чем заняться.</p>
            </div>
            <Link href="/catalog" className="group inline-flex w-fit items-center gap-2 border-b-2 border-[#173d32] pb-1.5 text-[11px] font-extrabold uppercase tracking-[.14em] text-[#173d32]">Весь каталог <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {collections.map((category) => {
              const categoryProducts = allProducts.filter((product) => product.categoryId === category.id);
              const minPrice = categoryProducts.length ? Math.min(...categoryProducts.map((product) => product.price)) : null;
              return (
                <Link key={category.id} href={`/catalog?category=${encodeURIComponent(category.slug)}`} className="group relative flex min-h-[440px] flex-col justify-end overflow-hidden rounded-[22px] bg-[#d6ccba] sm:min-h-[500px]">
                  <SafeImage src={category.imageUrl} alt={category.name} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b2a21]/95 via-[#0b2a21]/35 to-transparent" />
                  <div className="relative p-6 text-[#fffdf8]">
                    <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#e3c98b]">{COLLECTIONS[category.slug].caption}</p>
                    <h3 className="font-display mt-2 text-[36px] leading-none">{COLLECTIONS[category.slug].title}</h3>
                    <p className="mt-3 line-clamp-2 min-h-[38px] text-[13px] leading-[1.6] text-white/85">{category.description}</p>
                    <div className="mt-4 flex items-center justify-between border-t border-white/25 pt-4">
                      <span className="text-[11px] font-bold uppercase tracking-[.08em] text-white/85">{category.productCount} {pluralizeRu(category.productCount, "изделие", "изделия", "изделий")}{minPrice !== null ? ` · от ${formatPrice(minPrice)}` : ""}</span>
                      <span className="grid h-9 w-9 place-items-center rounded-full border border-white/40 transition group-hover:bg-[#e3c98b] group-hover:text-[#0b2a21]"><ArrowRight className="h-4 w-4" /></span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-t border-[#173d32]/10 bg-[#eee6d8] py-16 lg:py-24">
        <div className="studio-container">
          <StudioSectionRule left="02 / Процесс" right="От ветки до игрушки" />
          <div className="mt-12 grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="relative pb-6 pr-4 lg:col-span-6">
              <div className="absolute -top-3 left-3 z-10 rounded-full bg-[#fffdf8] px-4 py-2 text-[10px] font-extrabold uppercase tracking-[.14em] text-[#173d32] shadow">Крым · своя мастерская</div>
              <div className="aspect-[5/6] overflow-hidden rounded-[24px] bg-[#d6ccba]"><SafeImage src={content.craft_image || "/images/craft.jpg"} alt="Работа над натуральными игрушками в мастерской ЗооКрым" dataEditMedia="craft_image" className="h-full w-full object-cover" /></div>
              <div className="absolute bottom-0 right-0 max-w-[210px] rounded-2xl bg-[#0b2a21] px-5 py-4 text-[#fffdf8] shadow-lg">
                <p data-edit-field="stat_3_value" className="font-display text-4xl leading-none">{content.stat_3_value}</p>
                <p data-edit-field="stat_3_label" className="mt-2 text-[10px] font-bold uppercase tracking-[.1em] text-white/75">{content.stat_3_label}</p>
              </div>
            </div>
            <div className="lg:col-span-6">
              <p className="studio-eyebrow">Наша философия</p>
              <h2 data-edit-field="craft_title" className="font-display mt-4 max-w-[620px] text-[clamp(2.4rem,4vw,4rem)] leading-[1] text-[#0b2a21]">{content.craft_title}</h2>
              <p data-edit-field="craft_text" className="mt-6 max-w-[580px] text-[15px] leading-[1.85] text-[#45564a]">{content.craft_text}</p>
              <div className="mt-8 grid gap-3">
                {[
                  { icon: Leaf, title: "Сырьё из Крыма", text: "Бережно выбираем природные материалы для каждой работы." },
                  { icon: Scissors, title: "Ручная сборка", text: "Внимательно обрабатываем и собираем каждую деталь." },
                  { icon: Feather, title: "С заботой о птицах", text: "Подбираем формы и размеры для разных пернатых характеров." },
                ].map(({ icon: Icon, title, text }) => (
                  <div key={title} className="flex gap-4 rounded-2xl border-2 border-[#173d32] bg-[#fffdf8] p-4 shadow-[0_3px_0_rgba(11,42,33,.14)]">
                    <span className="studio-feature-icon !rounded-2xl"><Icon className="h-4 w-4" strokeWidth={2} /></span>
                    <div><h3 className="font-display text-[22px] font-semibold leading-tight text-[#0b2a21]">{title}</h3><p className="mt-1 text-[12px] leading-relaxed text-[#45564a]">{text}</p></div>
                  </div>
                ))}
              </div>
              <Link href="/about" className="studio-button studio-button-outline mt-8">История мастерской <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#f7f4ec] py-16 lg:py-24">
        <div className="studio-container">
          <StudioSectionRule left="03 / Для кого" right="Подбор по птице" />
          <div className="mt-12 rounded-[24px] border-2 border-[#173d32] bg-[#fffdf8] p-7 shadow-[0_6px_0_rgba(11,42,33,.12)] sm:p-10">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div><p className="studio-eyebrow">Подбор по питомцу</p><h2 className="font-display mt-2 text-[clamp(2.2rem,3.5vw,3.25rem)] leading-none text-[#0b2a21]">Кто живёт у вас дома?</h2></div>
              <p className="max-w-[360px] text-[14px] leading-relaxed text-[#536157]">Покажем то, что подойдёт по размеру вашей птице.</p>
            </div>
            <div className="mt-8 grid gap-3 md:grid-cols-3">
              {BIRD_OPTIONS.map((option) => (
                <Link key={option.size} href={`/catalog?birdSize=${option.size}`} className="group flex items-center justify-between gap-3 rounded-2xl border-2 border-[#173d32] bg-[#f7f4ec] px-5 py-5 transition hover:bg-[#173d32] hover:text-white">
                  <div><h3 className="font-display flex items-center gap-2 text-[24px] font-semibold"><Feather className="h-4 w-4" />{option.label}</h3><p className="mt-1 text-[11px] opacity-75 group-hover:text-white/80">{option.examples}</p></div>
                  <ArrowRight className="h-5 w-5 shrink-0 transition group-hover:translate-x-1" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-[#173d32]/10 bg-[#e4d1c0] py-16 lg:py-24">
        <div className="studio-container">
          <StudioSectionRule left="04 / Творите сами" right="Конструктор копошилки" />
          <div className="mt-12 grid items-center gap-10 rounded-[24px] border-2 border-[#173d32] bg-[#fffdf8] p-7 shadow-[0_8px_0_rgba(11,42,33,.14)] sm:p-10 lg:grid-cols-2 lg:gap-14">
            <div>
              <p className="studio-eyebrow flex items-center gap-2"><Sparkles className="h-4 w-4" />Новое: конструктор копошилки</p>
              <h2 className="font-display mt-4 text-[clamp(2.4rem,4vw,4rem)] leading-[1] text-[#0b2a21]">Вы решаете, что внутри</h2>
              <p className="mt-5 max-w-[520px] text-[15px] leading-[1.8] text-[#45564a]">Выберите основу и любимые наполнения вашей птицы. В конструкторе видны доступные ингредиенты, а цена и вес обновляются по мере выбора.</p>
              <div className="mt-5 flex flex-wrap gap-2">{builder.fillings.slice(0, 7).map((filling) => <span key={filling.id} className="rounded-full border-2 border-[#cbb895] bg-[#f7f4ec] px-3 py-1.5 text-[11px] font-semibold text-[#173d32]">{filling.name}</span>)}{builder.fillings.length > 7 && <Link href="/constructor" className="rounded-full border-2 border-[#a94d32] px-3 py-1.5 text-[11px] font-bold text-[#a94d32]">и ещё {builder.fillings.length - 7} →</Link>}</div>
              <div className="mt-8 flex flex-wrap gap-3"><Link href="/constructor" className="studio-button">Собрать свою копошилку <ArrowRight className="h-4 w-4" /></Link><Link href="/constructor#recipes" className="studio-button studio-button-outline">Готовые варианты</Link></div>
              <p className="mt-5 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.08em] text-[#536157]"><Leaf className="h-4 w-4" />{builder.fillings.length} {pluralizeRu(builder.fillings.length, "наполнение", "наполнения", "наполнений")} · {builder.bases.length} {pluralizeRu(builder.bases.length, "основа", "основы", "основ")}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {boxProducts.map((product) => (
                <article key={product.id} className="group overflow-hidden rounded-[20px] border-2 border-[#173d32] bg-[#fffdf8] shadow-[0_5px_0_rgba(11,42,33,.16)]">
                  <div className="relative aspect-square bg-[#e8dfcc]">
                    <SafeImage src={product.images[0]} alt={product.name} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                    <span className="absolute left-3 top-3 rounded-full bg-[#fffdf8] px-3 py-1 text-[9px] font-extrabold uppercase tracking-wider text-[#173d32]">Готовый вариант</span>
                  </div>
                  <div className="p-4">
                    <h3 className="font-display text-[24px] font-semibold leading-tight text-[#0b2a21]">{product.name}</h3>
                    <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-[#536157]">{product.shortDescription}</p>
                    <div className="mt-4 flex items-center justify-between border-t-2 border-[#173d32] pt-3"><span className="font-display text-[24px] font-bold text-[#0b2a21]">{formatPrice(product.price)}</span><Link href={`/product/${product.slug}`} aria-label={`Подробнее: ${product.name}`} className="studio-round-button"><ArrowRight className="h-4 w-4" /></Link></div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
