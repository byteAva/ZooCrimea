import { db } from "@/db";
import { products, reviews } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";
import { adminJson } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireAdmin(req, "reviews.read");
  if ("error" in auth) return auth.error;

  await ensureSeeded();

  const rows = await db
    .select({
      id: reviews.id,
      productId: reviews.productId,
      productName: products.name,
      productSlug: products.slug,
      authorName: reviews.authorName,
      birdName: reviews.birdName,
      rating: reviews.rating,
      comment: reviews.comment,
      isHidden: reviews.isHidden,
      verified: reviews.verified,
      createdAt: reviews.createdAt,
    })
    .from(reviews)
    .innerJoin(products, eq(reviews.productId, products.id))
    .orderBy(desc(reviews.createdAt));

  return adminJson({ reviews: rows });
}
