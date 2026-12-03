import { NextResponse } from "next/server";
import { listProducts } from "@/lib/products";
import { getSiteContentSettings } from "@/lib/site-content-settings";
import { productFiltersSchema } from "@/lib/validation";

export const runtime = "edge";

export async function GET(request: Request) {
  const settings = await getSiteContentSettings();
  if (!settings.shop_enabled) {
    return NextResponse.json(
      { error: settings.shop_closed_message || "La boutique est temporairement fermée." },
      { status: 503 },
    );
  }

  const { searchParams } = new URL(request.url);
  const query = Object.fromEntries(
    [...new Set(searchParams.keys())].map((key) => {
      const values = searchParams.getAll(key);
      return [key, values.length > 1 ? values : values[0]];
    }),
  );
  const filters = productFiltersSchema.safeParse(query);
  if (!filters.success) {
    return NextResponse.json({ error: "Invalid query parameters", details: filters.error.flatten() }, { status: 400 });
  }

  try {
    const result = await listProducts(filters.data);
    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to list products" },
      { status: 500 },
    );
  }
}
