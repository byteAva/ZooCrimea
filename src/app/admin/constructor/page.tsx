import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { ensureSeeded } from "@/db/seed";
import { getBuilderData } from "@/lib/constructor";
import { AdminShell } from "@/components/admin/admin-shell";
import { ConstructorManager } from "@/components/admin/constructor-manager";

export const dynamic = "force-dynamic";

export default async function AdminConstructorPage() {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  if (!hasPermission(user.role, "constructor.read")) redirect("/admin/account");

  await ensureSeeded();
  const { bases, fillings } = await getBuilderData(true);

  return (
    <AdminShell
      user={user}
      title="Конструктор копошилки"
      subtitle="Редактирование основ (коробов, подносов) и природных наполнителей прямо из базы данных."
    >
      <ConstructorManager initialBases={bases} initialFillings={fillings} />
    </AdminShell>
  );
}
