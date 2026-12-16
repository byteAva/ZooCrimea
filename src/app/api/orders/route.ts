/**
 * HANDOFF: создание заказа. Цены пересчитываются на сервере по БД, запись
 * заказа и позиций идёт в транзакции, остатки уменьшаются атомарно, затем
 * fire-and-forth вызываются уведомления (Telegram/Trello/Bitrix24).
 */
import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { z } from "zod";
import { db } from "@/db";
import {
  orderItems,
  orders,
  products,
  type CustomBoxConfig,
} from "@/db/schema";
import { and, eq, inArray, sql } from "drizzle-orm";
import { ensureSeeded } from "@/db/seed";
import { calculateBuilderQuote, getBuilderData } from "@/lib/constructor";
import { isSameOrigin } from "@/lib/security";
import { normalizeImageUrl } from "@/lib/format";
import { notifyOrderIntegrations } from "@/lib/integrations";

export const dynamic = "force-dynamic";

const orderItemSchema = z.discriminatedUnion("itemType", [
  z.object({
    itemType: z.literal("product"),
    productId: z.coerce.number().int().positive(),
    quantity: z.coerce.number().int().min(1).max(50),
  }),
  z.object({
    itemType: z.literal("custom_box"),
    quantity: z.coerce.number().int().min(1).max(10),
    baseId: z.coerce.number().int().positive(),
    fillings: z
      .array(
        z.object({
          id: z.coerce.number().int().positive(),
          quantity: z.coerce.number().int().min(1).max(10),
        })
      )
      .min(1),
    birdName: z.string().max(60).optional(),
    note: z.string().max(240).optional(),
  }),
]);

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, "Укажите ваше имя").max(120),
  customerPhone: z
    .string()
    .trim()
    .min(6, "Укажите корректный номер телефона")
    .max(40),
  customerEmail: z
    .string()
    .trim()
    .email("Некорректный email")
    .max(120)
    .optional()
    .or(z.literal("")),
  customerTelegram: z.string().trim().max(80).optional().or(z.literal("")),
  comment: z.string().trim().max(1000).optional().or(z.literal("")),
  items: z.array(orderItemSchema).min(1, "Корзина пуста").max(30),
});

function generateOrderNumber(): string {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = crypto.randomInt(1000, 9999);
  return `ZK-${y}${m}${d}-${rand}`;
}

export async function POST(req: Request) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: "Недопустимый источник" }, { status: 403 });
  }

  await ensureSeeded();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON" }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Проверьте поля формы" },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // Fetch referenced products and builder data
  const productIds = Array.from(
    new Set(
      data.items
        .filter((i): i is Extract<typeof i, { itemType: "product" }> => i.itemType === "product")
        .map((i) => i.productId)
    )
  );

  const hasCustom = data.items.some((i) => i.itemType === "custom_box");

  const [dbProducts, builderData] = await Promise.all([
    productIds.length > 0
      ? db
          .select()
          .from(products)
          .where(and(inArray(products.id, productIds), eq(products.isVisible, true)))
      : Promise.resolve([]),
    hasCustom ? getBuilderData(false) : Promise.resolve(null),
  ]);

  const prodMap = new Map(dbProducts.map((p) => [p.id, p]));

  const preparedItems: Array<{
    productId: number | null;
    itemType: "product" | "custom_box";
    title: string;
    unitPrice: number;
    quantity: number;
    imageUrl: string | null;
    configJson: CustomBoxConfig | null;
  }> = [];

  let totalAmount = 0;

  try {
    for (const item of data.items) {
      if (item.itemType === "product") {
        const prod = prodMap.get(item.productId);
        if (!prod) {
          return NextResponse.json(
            { error: "Один из товаров больше недоступен" },
            { status: 400 }
          );
        }
        if (prod.stock < item.quantity) {
          return NextResponse.json(
            {
              error:
                prod.stock === 0
                  ? `Товар «${prod.name}» закончился`
                  : `Для товара «${prod.name}» доступно только ${prod.stock} шт.`,
            },
            { status: 400 }
          );
        }
        const firstImage = Array.isArray(prod.images) ? prod.images[0] : undefined;
        preparedItems.push({
          productId: prod.id,
          itemType: "product",
          title: prod.name,
          unitPrice: prod.price,
          quantity: item.quantity,
          imageUrl: normalizeImageUrl(firstImage),
          configJson: null,
        });
        totalAmount += prod.price * item.quantity;
      } else {
        if (!builderData) {
          return NextResponse.json(
            { error: "Конструктор временно недоступен" },
            { status: 400 }
          );
        }
        const quote = calculateBuilderQuote(builderData, {
          baseId: item.baseId,
          fillings: item.fillings,
          birdName: item.birdName,
          note: item.note,
        });
        const base = builderData.bases.find((b) => b.id === item.baseId);
        const title = quote.config.birdName
          ? `Копошилка для ${quote.config.birdName}`
          : `Собранная копошилка (${quote.config.baseName})`;
        preparedItems.push({
          productId: null,
          itemType: "custom_box",
          title,
          unitPrice: quote.unitPrice,
          quantity: item.quantity,
          imageUrl: normalizeImageUrl(base?.imageUrl ?? "/images/foraging-box.jpg"),
          configJson: quote.config,
        });
        totalAmount += quote.unitPrice * item.quantity;
      }
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Ошибка проверки состава" },
      { status: 400 }
    );
  }

  const orderNumber = generateOrderNumber();

  const result = await db.transaction(async (tx) => {
    const [createdOrder] = await tx
      .insert(orders)
      .values({
        orderNumber,
        customerName: data.customerName,
        customerPhone: data.customerPhone,
        customerEmail: data.customerEmail?.trim() || null,
        customerTelegram: data.customerTelegram?.trim() || null,
        comment: data.comment?.trim() || null,
        status: "new",
        totalAmount,
      })
      .returning();

    const createdItems = await tx
      .insert(orderItems)
      .values(
        preparedItems.map((it) => ({
          orderId: createdOrder.id,
          productId: it.productId,
          itemType: it.itemType,
          title: it.title,
          unitPrice: it.unitPrice,
          quantity: it.quantity,
          imageUrl: it.imageUrl,
          configJson: it.configJson,
        }))
      )
      .returning();

    // Decrement product stock atomically
    for (const it of preparedItems) {
      if (it.itemType === "product" && it.productId) {
        await tx
          .update(products)
          .set({
            stock: sql`GREATEST(0, ${products.stock} - ${it.quantity})`,
            updatedAt: new Date(),
          })
          .where(eq(products.id, it.productId));
      }
    }

    return { order: createdOrder, items: createdItems };
  });

  // Fire optional CRM/Trello webhooks without blocking order response
  void notifyOrderIntegrations(result.order, result.items);

  return NextResponse.json(
    { orderNumber: result.order.orderNumber, totalAmount: result.order.totalAmount },
    { status: 201 }
  );
}
