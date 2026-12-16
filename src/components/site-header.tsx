"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight, ShoppingCart, Search, Menu, X, LayoutDashboard, ChevronDown,
  Package, MessageSquare, FileText, Users, UserCircle, Sparkles, LogOut,
} from "lucide-react";
import { BrandMark } from "./brand-logo";
import { getCartTotals, useCartStore } from "@/lib/cart-store";
import { hasPermission, ROLE_LABELS, type StaffRole } from "@/lib/permissions";

export interface HeaderStaffUser {
  username: string;
  displayName: string;
  role: StaffRole;
}

const NAV_LINKS = [
  { href: "/catalog", label: "Каталог" },
  { href: "/constructor", label: "Конструктор" },
  { href: "/catalog?category=igrushki", label: "Игрушки" },
  { href: "/catalog?category=prisady", label: "Присады" },
  { href: "/catalog?category=koposhilki", label: "Копошилки" },
  { href: "/about", label: "О нас" },
];

export function SiteHeader({ staffUser }: { staffUser: HeaderStaffUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const openCart = useCartStore((state) => state.openCart);
  const { count } = getCartTotals(items);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const adminMenuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const closeMenus = () => {
    setMobileOpen(false);
    setAdminOpen(false);
    setSearchOpen(false);
  };

  useEffect(() => {
    if (!adminOpen) return;
    const handleClick = (event: MouseEvent) => {
      if (adminMenuRef.current && !adminMenuRef.current.contains(event.target as Node)) setAdminOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [adminOpen]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setSearchOpen(false);
        setAdminOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const value = query.trim();
    const destination = value ? `/catalog?q=${encodeURIComponent(value)}` : "/catalog";
    closeMenus();
    // A full navigation on the catalog resets its local search field to the submitted query.
    if (pathname === "/catalog") window.location.assign(destination);
    else router.push(destination);
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  };

  const adminLinks = staffUser
    ? [
        { href: "/admin/products", label: "Товары", icon: Package, show: hasPermission(staffUser.role, "products.read") },
        { href: "/admin/constructor", label: "Конструктор", icon: Sparkles, show: hasPermission(staffUser.role, "constructor.read") },
        { href: "/admin/reviews", label: "Отзывы", icon: MessageSquare, show: hasPermission(staffUser.role, "reviews.read") },
        { href: "/admin/content", label: "Тексты сайта", icon: FileText, show: hasPermission(staffUser.role, "content.read") },
        { href: "/admin/staff", label: "Сотрудники", icon: Users, show: hasPermission(staffUser.role, "staff.read") },
        { href: "/admin/account", label: "Мой аккаунт", icon: UserCircle, show: true },
      ].filter((item) => item.show)
    : [];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#173d32]/15 bg-[#fffdf8]/93 backdrop-blur-xl">
        <div className="studio-container flex h-[74px] items-center justify-between gap-4 lg:h-[84px]">
          <Link href="/" onClick={closeMenus} className="group flex shrink-0 items-center gap-3" aria-label="ЗооКрым — на главную">
            <BrandMark className="h-[54px] w-[54px] transition-transform duration-500 group-hover:-rotate-3" />
            <span className="flex flex-col leading-none"><span className="font-display whitespace-nowrap text-[28px] font-semibold tracking-[-.04em] text-[#0b2a21]">ЗооКрым</span><span className="mt-1 whitespace-nowrap text-[9px] font-bold uppercase tracking-[.28em] text-[#5c7b68]">Natural Bird Studio</span></span>
          </Link>

          <nav className="hidden items-center gap-1 border-b border-[#173d32]/15 text-[12px] font-bold text-[#173d32] min-[1100px]:flex" aria-label="Основная навигация">
            {NAV_LINKS.map((link) => {
              const active = !link.href.includes("?") && (pathname === link.href || pathname.startsWith(`${link.href}/`));
              return <Link key={link.href} href={link.href} onClick={closeMenus} aria-current={active ? "page" : undefined} className={`whitespace-nowrap border-b-2 px-3 py-2 transition ${active ? "border-[#a94d32] text-[#a94d32]" : "border-transparent hover:border-[#173d32]/40"}`}>{link.label}</Link>;
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {staffUser && <div className="relative hidden min-[1100px]:block" ref={adminMenuRef}>
              <button type="button" onClick={() => setAdminOpen((value) => !value)} aria-expanded={adminOpen} className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border-2 border-[#173d32] bg-[#f7f4ec] px-4 py-2.5 text-[11px] font-extrabold uppercase tracking-[.08em] text-[#173d32] transition hover:bg-[#173d32] hover:text-white"><LayoutDashboard className="h-4 w-4" strokeWidth={1.6} />Управление<ChevronDown className={`h-3.5 w-3.5 transition-transform ${adminOpen ? "rotate-180" : ""}`} /></button>
              {adminOpen && <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-[#e8dfcc] bg-[#fffcf6] shadow-xl"><div className="border-b border-[#e8dfcc] bg-[#f6f3eb] px-4 py-3"><p className="truncate text-sm font-semibold text-[#183d33]">{staffUser.displayName}</p><p className="mt-0.5 text-xs text-[#656a5e]">{ROLE_LABELS[staffUser.role]} · @{staffUser.username}</p></div><div className="p-1.5">{adminLinks.map((item) => { const Icon = item.icon; const active = pathname.startsWith(item.href); return <Link key={item.href} href={item.href} onClick={closeMenus} className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition ${active ? "bg-[#183d33] text-white" : "text-[#183d33] hover:bg-[#f1f1e9]"}`}><Icon className="h-4 w-4" />{item.label}</Link>; })}<button type="button" onClick={handleLogout} className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[#b85336] hover:bg-[#f9eee8]"><LogOut className="h-4 w-4" />Выйти</button></div></div>}
            </div>}
            <button type="button" onClick={() => { setMobileOpen(false); setSearchOpen((value) => !value); }} aria-label="Поиск по каталогу" aria-expanded={searchOpen} className="rounded-full p-2.5 text-[#183d33] transition hover:bg-[#e8dfcc]/60">{searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" strokeWidth={1.6} />}</button>
            <button type="button" onClick={() => { closeMenus(); openCart(); }} className="relative rounded-full p-2.5 text-[#183d33] transition hover:bg-[#e8dfcc]/60" aria-label={`Корзина${hasHydrated && count > 0 ? `, товаров: ${count}` : ""}`}><ShoppingCart className="h-[22px] w-[22px]" strokeWidth={1.6} />{hasHydrated && count > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#b85336] px-1 text-[10px] font-bold text-white">{count}</span>}</button>
            <button type="button" onClick={() => { setSearchOpen(false); setMobileOpen(true); }} aria-expanded={mobileOpen} aria-label="Открыть меню" className="rounded-full p-2.5 text-[#183d33] transition hover:bg-[#e8dfcc]/60 min-[1100px]:hidden"><Menu className="h-[22px] w-[22px]" /></button>
          </div>
        </div>
        {searchOpen && <div className="border-t border-[#e8dfcc]/70 bg-[#fffcf6]"><form onSubmit={submitSearch} className="studio-container flex items-center gap-3 py-4"><Search className="h-5 w-5 shrink-0 text-[#667e64]" /><input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Найти игрушку, присаду или копошилку…" aria-label="Поисковый запрос" className="w-full bg-transparent text-base text-[#183d33] outline-none placeholder:text-[#656a5e]/70" /><button type="submit" className="shrink-0 rounded-full bg-[#183d33] px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#f6f3eb] hover:bg-[#285447]">Искать</button></form></div>}
      </header>

      {mobileOpen && <div className="fixed inset-0 z-50 min-[1100px]:hidden" role="dialog" aria-modal="true" aria-label="Меню"><button type="button" onClick={() => setMobileOpen(false)} aria-label="Закрыть меню" className="absolute inset-0 bg-[#102b24]/40" /><div className="absolute inset-x-0 top-0 max-h-[90vh] overflow-y-auto rounded-b-3xl bg-[#fffcf6] px-6 pb-8 pt-5 shadow-xl"><div className="flex items-center justify-between"><span className="font-display text-2xl text-[#183d33]">ЗооКрым</span><button type="button" onClick={() => setMobileOpen(false)} className="rounded-full border border-[#e8dfcc] p-2" aria-label="Закрыть меню"><X className="h-5 w-5" /></button></div><nav className="mt-6 grid gap-1" aria-label="Мобильная навигация">{NAV_LINKS.map((link) => <Link key={link.href} href={link.href} onClick={closeMenus} className="font-display flex items-center justify-between border-b border-[#e8dfcc]/70 py-3.5 text-xl text-[#183d33]">{link.label}<ArrowRight className="h-4 w-4 text-[#667e64]" /></Link>)}</nav>{staffUser && <div className="mt-5 rounded-2xl border border-[#e8dfcc] bg-[#f6f3eb] p-4"><p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-[#667e64]">Управление · {ROLE_LABELS[staffUser.role]}</p><div className="grid grid-cols-2 gap-2">{adminLinks.map((item) => { const Icon = item.icon; return <Link key={item.href} href={item.href} onClick={closeMenus} className="flex items-center gap-2 rounded-xl bg-[#fffcf6] px-3 py-2.5 text-xs font-semibold text-[#183d33]"><Icon className="h-4 w-4" />{item.label}</Link>; })}</div><button type="button" onClick={handleLogout} className="mt-3 flex items-center gap-2 px-2 py-2 text-xs font-semibold text-[#b85336]"><LogOut className="h-4 w-4" />Выйти из панели</button></div>}</div></div>}
    </>
  );
}
