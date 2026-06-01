import { NextResponse } from "next/server";
import { fetchAllInfluencers } from "@/lib/sheets";
import { replaceAllInfluencers, countInfluencers } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const rows = await fetchAllInfluencers();
    const inserted = replaceAllInfluencers(rows);
    const stats = countInfluencers();
    return NextResponse.json({ ok: true, inserted, ...stats });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}

export async function GET() {
  // Convenience: also allow GET so you can hit /api/sync from a browser
  return POST();
}
