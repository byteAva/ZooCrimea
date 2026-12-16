import { z } from "zod";
import { db } from "@/db";
import { staffSessions, staffUsers } from "@/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword, recordAudit, requireAdmin } from "@/lib/auth";
import { adminJson } from "@/lib/security";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  displayName: z.string().trim().min(2).max(80).optional(),
  role: z.enum(["owner", "admin", "moderator"]).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8, "Пароль от 8 символов").max(200).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(req, "staff.write");
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const numId = Number.parseInt(id, 10);
  if (!Number.isFinite(numId) || numId <= 0) {
    return adminJson({ error: "Некорректный ID" }, 400);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return adminJson({ error: "Некорректный JSON" }, 400);
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return adminJson(
      { error: parsed.error.issues[0]?.message || "Ошибка валидации" },
      400
    );
  }

  const targetRows = await db
    .select()
    .from(staffUsers)
    .where(eq(staffUsers.id, numId))
    .limit(1);
  const target = targetRows[0];
  if (!target) return adminJson({ error: "Сотрудник не найден" }, 404);

  if (
    (target.role === "owner" || parsed.data.role === "owner") &&
    auth.user.role !== "owner"
  ) {
    return adminJson({ error: "Недостаточно прав для изменения владельца" }, 403);
  }

  if (auth.user.userId === numId && parsed.data.isActive === false) {
    return adminJson({ error: "Нельзя отключить собственный аккаунт" }, 400);
  }

  const patch: Partial<typeof staffUsers.$inferInsert> = {};
  if (parsed.data.displayName !== undefined) patch.displayName = parsed.data.displayName;
  if (parsed.data.role !== undefined) patch.role = parsed.data.role;
  if (parsed.data.isActive !== undefined) patch.isActive = parsed.data.isActive;
  if (parsed.data.password !== undefined) {
    patch.passwordHash = hashPassword(parsed.data.password);
  }

  const [updated] = await db
    .update(staffUsers)
    .set(patch)
    .where(eq(staffUsers.id, numId))
    .returning({
      id: staffUsers.id,
      username: staffUsers.username,
      displayName: staffUsers.displayName,
      role: staffUsers.role,
      isActive: staffUsers.isActive,
      lastLoginAt: staffUsers.lastLoginAt,
      createdAt: staffUsers.createdAt,
    });

  // Revoke sessions if deactivated or password reset
  if (parsed.data.isActive === false || parsed.data.password !== undefined) {
    await db.delete(staffSessions).where(eq(staffSessions.userId, numId));
  }

  await recordAudit({
    actor: auth.user,
    action: "staff.update",
    targetType: "staff_user",
    targetId: updated.id,
    details: `${updated.username}: ${Object.keys(parsed.data).join(", ")}`,
  });

  return adminJson({ user: updated });
}
