/**
 * HANDOFF: корневой server layout.
 * Сессия и редактируемый контент читаются на сервере. Inline-редактор
 * монтируется только при праве content.write; <main id="main"> — цель ссылки
 * «К содержимому». Шрифты подключены локально через @fontsource.
 */
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/cormorant-garamond/wght.css";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "@fontsource-variable/manrope/wght.css";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CartDrawer } from "@/components/cart-drawer";
import { InlineEditor } from "@/components/admin/inline-editor";
import { getSessionUser } from "@/lib/auth";
import { getSiteContentMap } from "@/lib/content";
import { hasPermission } from "@/lib/permissions";

export const metadata: Metadata = {
  title: {
    default: "ЗооКрым — натуральные игрушки, присады и копошилки для попугаев",
    template: "%s — ЗооКрым",
  },
  description:
    "Крымская мастерская натуральных изделий для попугаев: игрушки из дерева и шишек, присады из плодовых веток и конструктор копошилок с луговыми травами.",
  icons: { icon: "/images/zookrym-logo.svg" },
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [sessionUser, content] = await Promise.all([
    getSessionUser(),
    getSiteContentMap(),
  ]);

  const headerStaff = sessionUser
    ? {
        username: sessionUser.username,
        displayName: sessionUser.displayName,
        role: sessionUser.role,
      }
    : null;

  const canInlineEdit = Boolean(
    sessionUser && hasPermission(sessionUser.role, "content.write")
  );

  return (
    <html lang="ru">
      <body className="flex min-h-screen flex-col bg-[#F6F3EB] text-[#23271F] antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-[#183d33] focus:px-5 focus:py-3 focus:text-sm focus:text-[#f6f3eb]">К содержимому</a>
        <SiteHeader staffUser={headerStaff} />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter content={content} />
        <CartDrawer />
        {canInlineEdit && <InlineEditor enabled={canInlineEdit} />}
      </body>
    </html>
  );
}
