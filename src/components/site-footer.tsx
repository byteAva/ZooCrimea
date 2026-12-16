import Link from "next/link";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { BrandMark } from "./brand-logo";

export function SiteFooter({ content }: { content: Record<string, string> }) {
  const telegram = (content.contact_telegram || "").replace(/^@/, "");

  return (
    <footer className="relative overflow-hidden bg-[#0b2a21] text-[#f7f4ec]">
      <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#2f604e]/35 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-[#a94d32]/15 blur-3xl" />
      <div className="studio-container relative py-16 lg:py-20">
        <div className="grid gap-12 md:grid-cols-12 lg:gap-10">
          <div className="md:col-span-5">
            <Link href="/" className="inline-flex items-center gap-3" aria-label="ЗооКрым — на главную">
              <BrandMark inverse className="h-14 w-14" />
              <span className="flex flex-col leading-none">
                <span className="font-display text-[32px] font-semibold tracking-[-.04em]">ЗооКрым</span>
                <span className="mt-1 text-[9px] font-bold uppercase tracking-[.26em] text-[#b9d2c3]">Natural Bird Studio</span>
              </span>
            </Link>
            <p data-edit-field="footer_tagline" className="mt-6 max-w-[360px] text-[15px] leading-[1.8] text-[#d3e0d6]">{content.footer_tagline}</p>
            <div className="mt-7 flex flex-wrap gap-2">
              {telegram && <a href={`https://t.me/${telegram}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#8fb19b] px-4 py-2 text-[10px] font-extrabold uppercase tracking-[.12em] transition hover:bg-[#f7f4ec] hover:text-[#0b2a21]">Telegram <ArrowUpRight className="h-3 w-3" /></a>}
              {content.contact_email && <a href={`mailto:${content.contact_email}`} className="inline-flex items-center rounded-full border-2 border-[#8fb19b] px-4 py-2 text-[10px] font-extrabold uppercase tracking-[.12em] transition hover:bg-[#f7f4ec] hover:text-[#0b2a21]">Написать нам</a>}
            </div>
          </div>

          <div className="md:col-span-2">
            <h2 className="text-[10px] font-extrabold uppercase tracking-[.22em] text-[#e3c98b]">Каталог</h2>
            <ul className="mt-6 space-y-3 text-[14px] text-[#d3e0d6]">
              <li><Link href="/catalog" className="transition hover:text-white">Все товары</Link></li>
              <li><Link href="/catalog?category=igrushki" className="transition hover:text-white">Игрушки</Link></li>
              <li><Link href="/catalog?category=prisady" className="transition hover:text-white">Присады</Link></li>
              <li><Link href="/catalog?category=koposhilki" className="transition hover:text-white">Копошилки</Link></li>
              <li><Link href="/constructor" className="transition hover:text-white">Конструктор</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h2 className="text-[10px] font-extrabold uppercase tracking-[.22em] text-[#e3c98b]">Мастерская</h2>
            <ul className="mt-6 space-y-3 text-[14px] text-[#d3e0d6]">
              <li><Link href="/about" className="transition hover:text-white">О ЗооКрым</Link></li>
              <li><Link href="/about#gallery" className="transition hover:text-white">Фото мастерской</Link></li>
              <li><Link href="/about#process" className="transition hover:text-white">Как мы делаем</Link></li>
              <li><Link href="/about#reviews" className="transition hover:text-white">Отзывы</Link></li>
              <li><Link href="/privacy" className="transition hover:text-white">Политика данных</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h2 className="text-[10px] font-extrabold uppercase tracking-[.22em] text-[#e3c98b]">Будем на связи</h2>
            <ul className="mt-6 space-y-3 text-[14px] leading-relaxed text-[#d3e0d6]">
              <li className="flex items-start gap-2.5"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#e3c98b]" /><a data-edit-field="contact_phone" href={`tel:${(content.contact_phone || "").replace(/[^\d+]/g, "")}`} className="hover:text-white">{content.contact_phone}</a></li>
              <li className="flex items-start gap-2.5"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#e3c98b]" /><a data-edit-field="contact_email" href={`mailto:${content.contact_email || ""}`} className="hover:text-white">{content.contact_email}</a></li>
              {telegram && <li className="pl-[26px]"><a data-edit-field="contact_telegram" href={`https://t.me/${telegram}`} target="_blank" rel="noreferrer" className="hover:text-white">{content.contact_telegram}</a></li>}
              <li className="flex items-start gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#e3c98b]" /><span data-edit-field="contact_city">{content.contact_city}</span></li>
              <li className="pl-[26px] text-[#a9c1b0]" data-edit-field="contact_hours">{content.contact_hours}</li>
            </ul>
          </div>
        </div>
        <div className="mt-14 flex flex-col justify-between gap-3 border-t border-white/15 pt-6 text-[11px] text-[#a9c1b0] sm:flex-row">
          <p data-edit-field="footer_copyright">{content.footer_copyright}</p>
          <Link href="/admin/login" className="transition hover:text-white">Вход для сотрудников</Link>
        </div>
      </div>
    </footer>
  );
}
