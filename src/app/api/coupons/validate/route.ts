import { NextResponse } from "next/server";

import { evaluateCoupon } from "@/lib/store";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { code?: string; subtotal?: number };
    const result = await evaluateCoupon(body.code ?? "", Number(body.subtotal) || 0);
    return NextResponse.json(result, { status: result.valid ? 200 : 400 });
  } catch {
    return NextResponse.json({ valid: false, discount: 0, message: "Invalid request." }, { status: 400 });
  }
}
