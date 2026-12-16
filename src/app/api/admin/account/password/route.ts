import { z } from "zod";
import { db } from "@/db";
import { staffUsers } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  hashPassword,
  recordAudit,
  requireAdmin,
  verifyPassword,
} from "@/lib/auth";
import { adminJson } from "@/lib/security";

export const dynamic = "force-dynamic";

const schema = z.object({
  currentPassword: z.string().min(1, "Введите текущий пароль"),
  newPassword: z.string().min(8, "Новый пароль должен быть от 8 символов").max(200),
});

export async function PATCH(req: Request) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  if (auth.user.isEnvOwner || !auth.user.userId) {
    return adminJson(
      { error: "Пароль владельца задаётся в переменной ADMIN_PASSWORD файла .env" },
      400
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return adminJson({ error: "Некорректный JSON" }, 400);
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return adminJson(
      { error: parsed.error.issues[0]?.message || "Ошибка валидации" },
      400
    );
  }

  const rows = await db
    .select()
    .from(staffUsers)
    .where(eq(staffUsers.id, auth.user.userId))
    .limit(1);
  const staff = rows[0];
  if (!staff || !verifyPassword(parsed.data.currentPassword, staff.passwordHash)) {
    return adminJson({ error: "Текущий пароль указан неверно" }, 400);
  }

  await db
    .update(staffUsers)
    .set({ passwordHash: hashPassword(parsed.data.newPassword) })
    .where(eq(staffUsers.id, staff.id));

  await recordAudit({
    actor: auth.user,
    action: "account.password_change",
    targetType: "staff_user",
    targetId: staff.id,
    details: "Смена собственного пароля",
  });

  return adminJson({ ok: true });
}
