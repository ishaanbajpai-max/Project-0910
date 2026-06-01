/**
 * Parse messy follower counts from the sheet into a number.
 * Handles: "8.7M", "192K", "~8M+", "1.2B", "496K", "1,200,000", "10.5M", etc.
 * Returns null if it can't be parsed.
 */
export function parseFollowers(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const s = String(raw).trim().replace(/[~+\s,₹]/g, "");
  if (!s) return null;

  // Look for a number followed by optional K/M/B suffix
  const match = s.match(/^([\d.]+)\s*([kKmMbB]?)/);
  if (!match) {
    // Try plain integer parse as fallback (e.g. "1200000")
    const n = Number(s.replace(/[^\d.]/g, ""));
    return isFinite(n) && n > 0 ? Math.round(n) : null;
  }

  const num = parseFloat(match[1]);
  if (!isFinite(num)) return null;

  const suffix = match[2].toLowerCase();
  const multiplier = suffix === "k" ? 1_000 : suffix === "m" ? 1_000_000 : suffix === "b" ? 1_000_000_000 : 1;
  return Math.round(num * multiplier);
}

/**
 * Parse commercial / rate strings like "₹50K", "65000", "14,00,000", "Awaiting".
 * Returns null for non-numeric values (e.g. "Awaiting", "TBD").
 */
export function parseCommercials(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const s = String(raw).trim();
  if (!s || /awaiting|tbd|n\/a|tba|pending/i.test(s)) return null;
  return parseFollowers(s); // Same logic works
}

/**
 * Format a number back to a short string like "8.7M", "192K".
 */
export function formatCount(n: number | null | undefined): string {
  if (n === null || n === undefined || !isFinite(n)) return "—";
  if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(1).replace(/\.0$/, "") + "B";
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "K";
  return String(n);
}

/**
 * Format Indian rupee values from a number.
 */
export function formatRupees(n: number | null | undefined): string {
  if (n === null || n === undefined || !isFinite(n)) return "—";
  if (n >= 10_000_000) return "₹" + (n / 10_000_000).toFixed(2).replace(/\.?0+$/, "") + " Cr";
  if (n >= 100_000) return "₹" + (n / 100_000).toFixed(2).replace(/\.?0+$/, "") + " L";
  if (n >= 1_000) return "₹" + (n / 1_000).toFixed(1).replace(/\.0$/, "") + "K";
  return "₹" + n.toLocaleString("en-IN");
}

/**
 * Find the first email-looking pattern in free text (e.g. an Instagram bio).
 * Returns null if nothing matches.
 *
 * Won't catch deliberately obfuscated forms like "name [at] gmail [dot] com" —
 * those are an anti-spam signal from the creator and we should respect them.
 */
export function extractEmail(text: string | null | undefined): string | null {
  if (!text) return null;
  const match = text.match(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i);
  return match ? match[0] : null;
}

/**
 * Build a Gmail compose URL that opens a fresh email in the user's Gmail tab
 * with the recipient, subject, and body pre-filled. Requires the user to be
 * signed into Gmail in the same browser.
 *
 * Docs: https://developers.google.com/gmail/api/guides/compose-and-send
 */
export function buildGmailComposeUrl(args: {
  to: string;
  subject?: string;
  body?: string;
}): string {
  const params = new URLSearchParams({ view: "cm", fs: "1", to: args.to });
  if (args.subject) params.set("su", args.subject);
  if (args.body) params.set("body", args.body);
  return `https://mail.google.com/mail/?${params.toString()}`;
}

/**
 * Build a profile-picture URL using the public unavatar.io proxy.
 * Free, instant, CDN-cached — much cheaper than calling Apify per card.
 * Falls back gracefully (returns null) when we can't derive a handle.
 *
 *   getAvatarUrl({ platform: "instagram", handle: "@madangowri", ... })
 *     -> "https://unavatar.io/instagram/madangowri?fallback=false"
 *
 * The `fallback=false` flag tells unavatar to return a 404 (not a generic
 * placeholder) when it can't find the profile — so our <img onError>
 * handler can swap in the platform-gradient initials avatar.
 */
export function getAvatarUrl(args: {
  platform: "instagram" | "youtube";
  handle: string | null | undefined;
  profileUrl: string | null | undefined;
}): string | null {
  const raw = (args.handle || extractHandle(args.profileUrl, args.platform) || "").trim();
  const clean = raw.replace(/^@/, "");
  if (!clean) return null;
  return `https://unavatar.io/${args.platform}/${encodeURIComponent(clean)}?fallback=false`;
}

/**
 * Extract a handle from a profile URL.
 *   https://www.instagram.com/gouthamsankeerth?... -> "gouthamsankeerth"
 *   https://www.youtube.com/@madangowri/videos    -> "@madangowri"
 */
export function extractHandle(url: string | null | undefined, platform: "instagram" | "youtube"): string | null {
  if (!url) return null;
  try {
    const u = new URL(url.trim());
    const path = u.pathname.replace(/\/+$/, "");
    const parts = path.split("/").filter(Boolean);
    if (platform === "instagram") {
      return parts[0] || null;
    } else {
      // YouTube can be /@handle/videos, /channel/UCxxx, /c/name, /user/name
      const first = parts[0];
      if (!first) return null;
      if (first.startsWith("@")) return first;
      return first;
    }
  } catch {
    return null;
  }
}
