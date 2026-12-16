import { redirect } from "next/navigation";
import { db } from "@/db";
import { staffAudit, staffUsers } from "@/db/schema";
import { desc } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { AdminShell } from "@/components/admin/admin-shell";
import { StaffManager } from "@/components/admin/staff-manager";

export const dynamic = "force-dynamic";

export default async function AdminStaffPage() {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  if (!hasPermission(user.role, "staff.read")) redirect("/admin/account");

  const [users, audit] = await Promise.all([
    db
      .select({
        id: staffUsers.id,
        username: staffUsers.username,
        displayName: staffUsers.displayName,
        role: staffUsers.role,
        isActive: staffUsers.isActive,
        lastLoginAt: staffUsers.lastLoginAt,
        createdAt: staffUsers.createdAt,
      })
      .from(staffUsers)
      .orderBy(desc(staffUsers.createdAt)),
    db.select().from(staffAudit).orderBy(desc(staffAudit.createdAt)).limit(100),
  ]);

  return (
    <AdminShell
      user={user}
      title="Сотрудники и журнал"
      subtitle="Управление доступами, ролями и аудит последних действий в панели."
    >
      <StaffManager
        initialUsers={users}
        initialAudit={audit}
        currentRole={user.role}
      />
    </AdminShell>
  );
}
