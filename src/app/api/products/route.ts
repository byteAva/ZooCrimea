import { NextResponse } from "next/server";
import { getCatalogProducts, type CatalogFilters } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const sortRaw = searchParams.get("sort");
  const sort =
    sortRaw === "price_asc" ||
    sortRaw === "price_desc" ||
    sortRaw === "rating" ||
    sortRaw === "newest" ||
    sortRaw === "featured"
      ? sortRaw
      : "featured";

  const minPriceRaw = searchParams.get("minPrice");
  const maxPriceRaw = searchParams.get("maxPrice");

  const filters: CatalogFilters = {
    category: searchParams.get("category") || undefined,
    birdSize: searchParams.get("birdSize") || undefined,
    material: searchParams.get("material") || undefined,
    minPrice: minPriceRaw ? Number(minPriceRaw) : undefined,
    maxPrice: maxPriceRaw ? Number(maxPriceRaw) : undefined,
    inStock: searchParams.get("inStock") === "1" || searchParams.get("inStock") === "true",
    search: searchParams.get("q") || undefined,
    sort,
  };

  const items = await getCatalogProducts(filters);
  return NextResponse.json({ products: items });
}
