/**
 * HANDOFF: авторизация. Владелец — логин admin + ADMIN_PASSWORD из .env;
 * сотрудники — staff_users с scrypt-хешем. Сессии хранятся в staff_sessions,
 * cookie zk_session HttpOnly. Проверку Origin смотри в lib/security.ts.
 */
import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/db";
import { staffAudit, staffSessions, staffUsers } from "@/db/schema";
import { and, eq, gt, lt } from "drizzle-orm";
import { hasPermission, isStaffRole, type Permission, type StaffRole } from "./permissions";
import { adminJson, isSameOrigin } from "./security";

export const SESSION_COOKIE_NAME = "zk_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface SessionUser {
  sessionId: string;
  userId: number | null;
  isEnvOwner: boolean;
  username: string;
  displayName: string;
  role: StaffRole;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, "hex");
    const derivedBuf = crypto.scryptSync(password, salt, keyBuf.length);
    if (keyBuf.length !== derivedBuf.length) return false;
    return crypto.timingSafeEqual(keyBuf, derivedBuf);
  } catch {
    return false;
  }
}

export function safeEqualString(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, "utf8");
  const bBuf = Buffer.from(b, "utf8");
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSession(params: {
  userId: number | null;
  isEnvOwner: boolean;
  username: string;
  displayName: string;
  role: StaffRole;
}): Promise<{ token: string; expiresAt: Date }> {
  const token = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  // Best-effort cleanup of expired sessions
  await db.delete(staffSessions).where(lt(staffSessions.expiresAt, new Date()));

  await db.insert(staffSessions).values({
    id: tokenHash,
    userId: params.userId,
    isEnvOwner: params.isEnvOwner,
    username: params.username,
    displayName: params.displayName,
    role: params.role,
    expiresAt,
  });

  return { token, expiresAt };
}

export async function destroySession(token: string | undefined): Promise<void> {
  if (!token) return;
  const tokenHash = hashToken(token);
  await db.delete(staffSessions).where(eq(staffSessions.id, tokenHash));
}

export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const tokenHash = hashToken(token);
    const now = new Date();
    const rows = await db
      .select()
      .from(staffSessions)
      .where(and(eq(staffSessions.id, tokenHash), gt(staffSessions.expiresAt, now)))
      .limit(1);

    const session = rows[0];
    if (!session || !isStaffRole(session.role)) return null;

    if (!session.isEnvOwner && session.userId) {
      const userRows = await db
        .select({
          id: staffUsers.id,
          username: staffUsers.username,
          displayName: staffUsers.displayName,
          role: staffUsers.role,
          isActive: staffUsers.isActive,
        })
        .from(staffUsers)
        .where(eq(staffUsers.id, session.userId))
        .limit(1);

      const user = userRows[0];
      if (!user || !user.isActive || !isStaffRole(user.role)) {
        await db.delete(staffSessions).where(eq(staffSessions.id, tokenHash));
        return null;
      }

      return {
        sessionId: session.id,
        userId: user.id,
        isEnvOwner: false,
        username: user.username,
        displayName: user.displayName,
        role: user.role,
      };
    }

    return {
      sessionId: session.id,
      userId: null,
      isEnvOwner: true,
      username: session.username,
      displayName: session.displayName,
      role: session.role,
    };
  } catch {
    return null;
  }
}

export async function requireAdmin(
  req: Request,
  permission?: Permission,
  options?: { checkOrigin?: boolean }
): Promise<{ user: SessionUser } | { error: Response }> {
  if (options?.checkOrigin !== false && req.method !== "GET") {
    if (!isSameOrigin(req)) {
      return { error: adminJson({ error: "Недопустимый источник запроса" }, 403) };
    }
  }

  const user = await getSessionUser();
  if (!user) {
    return { error: adminJson({ error: "Требуется вход в панель" }, 401) };
  }

  if (permission && !hasPermission(user.role, permission)) {
    return { error: adminJson({ error: "Недостаточно прав" }, 403) };
  }

  return { user };
}

export async function recordAudit(params: {
  actor: SessionUser;
  action: string;
  targetType: string;
  targetId?: string | number | null;
  details?: string | null;
}): Promise<void> {
  try {
    await db.insert(staffAudit).values({
      actorUsername: params.actor.username,
      actorRole: params.actor.role,
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId != null ? String(params.targetId) : null,
      details: params.details ?? null,
    });
  } catch {
    // Do not break primary action if audit logging fails
  }
}

export function getSessionCookieOptions(expiresAt: Date, req?: Request) {
  const proto = req?.headers.get("x-forwarded-proto");
  const isHttps =
    proto === "https" ||
    (req ? req.url.startsWith("https://") : false);
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttps,
    path: "/",
    expires: expiresAt,
  };
}
