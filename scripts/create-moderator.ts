import "dotenv/config";
import crypto from "node:crypto";
import { db, pool } from "../src/db";
import { staffUsers } from "../src/db/schema";
import { eq } from "drizzle-orm";

/**
 * Идемпотентное создание учётной записи модератора.
 * После первого входа обязательно смените пароль в разделе «Мой аккаунт» (/admin/account)
 * или передайте собственный через переменную окружения MODERATOR_PASSWORD.
 */
const USERNAME = "moderator";
const DISPLAY_NAME = "Модератор ЗооКрым";
const DEFAULT_PASSWORD = process.env.MODERATOR_PASSWORD || "ZooKrymMod2026!";

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function main() {
  const existing = await db
    .select({ id: staffUsers.id })
    .from(staffUsers)
    .where(eq(staffUsers.username, USERNAME))
    .limit(1);

  if (existing[0]) {
    console.log(`Пользователь "${USERNAME}" уже существует (id=${existing[0].id}).`);
    return;
  }

  const [created] = await db
    .insert(staffUsers)
    .values({
      username: USERNAME,
      displayName: DISPLAY_NAME,
      passwordHash: hashPassword(DEFAULT_PASSWORD),
      role: "moderator",
      isActive: true,
    })
    .returning({ id: staffUsers.id, username: staffUsers.username });

  console.log(
    `Создан модератор "${created.username}" (id=${created.id}). После входа смените пароль в /admin/account.`
  );
}

main()
  .catch((err) => {
    console.error("Ошибка создания модератора:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
