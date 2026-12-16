import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { staffUsers } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  createSession,
  getSessionCookieOptions,
  recordAudit,
  safeEqualString,
  verifyPassword,
} from "@/lib/auth";
import { isStaffRole } from "@/lib/permissions";
import {
  adminJson,
  checkLoginRateLimit,
  getClientIp,
  isSameOrigin,
  NO_STORE_HEADERS,
  resetLoginRateLimit,
} from "@/lib/security";

export const dynamic = "force-dynamic";

const loginSchema = z.object({
  username: z.string().trim().min(1, "Введите логин").max(80),
  password: z.string().min(1, "Введите пароль").max(200),
});

export async function POST(req: Request) {
  if (!isSameOrigin(req)) {
    return adminJson({ error: "Недопустимый источник запроса" }, 403);
  }

  const ip = getClientIp(req);
  const limit = checkLoginRateLimit(ip);
  if (!limit.allowed) {
    return adminJson(
      {
        error: `Слишком много попыток входа. Повторите через ${Math.ceil(limit.retryAfterSec / 60)} мин.`,
      },
      429
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return adminJson({ error: "Некорректный JSON" }, 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return adminJson(
      { error: parsed.error.issues[0]?.message || "Заполните логин и пароль" },
      400
    );
  }

  const { username, password } = parsed.data;
  const normalizedUsername = username.toLowerCase();

  // 1. Check .env owner account (username "admin")
  const envAdminPassword = process.env.ADMIN_PASSWORD;
  if (
    normalizedUsername === "admin" &&
    envAdminPassword &&
    envAdminPassword.length >= 8 &&
    safeEqualString(password, envAdminPassword)
  ) {
    resetLoginRateLimit(ip);
    const { token, expiresAt } = await createSession({
      userId: null,
      isEnvOwner: true,
      username: "admin",
      displayName: "Владелец мастерской",
      role: "owner",
    });

    await recordAudit({
      actor: {
        sessionId: "login",
        userId: null,
        isEnvOwner: true,
        username: "admin",
        displayName: "Владелец мастерской",
        role: "owner",
      },
      action: "auth.login",
      targetType: "session",
      details: `Вход владельца (IP: ${ip})`,
    });

    const res = NextResponse.json(
      {
        user: {
          username: "admin",
          displayName: "Владелец мастерской",
          role: "owner",
          isEnvOwner: true,
        },
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
    res.cookies.set({
      ...getSessionCookieOptions(expiresAt, req),
      value: token,
    });
    return res;
  }

  // 2. Check staff_users table
  const rows = await db
    .select()
    .from(staffUsers)
    .where(eq(staffUsers.username, normalizedUsername))
    .limit(1);

  const staff = rows[0];
  if (
    !staff ||
    !staff.isActive ||
    !isStaffRole(staff.role) ||
    !verifyPassword(password, staff.passwordHash)
  ) {
    return adminJson({ error: "Неверный логин или пароль" }, 401);
  }

  resetLoginRateLimit(ip);

  await db
    .update(staffUsers)
    .set({ lastLoginAt: new Date() })
    .where(eq(staffUsers.id, staff.id));

  const { token, expiresAt } = await createSession({
    userId: staff.id,
    isEnvOwner: false,
    username: staff.username,
    displayName: staff.displayName,
    role: staff.role,
  });

  await recordAudit({
    actor: {
      sessionId: "login",
      userId: staff.id,
      isEnvOwner: false,
      username: staff.username,
      displayName: staff.displayName,
      role: staff.role,
    },
    action: "auth.login",
    targetType: "session",
    details: `Вход сотрудника (IP: ${ip})`,
  });

  const res = NextResponse.json(
    {
      user: {
        id: staff.id,
        username: staff.username,
        displayName: staff.displayName,
        role: staff.role,
        isEnvOwner: false,
      },
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
  res.cookies.set({
    ...getSessionCookieOptions(expiresAt, req),
    value: token,
  });
  return res;
}
