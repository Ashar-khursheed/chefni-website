import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth";
import { createCoupon, deleteCoupon, listCoupons, toggleCoupon } from "@/lib/store";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const coupons = await listCoupons();
  return NextResponse.json({ coupons });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as {
      code?: string;
      type?: "percent" | "fixed";
      value?: number;
      minOrder?: number;
    };
    const coupon = await createCoupon({
      code: body.code ?? "",
      type: body.type ?? "percent",
      value: Number(body.value) || 0,
      minOrder: Number(body.minOrder) || 0,
    });
    return NextResponse.json({ coupon }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create coupon." },
      { status: 400 },
    );
  }
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json()) as { id?: string };
  if (!body.id) {
    return NextResponse.json({ error: "Coupon ID required." }, { status: 400 });
  }
  const coupon = await toggleCoupon(body.id);
  if (!coupon) {
    return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
  }
  return NextResponse.json({ coupon });
}

export async function DELETE(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Coupon ID required." }, { status: 400 });
  }
  const ok = await deleteCoupon(id);
  if (!ok) {
    return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
