import { z } from "zod";
import { db } from "@/db";
import { builderBases } from "@/db/schema";
import { eq } from "drizzle-orm";
import { recordAudit, requireAdmin } from "@/lib/auth";
import { getBuilderData } from "@/lib/constructor";
import { ensureSeeded } from "@/db/seed";
import { normalizeImageUrl, slugifyRu } from "@/lib/format";
import { adminJson } from "@/lib/security";

export const dynamic = "force-dynamic";

const baseSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(100).optional().or(z.literal("")),
  description: z.string().trim().max(500).default(""),
  birdSize: z.enum(["small", "medium", "large", "all"]).default("all"),
  dimensions: z.string().trim().max(80).default(""),
  price: z.coerce.number().int().min(1).max(100000),
  maxFillings: z.coerce.number().int().min(1).max(20).default(6),
  imageUrl: z.string().trim().max(500).default("/images/foraging-box.jpg"),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export async function GET(req: Request) {
  const auth = await requireAdmin(req, "constructor.read");
  if ("error" in auth) return auth.error;
  await ensureSeeded();
  const data = await getBuilderData(true);
  return adminJson({ bases: data.bases });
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

  const parsed = baseSchema.safeParse(body);
  if (!parsed.success) {
    return adminJson(
      { error: parsed.error.issues[0]?.message || "Ошибка валидации" },
      400
    );
  }

  const d = parsed.data;
  let slug = (d.slug ? slugifyRu(d.slug) : slugifyRu(d.name)) || `base-${Date.now()}`;
  const conflict = await db
    .select({ id: builderBases.id })
    .from(builderBases)
    .where(eq(builderBases.slug, slug))
    .limit(1);
  if (conflict[0]) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

  const [created] = await db
    .insert(builderBases)
    .values({
      name: d.name,
      slug,
      description: d.description,
      birdSize: d.birdSize,
      dimensions: d.dimensions,
      price: d.price,
      maxFillings: d.maxFillings,
      imageUrl: normalizeImageUrl(d.imageUrl),
      isActive: d.isActive,
      sortOrder: d.sortOrder,
    })
    .returning();

  await recordAudit({
    actor: auth.user,
    action: "builder_base.create",
    targetType: "builder_base",
    targetId: created.id,
    details: created.name,
  });

  return adminJson({ base: created }, 201);
}
