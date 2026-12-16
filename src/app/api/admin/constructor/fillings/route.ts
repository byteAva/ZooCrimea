import { z } from "zod";
import { db } from "@/db";
import { builderFillings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { recordAudit, requireAdmin } from "@/lib/auth";
import { getBuilderData } from "@/lib/constructor";
import { ensureSeeded } from "@/db/seed";
import { normalizeImageUrl, slugifyRu } from "@/lib/format";
import { adminJson } from "@/lib/security";

export const dynamic = "force-dynamic";

const fillingSchema = z.object({
  name: z.string().trim().min(2).max(140),
  slug: z.string().trim().max(100).optional().or(z.literal("")),
  category: z.enum(["herbs", "wood", "cones", "treats", "texture"]).default("herbs"),
  description: z.string().trim().max(500).default(""),
  price: z.coerce.number().int().min(1).max(100000),
  weightGrams: z.coerce.number().int().min(1).max(5000).default(30),
  imageUrl: z.string().trim().max(500).default("/images/herbs-mix.jpg"),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export async function GET(req: Request) {
  const auth = await requireAdmin(req, "constructor.read");
  if ("error" in auth) return auth.error;
  await ensureSeeded();
  const data = await getBuilderData(true);
  return adminJson({ fillings: data.fillings });
}

export async function POST(req: Request) {
  const auth = await requireAdmin(req, "constructor.write");
  if ("error" in auth) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return adminJson({ error: "Некорректный JSON" }, 400);
  }

  const parsed = fillingSchema.safeParse(body);
  if (!parsed.success) {
    return adminJson(
      { error: parsed.error.issues[0]?.message || "Ошибка валидации" },
      400
    );
  }

  const d = parsed.data;
  let slug = (d.slug ? slugifyRu(d.slug) : slugifyRu(d.name)) || `filling-${Date.now()}`;
  const conflict = await db
    .select({ id: builderFillings.id })
    .from(builderFillings)
    .where(eq(builderFillings.slug, slug))
    .limit(1);
  if (conflict[0]) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

  const [created] = await db
    .insert(builderFillings)
    .values({
      name: d.name,
      slug,
      category: d.category,
      description: d.description,
      price: d.price,
      weightGrams: d.weightGrams,
      imageUrl: normalizeImageUrl(d.imageUrl),
      isActive: d.isActive,
      sortOrder: d.sortOrder,
    })
    .returning();

  await recordAudit({
    actor: auth.user,
    action: "builder_filling.create",
    targetType: "builder_filling",
    targetId: created.id,
    details: created.name,
  });

  return adminJson({ filling: created }, 201);
}
