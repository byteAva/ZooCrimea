import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureSeeded } from "@/db/seed";
import { calculateBuilderQuote, getBuilderData } from "@/lib/constructor";

export const dynamic = "force-dynamic";

const quoteSchema = z.object({
  baseId: z.coerce.number().int().positive(),
  fillings: z
    .array(
      z.object({
        id: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().min(1).max(10),
      })
    )
    .min(1, "Выберите хотя бы один наполнитель"),
  birdName: z.string().max(60).optional(),
  note: z.string().max(240).optional(),
});

export async function POST(req: Request) {
  await ensureSeeded();
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON" }, { status: 400 });
  }

  const parsed = quoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Ошибка данных" },
      { status: 400 }
    );
  }

  try {
    const data = await getBuilderData(false);
    const quote = calculateBuilderQuote(data, parsed.data);
    return NextResponse.json(quote);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Ошибка расчёта" },
      { status: 400 }
    );
  }
}
