#!/usr/bin/env node
// Creates the target PostgreSQL database if it does not exist.
import pg from "pg";

const config = {
  host: process.env.PGHOST || "127.0.0.1",
  port: Number.parseInt(process.env.PGPORT || "5432", 10),
  user: process.env.PGUSER || "postgres",
  password: process.env.PGPASSWORD || "",
};

const database = process.env.PGDATABASE || "app_db";
if (!/^[A-Za-z0-9_]+$/.test(database)) {
  console.error("Invalid database name. Use letters, digits and underscores only.");
  process.exit(1);
}

const client = new pg.Client({ ...config, database: "postgres" });

try {
  await client.connect();
  const found = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [database]);
  if (found.rowCount === 0) {
    await client.query(`CREATE DATABASE "${database}"`);
    console.log(`Database created: ${database}`);
  } else {
    console.log(`Database already exists: ${database}`);
  }
} catch (error) {
  console.error(`Could not prepare database: ${error.message}`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
