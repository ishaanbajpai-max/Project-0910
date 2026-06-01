import { NextRequest, NextResponse } from "next/server";
import { getInfluencerById } from "@/lib/db";
import { fetchLiveStats } from "@/lib/apify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 180; // seconds — YouTube cold starts can be slow

export async function GET(req: NextRequest) {
  const idStr = req.nextUrl.searchParams.get("id");
  const id = idStr ? Number(idStr) : NaN;
  if (!isFinite(id)) {
    return NextResponse.json({ ok: false, error: "Missing or invalid `id` parameter" }, { status: 400 });
  }
  const inf = getInfluencerById(id);
  if (!inf) return NextResponse.json({ ok: false, error: "Influencer not found" }, { status: 404 });

  const stats = await fetchLiveStats(inf.profileUrl, inf.platform);
  return NextResponse.json({ ok: true, influencer: inf, stats });
}
