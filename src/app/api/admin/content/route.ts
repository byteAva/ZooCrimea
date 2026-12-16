import { z } from "zod";
import { db } from "@/db";
import { siteContent } from "@/db/schema";
import { eq } from "drizzle-orm";
import { recordAudit, requireAdmin } from "@/lib/auth";
import {
  DEFAULT_SITE_CONTENT,
  getAllSiteContentEntries,
} from "@/lib/content";
import { ensureSeeded } from "@/db/seed";
import { adminJson } from "@/lib/security";

export const dynamic = "force-dynamic";

const singleUpdateSchema = z.object({
  key: z.string().trim().min(1).max(80),
  value: z.string().max(15000),
});

const batchUpdateSchema = z.object({
  entries: z.array(singleUpdateSchema).min(1).max(100),
});

export async function GET(req: Request) {
  const auth = await requireAdmin(req, "content.read");
  if ("error" in auth) return auth.error;

  await ensureSeeded();
  const entries = await getAllSiteContentEntries();
  return adminJson({ entries });
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin(req, "content.write");
  if ("error" in auth) return auth.error;

  await ensureSeeded();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return adminJson({ error: "Некорректный JSON" }, 400);
  }

  let updates: Array<{ key: string; value: string }> = [];
  const batchParsed = batchUpdateSchema.safeParse(body);
  if (batchParsed.success) {
    updates = batchParsed.data.entries;
  } else {
    const singleParsed = singleUpdateSchema.safeParse(body);
    if (!singleParsed.success) {
      return adminJson({ error: "Некорректный формат обновления" }, 400);
    }
    updates = [singleParsed.data];
  }

  const defaultMeta = new Map(DEFAULT_SITE_CONTENT.map((d) => [d.key, d]));
  const updatedKeys: string[] = [];

  for (const item of updates) {
    const existing = await db
      .select()
      .from(siteContent)
      .where(eq(siteContent.key, item.key))
      .limit(1);

    if (existing[0]) {
      await db
        .update(siteContent)
        .set({ value: item.value, updatedAt: new Date() })
        .where(eq(siteContent.key, item.key));
    } else {
      const meta = defaultMeta.get(item.key);
      await db.insert(siteContent).values({
        key: item.key,
        value: item.value,
        label: meta?.label ?? item.key,
        group: meta?.group ?? "general",
        fieldType: meta?.fieldType ?? "text",
        updatedAt: new Date(),
      });
    }
    updatedKeys.push(item.key);
  }

  await recordAudit({
    actor: auth.user,
    action: "content.update",
    targetType: "site_content",
    targetId: updatedKeys.length === 1 ? updatedKeys[0] : null,
    details: `Обновлено полей: ${updatedKeys.join(", ").slice(0, 180)}`,
  });

  return adminJson({ ok: true, updatedKeys });
}
