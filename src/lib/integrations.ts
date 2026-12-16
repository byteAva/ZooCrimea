import "server-only";
import type { Order, OrderItem } from "@/db/schema";
import { formatPrice } from "./format";

/**
 * HANDOFF: необязательные уведомления о новых заказах.
 * Telegram (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID), Trello и Bitrix24
 * включаются только при наличии переменных окружения. Вызовы не блокируют
 * ответ /api/orders: ошибка интеграции не должна ломать оформление заказа.
 */
export async function notifyOrderIntegrations(
  order: Order,
  items: OrderItem[]
): Promise<void> {
  const summaryLines = items.map(
    (it) => `• ${it.title} × ${it.quantity} — ${formatPrice(it.unitPrice * it.quantity)}`
  );
  const description = [
    `Заказ: ${order.orderNumber}`,
    `Клиент: ${order.customerName}`,
    `Телефон: ${order.customerPhone}`,
    order.customerEmail ? `Email: ${order.customerEmail}` : null,
    order.customerTelegram ? `Telegram: ${order.customerTelegram}` : null,
    order.comment ? `Комментарий: ${order.comment}` : null,
    "",
    "Состав:",
    ...summaryLines,
    "",
    `Итого: ${formatPrice(order.totalAmount)}`,
  ]
    .filter(Boolean)
    .join("\n");

  const tasks: Promise<unknown>[] = [];

  // Telegram notifications use a bot token and a chat/group id from .env.
  // A dedicated always-on bot process is not required for order alerts.
  const telegramToken = process.env.TELEGRAM_BOT_TOKEN;
  const telegramChatId =
    process.env.TELEGRAM_CHAT_ID || process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (telegramToken && telegramChatId) {
    const maxMessageLength = 4000;
    const message = `🦜 *Новый заказ ЗооКрым*\n${description}`.slice(0, maxMessageLength);
    tasks.push(
      fetch(`https://api.telegram.org/bot${telegramToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: telegramChatId,
          text: message,
          parse_mode: "Markdown",
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(8000),
      }).catch(() => null)
    );
  }

  const trelloKey = process.env.TRELLO_API_KEY;
  const trelloToken = process.env.TRELLO_TOKEN;
  const trelloListId = process.env.TRELLO_LIST_ID;
  if (trelloKey && trelloToken && trelloListId) {
    const params = new URLSearchParams({
      key: trelloKey,
      token: trelloToken,
      idList: trelloListId,
      name: `Заказ ${order.orderNumber} — ${order.customerName} (${formatPrice(order.totalAmount)})`,
      desc: description,
    });
    tasks.push(
      fetch(`https://api.trello.com/1/cards?${params.toString()}`, {
        method: "POST",
      }).catch(() => null)
    );
  }

  const bitrixWebhook = process.env.BITRIX24_WEBHOOK_URL;
  if (bitrixWebhook) {
    const url = `${bitrixWebhook.replace(/\/+$/, "")}/crm.lead.add.json`;
    tasks.push(
      fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fields: {
            TITLE: `ЗооКрым: заказ ${order.orderNumber}`,
            NAME: order.customerName,
            PHONE: [{ VALUE: order.customerPhone, VALUE_TYPE: "WORK" }],
            EMAIL: order.customerEmail
              ? [{ VALUE: order.customerEmail, VALUE_TYPE: "WORK" }]
              : undefined,
            OPPORTUNITY: order.totalAmount,
            CURRENCY_ID: "RUB",
            COMMENTS: description,
          },
        }),
      }).catch(() => null)
    );
  }

  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }
}
