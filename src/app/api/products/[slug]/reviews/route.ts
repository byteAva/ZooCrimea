import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { products, reviews } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { isSameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

const reviewSchema = z.object({
  authorName: z.string().trim().min(2, "Укажите ваше имя").max(80),
  birdName: z.string().trim().max(80).optional().or(z.literal("")),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .min(8, "Напишите хотя бы пару слов о товаре")
    .max(1200),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: "Недопустимый источник" }, { status: 403 });
  }

  const { slug } = await context.params;
  const prodRows = await db
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.slug, slug), eq(products.isVisible, true)))
    .limit(1);

  const prod = prodRows[0];
  if (!prod) {
    return NextResponse.json({ error: "Товар не найден" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON" }, { status: 400 });
  }

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Ошибка валидации" },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(reviews)
    .values({
      productId: prod.id,
      authorName: parsed.data.authorName,
      birdName: parsed.data.birdName?.trim() || null,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      isHidden: false,
      verified: false,
    })
    .returning();

  return NextResponse.json({ review: created }, { status: 201 });
}
