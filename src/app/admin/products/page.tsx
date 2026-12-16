import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { getCatalogProducts, getCategories } from "@/lib/catalog";
import { AdminShell } from "@/components/admin/admin-shell";
import { ProductsManager } from "@/components/admin/products-manager";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  if (!hasPermission(user.role, "products.read")) redirect("/admin/account");

  const [products, categories] = await Promise.all([
    getCatalogProducts({ includeHidden: true, sort: "newest" }),
    getCategories(),
  ]);

  return (
    <AdminShell
      user={user}
      title="Товары"
      subtitle="Создание, редактирование, остатки, фотографии и видимость на витрине."
    >
      <ProductsManager initialProducts={products} categories={categories} />
    </AdminShell>
  );
}
