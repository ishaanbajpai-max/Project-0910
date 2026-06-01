import Papa from "papaparse";
import { parseFollowers, parseCommercials, extractHandle } from "./parse";
import type { InfluencerUpsert } from "./db";
import type { Platform } from "./types";

const SHEET_ID = process.env.GOOGLE_SHEET_ID;
const IG_TAB = process.env.INSTAGRAM_TAB || "Instagram";
const YT_TAB = process.env.YOUTUBE_TAB || "Youtube";

function csvUrl(sheetName: string) {
  if (!SHEET_ID) throw new Error("GOOGLE_SHEET_ID is not set in .env.local");
  // Google's gviz CSV endpoint works for any sheet shared as "Anyone with the link can view"
  return `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;
}

async function fetchCsv(sheetName: string): Promise<Record<string, string>[]> {
  const url = csvUrl(sheetName);
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to fetch sheet "${sheetName}" (status ${res.status}). Make sure the sheet is shared as "Anyone with the link can view".`);
  }
  const csv = await res.text();
  const parsed = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });
  return parsed.data;
}

/**
 * Find a column value by trying several possible header names.
 * - First tries exact match (normalized: lowercase, no spaces/dashes/underscores)
 * - Then tries prefix match (header starts with candidate) — handy for long verbose headers
 */
function pick(row: Record<string, string>, candidates: string[]): string | null {
  const keys = Object.keys(row);
  const norm = (s: string) => s.toLowerCase().replace(/[\s_\-/.,]/g, "");

  // Exact match
  for (const cand of candidates) {
    const target = norm(cand);
    const k = keys.find((key) => norm(key) === target);
    if (k && row[k] != null && String(row[k]).trim() !== "") return String(row[k]).trim();
  }
  // Prefix match
  for (const cand of candidates) {
    const target = norm(cand);
    const k = keys.find((key) => norm(key).startsWith(target));
    if (k && row[k] != null && String(row[k]).trim() !== "") return String(row[k]).trim();
  }
  return null;
}

function parseRow(row: Record<string, string>, platform: Platform): InfluencerUpsert | null {
  const name = pick(row, ["Name"]);
  const profileUrl = pick(row, ["Profile Link", "ProfileLink", "Profile URL"]);
  if (!name || !profileUrl) return null;

  const followersRaw = pick(row, ["Followers", "Followers / Subscribers", "Followers/Subscribers", "Subscribers"]);
  const commercialsRaw = pick(row, [
    "Commercials or range of commercials to get an idea",
    "Commercials",
    "Commercial",
    "Rate",
  ]);
  const avgViewsRaw = pick(row, ["Average views of last 10 posts", "Avg views", "Average views"]);
  const engagementRaw = pick(row, ["Engagement in numbers of last 10 posts", "Engagement", "Engagement in numbers"]);
  // Prefer "Main Genre" if the sheet has it (cleaner), otherwise fall back to the long-form "Genre" header.
  const genre = pick(row, ["Main Genre", "Genre"]);
  const subGenre = pick(row, ["Sub Genre", "Sub-Genre", "Subgenre"]);
  const cpv = pick(row, ["CPV"]);

  return {
    platform,
    name,
    profileUrl,
    handle: extractHandle(profileUrl, platform),
    followersRaw,
    followersNumeric: parseFollowers(followersRaw),
    commercialsRaw,
    commercialsNumeric: parseCommercials(commercialsRaw),
    avgViews: parseFollowers(avgViewsRaw),
    engagement: parseFollowers(engagementRaw),
    genre,
    subGenre,
    cpv,
  };
}

export async function fetchAllInfluencers(): Promise<InfluencerUpsert[]> {
  const [igRows, ytRows] = await Promise.all([fetchCsv(IG_TAB), fetchCsv(YT_TAB)]);
  const all: InfluencerUpsert[] = [];
  for (const r of igRows) {
    const parsed = parseRow(r, "instagram");
    if (parsed) all.push(parsed);
  }
  for (const r of ytRows) {
    const parsed = parseRow(r, "youtube");
    if (parsed) all.push(parsed);
  }
  return all;
}
