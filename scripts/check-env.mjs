#!/usr/bin/env node
// Checks the local .env without printing secret values.
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const envPath = resolve(root, ".env");
const required = ["DATABASE_URL", "ADMIN_PASSWORD"];

if (!existsSync(envPath)) {
  console.error("Missing .env file. Copy env.template.txt to .env and fill in the values.");
  process.exit(1);
}

const values = new Map();
for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
  if (!line || line.trimStart().startsWith("#")) continue;
  const index = line.indexOf("=");
  if (index < 1) continue;
  values.set(line.slice(0, index).trim(), line.slice(index + 1).trim());
}

let ok = true;
for (const key of required) {
  const value = values.get(key);
  if (!value || value.includes("CHANGE_ME")) {
    console.error(`${key} is missing or still a template value.`);
    ok = false;
  } else {
    console.log(`${key}: OK (${value.length} characters)`);
  }
}

const url = values.get("DATABASE_URL") || "";
if (!/^postgres(ql)?:\/\//.test(url)) {
  console.error("DATABASE_URL must start with postgres:// or postgresql://");
  ok = false;
}

if (!ok) {
  console.error("Fix .env, then restart the site.");
  process.exit(1);
}
console.log("Environment configuration: OK");
