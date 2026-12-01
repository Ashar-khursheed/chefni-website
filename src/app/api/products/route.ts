import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth";
import { createStoreProduct, listProducts, type ProductInput } from "@/lib/store";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeInactive = searchParams.get("all") === "1";

  if (includeInactive) {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const products = await listProducts({ includeInactive });
  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<ProductInput>;
    if (!body.name?.trim() || !body.summary?.trim() || !body.description?.trim()) {
      return NextResponse.json(
        { error: "Name, summary, and description are required." },
        { status: 400 },
      );
    }

    const product = await createStoreProduct({
      name: body.name,
      slug: body.slug,
      strapline: body.strapline,
      category: body.category,
      summary: body.summary,
      description: body.description,
      price: Number(body.price) || 0,
      compareAtPrice: body.compareAtPrice ? Number(body.compareAtPrice) : null,
      weight: body.weight,
      stock: Number(body.stock) || 0,
      featured: body.featured,
      active: body.active,
      imageUrl: body.imageUrl || "/images/products/noodle-bowl.webp",
      imageAlt: body.imageAlt,
      tone: body.tone,
      facts: body.facts,
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create product." },
      { status: 400 },
    );
  }
}
