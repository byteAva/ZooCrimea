import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { ensureSeeded } from "@/db/seed";
import { getAllSiteContentEntries } from "@/lib/content";
import { AdminShell } from "@/components/admin/admin-shell";
import { ContentManager } from "@/components/admin/content-manager";

export const dynamic = "force-dynamic";

export default async function AdminContentPage() {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  if (!hasPermission(user.role, "content.read")) redirect("/admin/account");

  await ensureSeeded();
  const entries = await getAllSiteContentEntries();

  return (
    <AdminShell
      user={user}
      title="Тексты и фото сайта"
      subtitle="Контакты, главная, «О мастерской», подвал и политика ПДн. Также доступно inline-редактирование прямо на страницах сайта."
    >
      <ContentManager initialEntries={entries} />
    </AdminShell>
  );
}
