import { NextRequest, NextResponse } from "next/server";
import { searchInfluencers, countInfluencers, getFollowerRange, getAllGenresAndSubGenres } from "@/lib/db";
import type { Platform } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = sp.get("q") || "";
  const platformRaw = sp.get("platform");
  const platform =
    platformRaw === "instagram" || platformRaw === "youtube" ? (platformRaw as Platform) : undefined;
  const limit = Number(sp.get("limit") || 100);
  const followersMin = sp.get("followersMin") ? Number(sp.get("followersMin")) : undefined;
  const followersMax = sp.get("followersMax") ? Number(sp.get("followersMax")) : undefined;
  const genres = sp.getAll("genre").filter(Boolean);
  const subGenres = sp.getAll("subGenre").filter(Boolean);

  try {
    const results = searchInfluencers({
      query: q,
      platform,
      followersMin,
      followersMax,
      genres: genres.length > 0 ? genres : undefined,
      subGenres: subGenres.length > 0 ? subGenres : undefined,
      limit,
    });
    const stats = countInfluencers();
    const range = getFollowerRange();
    // Pass the current selection so the dropdowns show contextually relevant options.
    const lists = getAllGenresAndSubGenres({
      platform,
      selectedGenres: genres.length > 0 ? genres : undefined,
      selectedSubGenres: subGenres.length > 0 ? subGenres : undefined,
    });
    return NextResponse.json({ ok: true, results, stats, followerRange: range, ...lists });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}
