/**
 * HANDOFF: конструктор копошилки. Основы и наполнители хранятся в БД;
 * интерактивный расчёт делает ConstructorClient, итоговая цена повторно
 * проверяется сервером через /api/constructor/quote перед заказом.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Feather, Leaf, Scale, Sparkles } from "lucide-react";
import { ensureSeeded } from "@/db/seed";
import { getBuilderData } from "@/lib/constructor";
import { BIRD_SIZE_LABELS, formatPrice, pluralizeRu } from "@/lib/format";
import { ConstructorClient } from "@/components/constructor-client";

export const metadata: Metadata = {
  title: "Конструктор копошилки",
  description: "Соберите индивидуальную копошилку для попугая из натуральной основы и крымских ингредиентов.",
};

export const dynamic = "force-dynamic";

export default async function ConstructorPage() {
  await ensureSeeded();
  const { bases, fillings } = await getBuilderData(false);
  const previewBases = bases.filter((base) => ["small", "medium", "large"].includes(base.birdSize)).slice(0, 3);
  const minPrice = bases.length > 0 ? Math.min(...bases.map((base) => base.price)) : null;

  return (
    <div>
      <section className="studio-hero-bg relative overflow-hidden border-b border-[#183d33]/15">
        <div className="studio-container relative py-10 lg:py-14">
          <nav aria-label="Хлебные крошки" className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-[#656a5e]"><Link href="/" className="hover:text-[#183d33]">Главная</Link><span>/</span><Link href="/catalog?category=koposhilki" className="hover:text-[#183d33]">Копошилки</Link><span>/</span><span className="text-[#183d33]">Конструктор</span></nav>
          <div className="mt-6 grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <div className="studio-fade-up">
              <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#b85336]"><span className="h-px w-8 bg-[#b85336]/50" />Конструктор копошилки</p>
              <h1 className="font-display mt-4 text-[2.7rem] font-medium leading-[1] text-[#183d33] sm:text-5xl lg:text-[3.7rem]">Соберите копошилку<br /><span className="italic text-[#b85336]">под свою птицу</span></h1>
              <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-[#23271f]/70">Выберите основу и наполните её любимыми природными текстурами вашей птицы. Мы бережно соберём копошилку специально для неё.</p>
              <div className="mt-7 flex flex-wrap items-center gap-3"><a href="#builder" className="studio-button">Начать сборку <ArrowRight className="h-4 w-4" /></a><a href="#recipes" className="studio-button studio-button-outline">Готовые варианты</a></div>
              <dl className="mt-8 grid max-w-md grid-cols-2 gap-3 border-t border-[#e8dfcc] pt-5"><div><dt className="font-display text-2xl text-[#183d33]">{bases.length}</dt><dd className="text-[10px] uppercase tracking-[0.12em] text-[#656a5e]">{pluralizeRu(bases.length, "основа", "основы", "основ")}</dd></div><div><dt className="font-display text-2xl text-[#183d33]">{fillings.length}</dt><dd className="text-[10px] uppercase tracking-[0.12em] text-[#656a5e]">{pluralizeRu(fillings.length, "наполнение", "наполнения", "наполнений")}</dd></div></dl>
            </div>
            <div className="studio-fade-in relative"><div className="rounded-[2rem] border border-[#e8dfcc] bg-[#fffcf6] p-5 shadow-[0_30px_80px_-60px_rgba(22,55,43,0.8)]"><div className="flex items-center justify-between gap-3"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#656a5e]">Что можно добавить</p><span className="rounded-full bg-[#667e64]/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#667e64]">Природные материалы</span></div><div className="mt-3 flex flex-wrap gap-1.5">{fillings.map((filling, index) => <span key={filling.id} className={`rounded-full border px-2.5 py-1 text-[11px] ${index % 4 === 0 ? "border-[#b85336]/25 bg-[#b85336]/[0.07] text-[#b85336]" : index % 3 === 0 ? "border-[#667e64]/25 bg-[#667e64]/[0.07] text-[#183d33]" : "border-[#e8dfcc] bg-[#f6f3eb]/70 text-[#183d33]/75"}`}>{filling.name}</span>)}</div>{previewBases.length > 0 && <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#e8dfcc] pt-4 text-center">{previewBases.map((base) => <div key={base.id} className="rounded-xl bg-[#f6f3eb]/60 px-2 py-2.5"><p className="font-display text-xl text-[#183d33]">{BIRD_SIZE_LABELS[base.birdSize] ?? base.birdSize}</p><p className="text-[9px] leading-tight text-[#656a5e]">{base.dimensions}</p><p className="mt-0.5 text-[9px] text-[#667e64]">до {base.maxFillings} порций</p></div>)}</div>}<p className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#656a5e]"><span className="flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-[#c2a049]" />{minPrice !== null ? `Основа от ${formatPrice(minPrice)}` : "Выберите основу"}</span><span className="flex items-center gap-1.5"><Feather className="h-3.5 w-3.5 text-[#b85336]" />сборка вручную</span></p></div></div>
          </div>
        </div>
      </section>
      <div className="studio-container grid gap-3 py-9 sm:grid-cols-2 lg:grid-cols-4">{[{ icon: Leaf, title: "Натуральные материалы", text: "Природные текстуры для поиска" }, { icon: Feather, title: "Ручная сборка", text: "Собираем с заботой о птице" }, { icon: Sparkles, title: "Свой рецепт", text: "Выберите основу и наполнения" }, { icon: Scale, title: "Цена и вес", text: "Видны сразу при выборе" }].map(({ icon: Icon, title, text }) => <div key={title} className="flex items-start gap-3 rounded-2xl border-2 border-[#143a2e] bg-[#fffcf6] px-4 py-3.5 shadow-[0_3px_0_rgba(13,43,34,.15)]"><span className="studio-feature-icon !h-9 !w-9"><Icon className="h-4 w-4" strokeWidth={2} /></span><div><p className="text-xs font-bold text-[#0d2b22]">{title}</p><p className="mt-0.5 text-[11px] leading-snug text-[#4d5e51]">{text}</p></div></div>)}</div>
      <ConstructorClient bases={bases} fillings={fillings} />
    </div>
  );
}
