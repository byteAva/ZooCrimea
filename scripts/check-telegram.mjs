#!/usr/bin/env node
// Verifies Telegram Bot API credentials without printing secrets.
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const values = new Map();

for (const file of [".env.local", ".env"]) {
  const path = resolve(root, file);
  if (!existsSync(path)) continue;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    if (!line || line.trimStart().startsWith("#")) continue;
    const index = line.indexOf("=");
    if (index < 1) continue;
    const key = line.slice(0, index).trim();
    if (!values.has(key)) values.set(key, line.slice(index + 1).trim());
  }
}

const token =
  process.env.TELEGRAM_BOT_TOKEN || values.get("TELEGRAM_BOT_TOKEN") || "";
const chatId =
  process.env.TELEGRAM_CHAT_ID ||
  process.env.TELEGRAM_ADMIN_CHAT_ID ||
  values.get("TELEGRAM_CHAT_ID") ||
  values.get("TELEGRAM_ADMIN_CHAT_ID") ||
  "";

if (!token) {
  console.error("Set TELEGRAM_BOT_TOKEN in .env.");
  process.exit(1);
}

async function checkWithFetch() {
  const response = await fetch(`https://api.telegram.org/bot${token}/getMe`, {
    signal: AbortSignal.timeout(10000),
  });
  return response.json();
}

function checkWithCurl() {
  const commands =
    process.platform === "win32" ? ["curl.exe", "curl"] : ["curl"];
  for (const command of commands) {
    // The token is passed through stdin config so it is not visible in argv.
    const config = [
      `url = "https://api.telegram.org/bot${token}/getMe"`,
      "silent",
      "show_error",
      "max-time = 10",
      "",
    ].join("\n");
    const result = spawnSync(command, ["--config", "-"], {
      input: config,
      encoding: "utf8",
      timeout: 15000,
    });
    if (result.error) continue;
    if (result.status !== 0) continue;
    try {
      return JSON.parse(result.stdout);
    } catch {
      continue;
    }
  }
  return null;
}

let data;
let source;

try {
  data = await checkWithFetch();
  source = "Node.js fetch";
} catch {
  data = checkWithCurl();
  source = "curl";
  if (!data) {
    console.error("Could not reach the Telegram API with fetch or curl.");
    console.error("Check internet/DNS and proxy settings (HTTP_PROXY / HTTPS_PROXY).");
    console.error("Node.js fetch does not automatically use a system proxy; curl can.");
    process.exit(1);
  }
}

if (!data.ok) {
  console.error(`Telegram rejected the token (${source}): ${data.description || "unknown error"}`);
  process.exit(1);
}

console.log(`Bot token OK (${source}): @${data.result?.username || "unknown"}`);
if (!chatId) {
  console.warn("TELEGRAM_CHAT_ID is not set. Notifications stay disabled until it is added.");
} else {
  console.log(`Chat ID configured: ${chatId.length} characters`);
  console.log("Add the bot to the chat and place a test order to confirm delivery.");
}
