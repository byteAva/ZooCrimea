import "dotenv/config";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL не задан в .env");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url });
try {
  await client.connect();
  const res = await client.query("SELECT version(), current_database(), now()");
  console.log("PostgreSQL подключён успешно:", res.rows[0]);
} catch (err) {
  console.error("Не удалось подключиться к PostgreSQL:", err.message);
  process.exit(1);
} finally {
  await client.end().catch(() => {});
}
