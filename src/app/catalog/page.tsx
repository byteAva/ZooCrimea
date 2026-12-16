/**
 * HANDOFF: каталог. Сервер отдаёт товары/категории/материалы, а фильтры,
 * поиск и сортировка живут в CatalogClient и синхронизируются с URL.
 */
import type { Metadata } from "next";
import { Suspense } from "react";
import { getAllMaterials, getCatalogProducts, getCategories } from "@/lib/catalog";
import { CatalogClient } from "@/components/catalog-client";

export const metadata: Metadata = {
  title: "Каталог",
  description: "Каталог натуральных игрушек, присад, игровых стендов, готовых копошилок и крымских травяных сборов для попугаев.",
};

export const dynamic = "force-dynamic";

export default async function CatalogPage() {
  const [products, categories, materials] = await Promise.all([
    getCatalogProducts({ sort: "featured" }),
    getCategories(),
    getAllMaterials(),
  ]);

  return (
    <Suspense fallback={<div className="studio-container py-24 text-center text-sm text-[#78837a]">Загрузка каталога...</div>}>
      <CatalogClient initialProducts={products} categories={categories} materials={materials} />
    </Suspense>
  );
}
