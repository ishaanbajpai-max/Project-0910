import { extractHandle, formatCount } from "./parse";
import type { LiveEngagement, LiveStats, Platform } from "./types";

const APIFY_TOKEN = process.env.APIFY_TOKEN;
const IG_ACTOR = process.env.APIFY_INSTAGRAM_ACTOR || "apify/instagram-profile-scraper";
const YT_ACTOR = process.env.APIFY_YOUTUBE_ACTOR || "streamers/youtube-channel-scraper";

function actorPath(actor: string) {
  // Apify accepts both "user/actor" and "user~actor" — the tilde form is URL-safer.
  return actor.replace("/", "~");
}

async function runActorSync(actor: string, input: unknown, timeoutMs = 120000): Promise<unknown[]> {
  if (!APIFY_TOKEN) throw new Error("APIFY_TOKEN is not set in .env.local");
  // Apify timeout is in seconds; we give ourselves a slightly larger client-side budget on top.
  const apifyTimeoutSec = Math.floor(timeoutMs / 1000) - 5;
  const url = `https://api.apify.com/v2/acts/${actorPath(actor)}/run-sync-get-dataset-items?token=${APIFY_TOKEN}&timeout=${apifyTimeoutSec}`;
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Apify ${actor} returned ${res.status}: ${text.slice(0, 300)}`);
    }
    const data = await res.json();
    return Array.isArray(data) ? data : [data];
  } finally {
    clearTimeout(t);
  }
}

export async function fetchInstagramLive(profileUrl: string): Promise<LiveStats> {
  const handle = extractHandle(profileUrl, "instagram");
  if (!handle) {
    return errorStats("Could not extract Instagram handle from URL");
  }
  try {
    const items = await runActorSync(IG_ACTOR, { usernames: [handle], resultsLimit: 1 });
    const item = items[0] as Record<string, unknown> | undefined;
    if (!item) return errorStats("Apify returned no data for this profile");

    const followers = numberOr(item.followersCount ?? item.followers ?? item.followerCount);
    const engagement = computeEngagementFromPosts(item, followers, 30);

    return {
      followers,
      followersFormatted: followers != null ? formatCount(followers) : null,
      fullName: stringOr(item.fullName ?? item.full_name ?? item.name),
      biography: stringOr(item.biography ?? item.bio),
      profilePicUrl: stringOr(item.profilePicUrl ?? item.profilePicUrlHD ?? item.profile_pic_url),
      isVerified: typeof item.verified === "boolean" ? item.verified : typeof item.isVerified === "boolean" ? item.isVerified : null,
      postsCount: numberOr(item.postsCount ?? item.mediaCount),
      fetchedAt: new Date().toISOString(),
      source: "apify",
      engagement: engagement ?? undefined,
    };
  } catch (e) {
    return errorStats((e as Error).message);
  }
}

/**
 * Compute public engagement metrics (avg likes, avg comments, avg Reel views,
 * engagement rate) from the `latestPosts` array typically returned by the
 * Instagram profile scraper.
 *
 * Filters posts to those published within `windowDays`. Returns null if the
 * actor didn't return a usable posts array at all — in which case the UI
 * just hides the engagement panel.
 *
 * Engagement-rate formula (industry standard for public-data calculations):
 *   ((avg_likes + avg_comments) / followers) * 100
 */
function computeEngagementFromPosts(
  item: Record<string, unknown>,
  followers: number | null,
  windowDays: number,
): LiveEngagement | null {
  // Different actor versions stash the posts under different keys.
  const rawPosts =
    (item.latestPosts as unknown[] | undefined) ??
    (item.posts as unknown[] | undefined) ??
    (item.recentPosts as unknown[] | undefined);

  if (!Array.isArray(rawPosts) || rawPosts.length === 0) return null;

  const cutoff = Date.now() - windowDays * 24 * 60 * 60 * 1000;
  const recent = rawPosts.filter((p) => {
    const post = p as Record<string, unknown>;
    const ts = post.timestamp ?? post.takenAtTimestamp ?? post.takenAt;
    // Apify usually returns ISO strings; some actors return unix seconds.
    let ms: number | null = null;
    if (typeof ts === "string") {
      const parsed = Date.parse(ts);
      if (isFinite(parsed)) ms = parsed;
    } else if (typeof ts === "number") {
      ms = ts < 1e12 ? ts * 1000 : ts; // seconds vs ms
    }
    // If we couldn't parse a timestamp, keep the post — better to over-include
    // than to silently drop everything from an actor that uses an exotic field name.
    return ms == null ? true : ms >= cutoff;
  });

  if (recent.length === 0) {
    return { avgLikes: null, avgComments: null, avgReelViews: null, engagementRate: null, postsAnalyzed: 0, windowDays };
  }

  const likes: number[] = [];
  const comments: number[] = [];
  const reelViews: number[] = [];
  for (const p of recent) {
    const post = p as Record<string, unknown>;
    const l = numberOr(post.likesCount ?? post.likes);
    const c = numberOr(post.commentsCount ?? post.comments);
    const v = numberOr(post.videoPlayCount ?? post.videoViewCount ?? post.playCount);
    if (l != null) likes.push(l);
    if (c != null) comments.push(c);
    const type = typeof post.type === "string" ? post.type.toLowerCase() : "";
    const isVideo = type.includes("video") || type === "reel" || type === "clip" || v != null;
    if (isVideo && v != null) reelViews.push(v);
  }

  const avg = (arr: number[]): number | null =>
    arr.length === 0 ? null : Math.round(arr.reduce((s, n) => s + n, 0) / arr.length);

  const avgLikes = avg(likes);
  const avgComments = avg(comments);
  const avgReelViews = avg(reelViews);

  let engagementRate: number | null = null;
  if (followers != null && followers > 0 && (avgLikes != null || avgComments != null)) {
    const sum = (avgLikes ?? 0) + (avgComments ?? 0);
    engagementRate = +((sum / followers) * 100).toFixed(2);
  }

  return {
    avgLikes,
    avgComments,
    avgReelViews,
    engagementRate,
    postsAnalyzed: recent.length,
    windowDays,
  };
}

export async function fetchYoutubeLive(profileUrl: string): Promise<LiveStats> {
  try {
    // maxResults: 1 gives us a record with full channel metadata attached, without scraping the full library.
    const items = await runActorSync(YT_ACTOR, {
      startUrls: [{ url: profileUrl.split("?")[0] }],
      maxResults: 1,
      maxResultsShorts: 0,
      maxResultStreams: 0,
    }, 150_000); // YouTube channel scrapes are heavier than IG; allow 2.5 min for cold starts
    const item = items[0] as Record<string, unknown> | undefined;
    if (!item) return errorStats("Apify returned no data for this channel");

    // Different YouTube actors return different fields — try a few.
    const ch = (item.channel as Record<string, unknown>) || item;
    const subs = numberOr(
      ch.numberOfSubscribers ?? ch.subscriberCount ?? ch.subscribers ?? item.numberOfSubscribers ?? item.subscriberCount,
    );
    return {
      followers: subs,
      followersFormatted: subs != null ? formatCount(subs) : null,
      fullName: stringOr(ch.channelName ?? ch.name ?? ch.title ?? item.channelName),
      biography: stringOr(ch.channelDescription ?? ch.description ?? item.channelDescription),
      profilePicUrl: stringOr(ch.channelAvatarUrl ?? ch.avatar ?? ch.thumbnailUrl ?? item.channelAvatarUrl),
      isVerified: typeof ch.isChannelVerified === "boolean" ? ch.isChannelVerified : null,
      postsCount: numberOr(ch.numberOfVideos ?? ch.videosCount ?? item.numberOfVideos),
      fetchedAt: new Date().toISOString(),
      source: "apify",
    };
  } catch (e) {
    return errorStats((e as Error).message);
  }
}

export async function fetchLiveStats(profileUrl: string, platform: Platform): Promise<LiveStats> {
  return platform === "instagram" ? fetchInstagramLive(profileUrl) : fetchYoutubeLive(profileUrl);
}

function errorStats(message: string): LiveStats {
  return {
    followers: null,
    followersFormatted: null,
    fullName: null,
    biography: null,
    profilePicUrl: null,
    isVerified: null,
    postsCount: null,
    fetchedAt: new Date().toISOString(),
    source: "error",
    error: message,
  };
}

function numberOr(v: unknown): number | null {
  if (typeof v === "number" && isFinite(v)) return v;
  if (typeof v === "string") {
    const n = Number(v.replace(/[,\s]/g, ""));
    return isFinite(n) ? n : null;
  }
  return null;
}
function stringOr(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v : null;
}
