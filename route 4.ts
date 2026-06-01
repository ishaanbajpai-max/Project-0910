import { NextResponse } from "next/server";
import { getDashboardStats } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const stats = getDashboardStats();
    return NextResponse.json({ ok: true, ...stats });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}
