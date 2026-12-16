"use client";

import { useMemo, useState, useEffect } from "react";
import { ArrowLeft, ArrowRight, Camera } from "lucide-react";
import { SafeImage } from "./safe-image";

const SLIDES = [
  {
    src: "/images/craft.jpg",
    caption: "Ручная работа",
    description: "Каждая деталь проходит через руки мастера.",
  },
  {
    src: "/images/perch-branch.jpg",
    caption: "Натуральные ветки",
    description: "Подбираем безопасные породы дерева и кору.",
  },
  {
    src: "/images/herbs-mix.jpg",
    caption: "Травы и наполнители",
    description: "Сушёные крымские травы, шишки и кора.",
  },
  {
    src: "/images/foraging-tray.jpg",
    caption: "Готовые копошилки",
    description: "Собираем игрушки для каждого попугая.",
  },
  {
    src: "/images/perch-stand.jpg",
    caption: "Игровые стенды",
    description: "Проверяем прочность каждой конструкции.",
  },
];

export default function AboutGallery() {
  const [active, setActive] = useState(0);
  const slide = useMemo(() => SLIDES[active], [active]);
  const go = (distance: number) => setActive((value) => (value + distance + SLIDES.length) % SLIDES.length);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") go(-1);
      if (event.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <section id="gallery" className="scroll-mt-24 border-t border-[#183d33]/10 bg-[#e8ede4] py-16 lg:py-20" aria-labelledby="gallery-title">
      <div className="studio-container">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="studio-eyebrow">Из мастерской</p>
            <h2 id="gallery-title" className="font-display mt-3 text-[40px] font-medium leading-tight text-[#173d31] sm:text-[49px]">
              Как это выглядит на самом деле
            </h2>
            <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-[#656a5e]">
              Пока здесь фотографии-заглушки из каталога проекта. Позже их можно заменить на реальные снимки производства, деревьев и материалов: поменяйте файлы в папке <code className="rounded bg-[#fffcf6] px-1.5 py-0.5 text-[12px]">public/images/</code> или адреса массива <code className="rounded bg-[#fffcf6] px-1.5 py-0.5 text-[12px]">SLIDES</code> в компоненте галереи.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => go(-1)} aria-label="Предыдущее фото" className="studio-round-button"><ArrowLeft className="h-5 w-5" /></button>
            <span className="min-w-[52px] text-center font-display text-xl tabular-nums text-[#183d33]">{active + 1} / {SLIDES.length}</span>
            <button type="button" onClick={() => go(1)} aria-label="Следующее фото" className="studio-round-button"><ArrowRight className="h-5 w-5" /></button>
          </div>
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-[1.5fr_.75fr] lg:items-stretch">
          <div className="relative overflow-hidden rounded-[26px] border-4 border-[#fffcf6] bg-[#d3c4aa] shadow-[0_24px_55px_-35px_rgba(24,61,51,.7)]">
            <div className="aspect-[16/10] w-full">
              <SafeImage key={slide.src} src={slide.src} alt={slide.caption} loading={active === 0 ? "eager" : "lazy"} className="h-full w-full object-cover" />
            </div>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#102b24]/85 via-[#102b24]/25 to-transparent px-6 pb-6 pt-16 text-white">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#f0d493]">ЗооКрым · мастерская</p>
              <h3 className="font-display mt-1 text-3xl">{slide.caption}</h3>
              <p className="mt-1 text-[13px] text-white/85">{slide.description}</p>
            </div>
          </div>

          <div className="flex flex-col gap-3" role="tablist" aria-label="Фотографии мастерской">
            {SLIDES.map((item, index) => (
              <button
                key={item.src}
                type="button"
                role="tab"
                aria-selected={index === active}
                onClick={() => setActive(index)}
                className={`flex flex-1 items-center gap-3 rounded-2xl border p-2.5 text-left transition ${
                  index === active
                    ? "border-[#183d33] bg-[#fffcf6] shadow-[0_8px_22px_rgba(24,61,51,.12)]"
                    : "border-[#c5d1c5] bg-[#f6f3eb]/75 hover:border-[#183d33]/45"
                }`}
              >
                <span className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-[#d3c4aa]">
                  <SafeImage src={item.src} alt="" className="h-full w-full object-cover" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-display text-lg font-semibold leading-tight text-[#183d33]">{item.caption}</span>
                  <span className="mt-1 block truncate text-[11px] text-[#656a5e]">{item.description}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
        <p className="mt-4 flex items-center gap-2 text-[11px] text-[#656a5e]"><Camera className="h-4 w-4" />Нажмите на миниатюру или используйте стрелки для переключения.</p>
      </div>
    </section>
  );
}
