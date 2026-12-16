import path from "node:path";
import { redirect } from "next/navigation";
import { desc, sql } from "drizzle-orm";
import { db } from "@/db";
import { archiveExports } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import {
  findMaxArchiveVersionInDir,
  readArchiveVersionFile,
} from "@/lib/archive";
import { AdminShell } from "@/components/admin/admin-shell";
import { AccountManager } from "@/components/admin/account-manager";

export const dynamic = "force-dynamic";

export default async function AdminAccountPage() {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");

  let archiveInfo: {
    nextVersion: number;
    history: (typeof archiveExports.$inferSelect)[];
  } | null = null;

  if (hasPermission(user.role, "archive.download")) {
    const rootDir = process.cwd();
    try {
      const [dbRow, history, fileVer, rootZipVer, archivesZipVer] =
        await Promise.all([
          db
            .select({
              maxVer: sql<number>`coalesce(max(${archiveExports.version}), 0)::int`,
            })
            .from(archiveExports),
          db
            .select()
            .from(archiveExports)
            .orderBy(desc(archiveExports.version))
            .limit(10),
          readArchiveVersionFile(rootDir),
          findMaxArchiveVersionInDir(rootDir),
          findMaxArchiveVersionInDir(path.join(rootDir, "archives")),
        ]);

      const current = Math.max(
        dbRow[0]?.maxVer ?? 0,
        fileVer,
        rootZipVer,
        archivesZipVer
      );
      archiveInfo = { nextVersion: current + 1, history };
    } catch {
      const fileVer = await readArchiveVersionFile(rootDir);
      archiveInfo = { nextVersion: fileVer + 1, history: [] };
    }
  }

  return (
    <AdminShell
      user={user}
      title="Мой аккаунт"
      subtitle="Профиль сотрудника, активные права, смена пароля и выгрузка архива проекта."
    >
      <AccountManager
        user={{
          username: user.username,
          displayName: user.displayName,
          role: user.role,
          isEnvOwner: user.isEnvOwner,
        }}
        archiveInfo={archiveInfo}
      />
    </AdminShell>
  );
}
