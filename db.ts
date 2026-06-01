import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import type { Influencer, Platform } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, "influencers.db");

let _db: Database.Database | null = null;
function db() {
  if (_db) return _db;
  _db = new Database(DB_PATH);
  _db.pragma("journal_mode = WAL");
  _db.exec(`
    CREATE TABLE IF NOT EXISTS influencers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      platform TEXT NOT NULL,
      name TEXT NOT NULL,
      profile_url TEXT,
      handle TEXT,
      followers_raw TEXT,
      followers_numeric INTEGER,
      commercials_raw TEXT,
      commercials_numeric INTEGER,
      avg_views INTEGER,
      engagement INTEGER,
      genre TEXT,
      sub_genre TEXT,
      cpv TEXT,
      synced_at TEXT NOT NULL,
      UNIQUE(platform, profile_url)
    );
    CREATE INDEX IF NOT EXISTS idx_name ON influencers(name);
    CREATE INDEX IF NOT EXISTS idx_handle ON influencers(handle);
    CREATE INDEX IF NOT EXISTS idx_genre ON influencers(genre);
    CREATE INDEX IF NOT EXISTS idx_sub_genre ON influencers(sub_genre);
  `);
  // Light migration for sub_genre — added after the table was first created.
  const cols = _db.prepare("PRAGMA table_info(influencers)").all() as { name: string }[];
  if (!cols.some((c) => c.name === "sub_genre")) {
    _db.exec("ALTER TABLE influencers ADD COLUMN sub_genre TEXT");
  }
  return _db;
}

function rowToInfluencer(r: Record<string, unknown>): Influencer {
  return {
    id: r.id as number,
    platform: r.platform as Platform,
    name: (r.name as string) ?? "",
    profileUrl: (r.profile_url as string) ?? "",
    handle: (r.handle as string) ?? null,
    followersRaw: (r.followers_raw as string) ?? null,
    followersNumeric: (r.followers_numeric as number) ?? null,
    commercialsRaw: (r.commercials_raw as string) ?? null,
    commercialsNumeric: (r.commercials_numeric as number) ?? null,
    avgViews: (r.avg_views as number) ?? null,
    engagement: (r.engagement as number) ?? null,
    genre: (r.genre as string) ?? null,
    subGenre: (r.sub_genre as string) ?? null,
    cpv: (r.cpv as string) ?? null,
    syncedAt: (r.synced_at as string) ?? "",
  };
}

export type InfluencerUpsert = Omit<Influencer, "id" | "syncedAt">;

export function replaceAllInfluencers(rows: InfluencerUpsert[]) {
  const d = db();
  const now = new Date().toISOString();
  let actuallyInserted = 0;
  const tx = d.transaction((items: InfluencerUpsert[]) => {
    d.prepare("DELETE FROM influencers").run();
    const stmt = d.prepare(`
      INSERT OR IGNORE INTO influencers
        (platform, name, profile_url, handle, followers_raw, followers_numeric,
         commercials_raw, commercials_numeric, avg_views, engagement, genre, sub_genre, cpv, synced_at)
      VALUES
        (@platform, @name, @profile_url, @handle, @followers_raw, @followers_numeric,
         @commercials_raw, @commercials_numeric, @avg_views, @engagement, @genre, @sub_genre, @cpv, @synced_at)
    `);
    for (const r of items) {
      const info = stmt.run({
        platform: r.platform,
        name: r.name,
        profile_url: r.profileUrl,
        handle: r.handle,
        followers_raw: r.followersRaw,
        followers_numeric: r.followersNumeric,
        commercials_raw: r.commercialsRaw,
        commercials_numeric: r.commercialsNumeric,
        avg_views: r.avgViews,
        engagement: r.engagement,
        genre: r.genre,
        sub_genre: r.subGenre,
        cpv: r.cpv,
        synced_at: now,
      });
      actuallyInserted += info.changes;
    }
  });
  tx(rows);
  return actuallyInserted;
}

export interface SearchFilters {
  query?: string;
  platform?: Platform;
  followersMin?: number;
  followersMax?: number;
  genres?: string[];
  subGenres?: string[];
  limit?: number;
}

export function searchInfluencers(filters: SearchFilters): Influencer[] {
  const d = db();
  const q = (filters.query || "").trim().toLowerCase();
  const params: Record<string, unknown> = { limit: filters.limit ?? 100 };
  let sql = `SELECT * FROM influencers WHERE 1=1`;

  if (filters.platform) {
    sql += ` AND platform = @platform`;
    params.platform = filters.platform;
  }
  if (q) {
    sql += ` AND (LOWER(name) LIKE @q OR LOWER(handle) LIKE @q OR LOWER(genre) LIKE @q OR LOWER(sub_genre) LIKE @q)`;
    params.q = `%${q}%`;
  }
  if (filters.followersMin != null && filters.followersMin > 0) {
    sql += ` AND (followers_numeric IS NOT NULL AND followers_numeric >= @fmin)`;
    params.fmin = filters.followersMin;
  }
  if (filters.followersMax != null) {
    sql += ` AND (followers_numeric IS NOT NULL AND followers_numeric <= @fmax)`;
    params.fmax = filters.followersMax;
  }
  if (filters.genres && filters.genres.length > 0) {
    const placeholders = filters.genres.map((_, i) => `@g${i}`).join(",");
    sql += ` AND genre IN (${placeholders})`;
    filters.genres.forEach((g, i) => { params[`g${i}`] = g; });
  }
  if (filters.subGenres && filters.subGenres.length > 0) {
    const placeholders = filters.subGenres.map((_, i) => `@sg${i}`).join(",");
    sql += ` AND sub_genre IN (${placeholders})`;
    filters.subGenres.forEach((g, i) => { params[`sg${i}`] = g; });
  }

  sql += ` ORDER BY followers_numeric DESC NULLS LAST LIMIT @limit`;
  const rows = d.prepare(sql).all(params) as Record<string, unknown>[];
  return rows.map(rowToInfluencer);
}

export function getFollowerRange(): { min: number; max: number } {
  const d = db();
  const r = d.prepare("SELECT MIN(followers_numeric) as min, MAX(followers_numeric) as max FROM influencers WHERE followers_numeric > 0").get() as { min: number; max: number };
  return { min: r.min ?? 0, max: r.max ?? 0 };
}

/**
 * Returns available genres and sub-genres for the filter UI.
 *
 * The sub-genre list is contextual: when the caller passes `selectedGenres`,
 * we only return sub-genres that actually appear under those parent genres.
 * Same for platform — if a platform is selected, only show options that exist
 * within that platform. This prevents the dropdown from showing options that
 * would never yield any results given the current filter state.
 *
 * The `genres` list itself is filtered by platform (if any) but NOT by
 * `selectedGenres` — otherwise the dropdown would only show what's already
 * selected, defeating the purpose.
 */
export function getAllGenresAndSubGenres(filters?: {
  platform?: Platform;
  selectedGenres?: string[];
  selectedSubGenres?: string[];
}): { genres: string[]; subGenres: string[] } {
  const d = db();

  // Build dynamic WHERE clauses for each list separately.
  const genreParams: Record<string, unknown> = {};
  const subParams: Record<string, unknown> = {};

  let genreWhere = "genre IS NOT NULL AND TRIM(genre) != ''";
  let subWhere = "sub_genre IS NOT NULL AND TRIM(sub_genre) != ''";

  if (filters?.platform) {
    genreWhere += " AND platform = @platform";
    subWhere += " AND platform = @platform";
    genreParams.platform = filters.platform;
    subParams.platform = filters.platform;
  }

  // Genres dropdown: also filter by selected sub-genres for symmetry —
  // e.g. if user has "Career Guidance" sub-genre selected, only show parent
  // genres that contain Career Guidance.
  if (filters?.selectedSubGenres && filters.selectedSubGenres.length > 0) {
    const placeholders = filters.selectedSubGenres.map((_, i) => `@sg${i}`).join(",");
    genreWhere += ` AND sub_genre IN (${placeholders})`;
    filters.selectedSubGenres.forEach((s, i) => { genreParams[`sg${i}`] = s; });
  }

  // Sub-genres dropdown: filter by selected parent genres (the main ask).
  if (filters?.selectedGenres && filters.selectedGenres.length > 0) {
    const placeholders = filters.selectedGenres.map((_, i) => `@g${i}`).join(",");
    subWhere += ` AND genre IN (${placeholders})`;
    filters.selectedGenres.forEach((g, i) => { subParams[`g${i}`] = g; });
  }

  const genres = (d.prepare(`SELECT DISTINCT genre FROM influencers WHERE ${genreWhere} ORDER BY genre`).all(genreParams) as { genre: string }[]).map(r => r.genre);
  const subGenres = (d.prepare(`SELECT DISTINCT sub_genre FROM influencers WHERE ${subWhere} ORDER BY sub_genre`).all(subParams) as { sub_genre: string }[]).map(r => r.sub_genre);

  return { genres, subGenres };
}

export function getInfluencerById(id: number): Influencer | null {
  const d = db();
  const row = d.prepare("SELECT * FROM influencers WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  return row ? rowToInfluencer(row) : null;
}

export function countInfluencers(): { total: number; instagram: number; youtube: number; lastSyncedAt: string | null } {
  const d = db();
  const total = (d.prepare("SELECT COUNT(*) as c FROM influencers").get() as { c: number }).c;
  const ig = (d.prepare("SELECT COUNT(*) as c FROM influencers WHERE platform = 'instagram'").get() as { c: number }).c;
  const yt = (d.prepare("SELECT COUNT(*) as c FROM influencers WHERE platform = 'youtube'").get() as { c: number }).c;
  const last = d.prepare("SELECT MAX(synced_at) as t FROM influencers").get() as { t: string | null };
  return { total, instagram: ig, youtube: yt, lastSyncedAt: last.t };
}

export interface DashboardStats {
  totals: { total: number; instagram: number; youtube: number; lastSyncedAt: string | null };
  totalReach: { all: number; instagram: number; youtube: number };
  genres: { name: string; count: number; instagram: number; youtube: number; reach: number }[];
  topInfluencers: Influencer[];
  tiers: { name: string; min: number; max: number | null; count: number; reach: number }[];
  avgReachPerInfluencer: number;
  medianFollowers: number;
  top10ReachPct: number; // what % of total reach the top 10 account for
}

export function getDashboardStats(): DashboardStats {
  const d = db();
  const totals = countInfluencers();

  const reachAll = (d.prepare("SELECT COALESCE(SUM(followers_numeric), 0) as s FROM influencers").get() as { s: number }).s;
  const reachIg = (d.prepare("SELECT COALESCE(SUM(followers_numeric), 0) as s FROM influencers WHERE platform = 'instagram'").get() as { s: number }).s;
  const reachYt = (d.prepare("SELECT COALESCE(SUM(followers_numeric), 0) as s FROM influencers WHERE platform = 'youtube'").get() as { s: number }).s;

  // NOTE: alias as `genre_name` because `name` collides with the influencers.name column in GROUP BY.
  const genreRows = d.prepare(`
    SELECT
      COALESCE(NULLIF(TRIM(genre), ''), 'Uncategorized') as genre_name,
      COUNT(*) as count,
      SUM(CASE WHEN platform = 'instagram' THEN 1 ELSE 0 END) as instagram,
      SUM(CASE WHEN platform = 'youtube' THEN 1 ELSE 0 END) as youtube,
      COALESCE(SUM(followers_numeric), 0) as reach
    FROM influencers
    GROUP BY genre_name
    ORDER BY count DESC, reach DESC
  `).all() as { genre_name: string; count: number; instagram: number; youtube: number; reach: number }[];

  const topRows = d.prepare(`
    SELECT * FROM influencers
    WHERE followers_numeric IS NOT NULL
    ORDER BY followers_numeric DESC
    LIMIT 10
  `).all() as Record<string, unknown>[];
  const topInfluencers = topRows.map(rowToInfluencer);

  // Tier breakdown — micro/mid/macro/mega based on follower count
  const tierDefs = [
    { name: "Micro", min: 0, max: 100_000 },
    { name: "Mid", min: 100_000, max: 500_000 },
    { name: "Macro", min: 500_000, max: 1_000_000 },
    { name: "Mega", min: 1_000_000, max: null as number | null },
  ];
  const tiers = tierDefs.map((t) => {
    const where = t.max != null
      ? `followers_numeric >= ${t.min} AND followers_numeric < ${t.max}`
      : `followers_numeric >= ${t.min}`;
    const r = d.prepare(`SELECT COUNT(*) as count, COALESCE(SUM(followers_numeric), 0) as reach FROM influencers WHERE ${where}`).get() as { count: number; reach: number };
    return { name: t.name, min: t.min, max: t.max, count: r.count, reach: r.reach };
  });

  const avgRow = d.prepare("SELECT AVG(followers_numeric) as a FROM influencers WHERE followers_numeric > 0").get() as { a: number };
  const avgReachPerInfluencer = Math.round(avgRow.a ?? 0);

  // Median follower count
  const allFollowers = (d.prepare("SELECT followers_numeric FROM influencers WHERE followers_numeric > 0 ORDER BY followers_numeric").all() as { followers_numeric: number }[]).map(r => r.followers_numeric);
  const medianFollowers = allFollowers.length === 0
    ? 0
    : allFollowers.length % 2 === 1
      ? allFollowers[Math.floor(allFollowers.length / 2)]
      : Math.round((allFollowers[allFollowers.length / 2 - 1] + allFollowers[allFollowers.length / 2]) / 2);

  // Pareto: top 10 reach as % of total reach
  const top10Reach = topInfluencers.reduce((s, i) => s + (i.followersNumeric ?? 0), 0);
  const top10ReachPct = reachAll > 0 ? (top10Reach / reachAll) * 100 : 0;

  return {
    totals,
    totalReach: { all: reachAll, instagram: reachIg, youtube: reachYt },
    genres: genreRows.map((r) => ({
      name: r.genre_name,
      count: r.count,
      instagram: r.instagram,
      youtube: r.youtube,
      reach: r.reach,
    })),
    topInfluencers,
    tiers,
    avgReachPerInfluencer,
    medianFollowers,
    top10ReachPct,
  };
}

export interface GenreTreeNode {
  name: string;
  count: number;
  reach: number;
  subGenres: { name: string; count: number; reach: number }[];
}

export function getGenreTree(): GenreTreeNode[] {
  const d = db();
  const rows = d.prepare(`
    SELECT
      COALESCE(NULLIF(TRIM(genre), ''), 'Uncategorized') as genre_name,
      COALESCE(NULLIF(TRIM(sub_genre), ''), '') as sub_name,
      COUNT(*) as count,
      COALESCE(SUM(followers_numeric), 0) as reach
    FROM influencers
    GROUP BY genre_name, sub_name
    ORDER BY genre_name, count DESC
  `).all() as { genre_name: string; sub_name: string; count: number; reach: number }[];

  const map = new Map<string, GenreTreeNode>();
  for (const r of rows) {
    if (!map.has(r.genre_name)) {
      map.set(r.genre_name, { name: r.genre_name, count: 0, reach: 0, subGenres: [] });
    }
    const node = map.get(r.genre_name)!;
    node.count += r.count;
    node.reach += r.reach;
    if (r.sub_name) {
      node.subGenres.push({ name: r.sub_name, count: r.count, reach: r.reach });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

export interface PlatformGenreTree {
  total: number;
  totalReach: number;
  platforms: {
    platform: Platform;
    count: number;
    reach: number;
    genres: GenreTreeNode[];
  }[];
}

export function getPlatformGenreTree(): PlatformGenreTree {
  const d = db();
  const rows = d.prepare(`
    SELECT
      platform,
      COALESCE(NULLIF(TRIM(genre), ''), 'Uncategorized') as genre_name,
      COALESCE(NULLIF(TRIM(sub_genre), ''), '') as sub_name,
      COUNT(*) as count,
      COALESCE(SUM(followers_numeric), 0) as reach
    FROM influencers
    GROUP BY platform, genre_name, sub_name
    ORDER BY platform, count DESC
  `).all() as { platform: Platform; genre_name: string; sub_name: string; count: number; reach: number }[];

  const byPlatform = new Map<Platform, Map<string, GenreTreeNode>>();
  for (const r of rows) {
    if (!byPlatform.has(r.platform)) byPlatform.set(r.platform, new Map());
    const genreMap = byPlatform.get(r.platform)!;
    if (!genreMap.has(r.genre_name)) {
      genreMap.set(r.genre_name, { name: r.genre_name, count: 0, reach: 0, subGenres: [] });
    }
    const node = genreMap.get(r.genre_name)!;
    node.count += r.count;
    node.reach += r.reach;
    if (r.sub_name) {
      node.subGenres.push({ name: r.sub_name, count: r.count, reach: r.reach });
    }
  }

  const platforms: PlatformGenreTree["platforms"] = [];
  for (const [platform, genreMap] of byPlatform.entries()) {
    const genres = Array.from(genreMap.values()).sort((a, b) => b.count - a.count);
    const count = genres.reduce((s, g) => s + g.count, 0);
    const reach = genres.reduce((s, g) => s + g.reach, 0);
    platforms.push({ platform, count, reach, genres });
  }
  // Keep stable order: Instagram first, YouTube second
  platforms.sort((a, b) => (a.platform === "instagram" ? -1 : 1));

  return {
    total: platforms.reduce((s, p) => s + p.count, 0),
    totalReach: platforms.reduce((s, p) => s + p.reach, 0),
    platforms,
  };
}
