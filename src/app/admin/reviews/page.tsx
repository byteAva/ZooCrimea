import { redirect } from "next/navigation";
import { db } from "@/db";
import { products, reviews } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { ensureSeeded } from "@/db/seed";
import { AdminShell } from "@/components/admin/admin-shell";
import { ReviewsManager } from "@/components/admin/reviews-manager";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  if (!hasPermission(user.role, "reviews.read")) redirect("/admin/account");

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

  return (
    <AdminShell
      user={user}
      title="Модерация отзывов"
      subtitle="Скрытые отзывы не отображаются на сайте и не участвуют в расчёте рейтинга."
    >
      <ReviewsManager
        initialReviews={rows}
        canPurgeDemo={hasPermission(user.role, "reviews.purge_demo")}
      />
    </AdminShell>
  );
}
