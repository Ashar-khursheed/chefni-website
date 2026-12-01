import { NextResponse } from "next/server";

import { getDbStatus } from "@/lib/db";

export async function GET() {
  const db = await getDbStatus();
  return NextResponse.json({
    ok: true,
    storage: db.connected ? "mysql" : "json_fallback",
    mysql: db,
  });
}
