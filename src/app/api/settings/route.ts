import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth";
import { getStoreSettings, updateStoreSettings } from "@/lib/store";
import type { StoreSettings } from "@/lib/store-types";

export async function GET() {
  const settings = await getStoreSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as Partial<StoreSettings>;
    const settings = await updateStoreSettings(body);
    return NextResponse.json({ settings });
  } catch {
    return NextResponse.json({ error: "Failed to update settings." }, { status: 400 });
  }
}
