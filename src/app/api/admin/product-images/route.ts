import { db } from "@/db";
import { productImages } from "@/db/schema";
import { sql } from "drizzle-orm";
import { recordAudit, requireAdmin } from "@/lib/auth";
import { adminJson } from "@/lib/security";

export const dynamic = "force-dynamic";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(req: Request) {
  const auth = await requireAdmin(req, "products.write");
  if ("error" in auth) return auth.error;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return adminJson({ error: "Ожидается multipart/form-data" }, 400);
  }

  const file = formData.get("file");
  if (!(file instanceof File)) return adminJson({ error: "Файл не найден (поле file)" }, 400);
  if (!ALLOWED_MIME.has(file.type)) return adminJson({ error: "Поддерживаются только JPG, PNG и WebP" }, 400);
  if (file.size <= 0 || file.size > MAX_BYTES) return adminJson({ error: "Размер файла должен быть до 5 МБ" }, 400);

  const buffer = Buffer.from(await file.arrayBuffer());
  const safeFilename = (file.name || "upload.jpg").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  const dataBase64 = buffer.toString("base64");
  let imageId: number;

  try {
    const [created] = await db.insert(productImages).values({
      filename: safeFilename,
      mimeType: file.type,
      sizeBytes: buffer.byteLength,
      dataBase64,
    }).returning({ id: productImages.id });
    imageId = created.id;
  } catch {
    // Preserve compatibility with the previous product_images(content_type, data) table.
    try {
      const result = await db.execute<{ id: number }>(sql`
        INSERT INTO product_images (content_type, data)
        VALUES (${file.type}, ${dataBase64}) RETURNING id
      `);
      const created = result.rows[0];
      if (!created) return adminJson({ error: "Не удалось сохранить изображение" }, 500);
      imageId = created.id;
    } catch {
      return adminJson({ error: "Не удалось сохранить фото в базе данных" }, 500);
    }
  }

  await recordAudit({
    actor: auth.user,
    action: "image.upload",
    targetType: "product_image",
    targetId: imageId,
    details: `${safeFilename} (${Math.round(buffer.byteLength / 1024)} КБ)`,
  });

  return adminJson({ id: imageId, url: `/api/product-images/${imageId}`, filename: safeFilename }, 201);
}
