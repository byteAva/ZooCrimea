import { z } from "zod";
import { db } from "@/db";
import { staffAudit, staffUsers } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { hashPassword, recordAudit, requireAdmin } from "@/lib/auth";
import { adminJson } from "@/lib/security";

export const dynamic = "force-dynamic";

const createStaffSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Логин от 3 символов")
    .max(40)
    .regex(/^[a-z0-9._-]+$/, "Только латиница, цифры, точка, дефис и _"),
  displayName: z.string().trim().min(2, "Укажите имя").max(80),
  password: z.string().min(8, "Пароль от 8 символов").max(200),
  role: z.enum(["admin", "moderator", "owner"]).default("moderator"),
});

export async function GET(req: Request) {
  const auth = await requireAdmin(req, "staff.read");
  if ("error" in auth) return auth.error;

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

  return adminJson({ users, audit });
}

export async function POST(req: Request) {
  const auth = await requireAdmin(req, "staff.write");
  if ("error" in auth) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return adminJson({ error: "Некорректный JSON" }, 400);
  }

  const parsed = createStaffSchema.safeParse(body);
  if (!parsed.success) {
    return adminJson(
      { error: parsed.error.issues[0]?.message || "Ошибка валидации" },
      400
    );
  }

  const d = parsed.data;
  if (d.username === "admin") {
    return adminJson(
      { error: "Логин admin зарезервирован для владельца из .env" },
      400
    );
  }
  if (d.role === "owner" && auth.user.role !== "owner") {
    return adminJson({ error: "Назначать владельца может только владелец" }, 403);
  }

  const existing = await db
    .select({ id: staffUsers.id })
    .from(staffUsers)
    .where(eq(staffUsers.username, d.username))
    .limit(1);
  if (existing[0]) {
    return adminJson({ error: "Сотрудник с таким логином уже существует" }, 409);
  }

  const [created] = await db
    .insert(staffUsers)
    .values({
      username: d.username,
      displayName: d.displayName,
      passwordHash: hashPassword(d.password),
      role: d.role,
      isActive: true,
    })
    .returning({
      id: staffUsers.id,
      username: staffUsers.username,
      displayName: staffUsers.displayName,
      role: staffUsers.role,
      isActive: staffUsers.isActive,
      createdAt: staffUsers.createdAt,
    });

  await recordAudit({
    actor: auth.user,
    action: "staff.create",
    targetType: "staff_user",
    targetId: created.id,
    details: `${created.username} (${created.role})`,
  });

  return adminJson({ user: created }, 201);
}
