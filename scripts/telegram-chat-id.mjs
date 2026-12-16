#!/usr/bin/env node
// Finds Telegram chat IDs from the bot's recent updates (no third-party bots needed).
// 1. Send /start to your bot in a private chat, OR post a message in the group /
//    channel where the bot is a member (for channels the bot must be an admin).
// 2. Run: node scripts/telegram-chat-id.mjs
// Optional: node scripts/telegram-chat-id.mjs --test  (sends a test message
// to TELEGRAM_CHAT_ID from .env to confirm that order notifications will arrive)
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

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

const token = process.env.TELEGRAM_BOT_TOKEN || values.get("TELEGRAM_BOT_TOKEN") || "";
const chatId = process.env.TELEGRAM_CHAT_ID || values.get("TELEGRAM_CHAT_ID") || "";

if (!token) {
  console.error("TELEGRAM_BOT_TOKEN is not set. Add it to .env first.");
  process.exit(1);
}

async function api(method, body) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  return response.json();
}

if (process.argv.includes("--test")) {
  if (!chatId) {
    console.error("TELEGRAM_CHAT_ID is not set. Find it first, then rerun with --test.");
    process.exit(1);
  }
  const result = await api("sendMessage", {
    chat_id: chatId,
    text: "✅ Тестовое уведомление ЗооКрым: заказы будут приходить в этот чат.",
  });
  if (!result.ok) {
    console.error(`Could not send the test message: ${result.description || "unknown error"}`);
    console.error("Make sure the bot is a member of the chat (and an admin for channels).");
    process.exit(1);
  }
  console.log(`Test message sent to chat ${chatId}.`);
  process.exit(0);
}

const data = await api("getUpdates");
if (!data.ok) {
  console.error(`Telegram error: ${data.description || "unknown error"}`);
  if (data.error_code === 409) {
    console.error("A webhook is set for this bot, so getUpdates is unavailable. Delete the webhook first.");
  } else if (data.error_code === 401) {
    console.error("The bot token was rejected. Check TELEGRAM_BOT_TOKEN.");
  }
  process.exit(1);
}

const chats = new Map();
for (const update of data.result || []) {
  const message = update.message || update.edited_message || update.channel_post || update.callback_query?.message;
  if (!message?.chat) continue;
  const chat = message.chat;
  const previous = chats.get(chat.id);
  chats.set(chat.id, {
    ...chat,
    date: Math.max(previous?.date || 0, message.date || 0),
    from: message.from?.username ? `@${message.from.username}` : message.from?.first_name,
  });
}

if (chats.size === 0) {
  console.log("No recent messages found for this bot.");
  console.log("1. Open a private chat with your bot and send /start,");
  console.log("   or post a message in the group / channel where the bot is added.");
  console.log("2. Run this script again within a few minutes.");
  process.exit(0);
}

console.log("Chats that recently wrote to your bot:");
for (const chat of [...chats.values()].sort((a, b) => b.date - a.date)) {
  const type = { private: "private chat", group: "group", supergroup: "supergroup", channel: "channel" }[chat.type] || chat.type;
  const title = chat.title || [chat.first_name, chat.last_name].filter(Boolean).join(" ") || "";
  const username = chat.username ? ` (@${chat.username})` : "";
  const when = new Date(chat.date * 1000).toLocaleString("ru-RU");
  console.log(`  ${chat.id}  ${type}: ${title}${username}  — last message ${when}${chat.from ? ` from ${chat.from}` : ""}`);
}
console.log("");
console.log("Copy the needed id into .env as TELEGRAM_CHAT_ID=<id>.");
console.log("Group ids are negative; channel ids usually start with -100. Keep the minus sign.");
console.log("Then verify delivery: node scripts/telegram-chat-id.mjs --test");
