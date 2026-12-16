import { NextResponse } from "next/server";
import { db } from "@/db";
import { productImages } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

const ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) {
    return NextResponse.json({ error: "Некорректный ID" }, { status: 400 });
  }
  const numId = Number(id);
  let image: { mimeType: string; dataBase64: string } | undefined;
  let querySucceeded = false;
  let currentRowExists = false;

  try {
    const [row] = await db.select({ mimeType: productImages.mimeType, dataBase64: productImages.dataBase64 })
      .from(productImages).where(eq(productImages.id, numId)).limit(1);
    querySucceeded = true;
    currentRowExists = Boolean(row);
    if (row && typeof row.dataBase64 === "string" && row.dataBase64) image = row;
  } catch {
    // Older databases stored the same base64 image in content_type / data.
  }

  if (!image && (!querySucceeded || currentRowExists)) {
    try {
      const result = await db.execute<{ content_type: string; data: string }>(sql`
        SELECT content_type, data FROM product_images WHERE id = ${numId} LIMIT 1
      `);
      querySucceeded = true;
      const legacy = result.rows[0];
      if (legacy && typeof legacy.data === "string" && legacy.data) {
        image = { mimeType: legacy.content_type, dataBase64: legacy.data };
      }
    } catch {
      // A new-format database has no legacy columns; do not expose database details.
    }
  }

  if (!image) {
    return NextResponse.json(
      { error: querySucceeded ? "Изображение не найдено" : "Не удалось прочитать изображение из базы" },
      { status: querySucceeded ? 404 : 503 }
    );
  }

  const base64 = image.dataBase64.replace(/^data:image\/[a-z0-9.+-]+;base64,/i, "");
  const buffer = Buffer.from(base64, "base64");
  if (buffer.length === 0) return NextResponse.json({ error: "Изображение повреждено" }, { status: 404 });
  const contentType = ALLOWED_MIMES.has(image.mimeType) ? image.mimeType : "application/octet-stream";

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(buffer.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
