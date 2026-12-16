"use client";

/**
 * HANDOFF: админская оболочка. Вкладка «Заявки» намеренно убрана; заказы
 * открываются компактной кнопкой «Доска» для ролей с правом orders.read.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Package,
  ClipboardList,
  Sparkles,
  MessageSquare,
  FileText,
  Users,
  UserCircle,
  ExternalLink,
} from "lucide-react";
import { hasPermission, ROLE_LABELS, type StaffRole } from "@/lib/permissions";

export function AdminShell({
  user,
  title,
  subtitle,
  action,
  children,
}: {
  user: { username: string; displayName: string; role: StaffRole };
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const tabs = [
    {
      href: "/admin/products",
      label: "Товары",
      icon: Package,
      show: hasPermission(user.role, "products.read"),
    },
    {
      href: "/admin/constructor",
      label: "Конструктор",
      icon: Sparkles,
      show: hasPermission(user.role, "constructor.read"),
    },
    {
      href: "/admin/reviews",
      label: "Отзывы",
      icon: MessageSquare,
      show: hasPermission(user.role, "reviews.read"),
    },
    {
      href: "/admin/content",
      label: "Тексты сайта",
      icon: FileText,
      show: hasPermission(user.role, "content.read"),
    },
    {
      href: "/admin/staff",
      label: "Сотрудники",
      icon: Users,
      show: hasPermission(user.role, "staff.read"),
    },
    {
      href: "/admin/account",
      label: "Аккаунт",
      icon: UserCircle,
      show: true,
    },
  ].filter((t) => t.show);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D6C2A1]/40 bg-[#F2EDE4]/70 px-4 py-3">
        <nav className="flex flex-wrap items-center gap-1.5" aria-label="Разделы панели">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = pathname.startsWith(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#1F2E26] text-[#FAF8F5]"
                    : "text-[#1F2E26]/80 hover:bg-white hover:text-[#1F2E26]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-3 text-xs text-[#5A655E]">
          {hasPermission(user.role, "orders.read") && (
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 rounded-full border border-[#173d32]/25 bg-white px-3 py-1.5 font-semibold text-[#173d32] transition hover:border-[#173d32]"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Доска
            </Link>
          )}
          <span className="hidden sm:inline">
            {user.displayName} · {ROLE_LABELS[user.role]}
          </span>
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-medium text-[#4A6B53] hover:underline"
          >
            На сайт
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>

      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F2E26] sm:text-4xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-[#5A655E]">{subtitle}</p>
          )}
        </div>
        {action && <div>{action}</div>}
      </div>

      {children}
    </div>
  );
}
