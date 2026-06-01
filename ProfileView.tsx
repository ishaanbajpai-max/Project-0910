"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ExternalLink, RefreshCw, Sparkles, Eye, Heart,
  BadgeIndianRupee, Tag, Loader2, BadgeCheck, AlertCircle,
  Film, MessageCircle, Play, Activity, Info, Mail,
} from "lucide-react";
import { InstagramIcon, YoutubeIcon } from "./BrandIcons";
import type { Influencer, LiveEngagement, LiveStats } from "@/lib/types";
import { buildGmailComposeUrl, extractEmail, formatCount, formatRupees } from "@/lib/parse";

interface Props {
  influencer: Influencer | null;
}

export default function ProfileView({ influencer }: Props) {
  const [live, setLive] = useState<LiveStats | null>(null);
  const [loading, setLoading] = useState(false);

  // Auto-fetch live stats whenever a new influencer is selected
  useEffect(() => {
    if (!influencer) {
      setLive(null);
      return;
    }
    setLive(null);
    fetchLive(influencer.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [influencer?.id]);

  async function fetchLive(id: number) {
    setLoading(true);
    try {
      const res = await fetch(`/api/live-stats?id=${id}`);
      const data = await res.json();
      if (data.ok) setLive(data.stats as LiveStats);
      else setLive({ source: "error", error: data.error, fetchedAt: new Date().toISOString(),
        followers: null, followersFormatted: null, fullName: null, biography: null,
        profilePicUrl: null, isVerified: null, postsCount: null });
    } catch (e) {
      setLive({ source: "error", error: (e as Error).message, fetchedAt: new Date().toISOString(),
        followers: null, followersFormatted: null, fullName: null, biography: null,
        profilePicUrl: null, isVerified: null, postsCount: null });
    } finally {
      setLoading(false);
    }
  }

  if (!influencer) return <EmptyState />;

  return (
    <motion.div
      key={influencer.id}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="max-w-5xl mx-auto p-8 space-y-6">
        {/* Hero card */}
        <div className="glass-strong p-8 relative overflow-hidden">
          {/* gradient halo */}
          <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-gradient-to-br from-violet-500/30 via-fuchsia-500/20 to-transparent blur-3xl pointer-events-none" />

          <div className="flex items-start gap-6 relative">
            <Avatar
              live={live}
              fallback={influencer.name}
              platform={influencer.platform}
              loading={loading}
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                {influencer.platform === "instagram" ? (
                  <InstagramIcon className="w-4 h-4 text-pink-400" />
                ) : (
                  <YoutubeIcon className="w-4 h-4 text-red-400" />
                )}
                <span className="text-xs uppercase tracking-wider text-white/40 font-medium">
                  {influencer.platform}
                </span>
                {live?.isVerified && (
                  <BadgeCheck className="w-4 h-4 text-sky-400" />
                )}
                {/* Genre tags */}
                {influencer.genre && <GenreTag tone="violet" label={influencer.genre} />}
                {influencer.subGenre && influencer.subGenre !== influencer.genre && (
                  <GenreTag tone="sky" label={influencer.subGenre} />
                )}
              </div>

              <h1 className="text-4xl font-semibold text-gradient mt-2">
                {live?.fullName || influencer.name}
              </h1>
              <p className="text-white/50 mt-1 font-mono text-sm">{influencer.handle ?? ""}</p>

              {/* PRIMARY: Live follower count, big and bold */}
              <div className="mt-6 flex items-baseline gap-4 flex-wrap">
                <FollowerHero
                  live={live}
                  loading={loading}
                  sheetCount={influencer.followersNumeric}
                  sheetRaw={influencer.followersRaw}
                  platform={influencer.platform}
                />
              </div>

              {live?.biography && (
                <p className="text-white/70 text-sm mt-4 leading-relaxed max-w-2xl whitespace-pre-line">
                  <BioWithEmailLinks text={live.biography} influencer={influencer} live={live} />
                </p>
              )}
            </div>

            {/* Right-side vertical action stack — fills what was previously
                empty space in the gradient halo area. Three buttons total:
                Open platform · Email creator (when bio has an email) · DM creator. */}
            <ActionStack
              influencer={influencer}
              live={live}
              loading={loading}
              onRefresh={() => fetchLive(influencer.id)}
            />
          </div>
        </div>

        {/* Error banner only — success state is now built into the hero */}
        <AnimatePresence mode="wait">
          {!loading && live?.source === "error" && (
            <LiveError key="error" message={live.error || "Could not fetch live data"} />
          )}
        </AnimatePresence>

        {/* Live engagement panel — Instagram only for now (deferred for YT) */}
        {influencer.platform === "instagram" && (
          <LiveEngagementPanel
            engagement={live?.engagement}
            loading={loading}
            sheetEngagement={influencer.engagement}
            sheetAvgViews={influencer.avgViews}
          />
        )}

        {/* Stats grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <StatCard
            icon={<Eye className="w-4 h-4" />}
            label="Avg views / post"
            value={influencer.avgViews ? formatCount(influencer.avgViews) : "—"}
            tone="sky"
          />
          {influencer.platform === "instagram" ? (
            <StatCard
              icon={<Heart className="w-4 h-4" />}
              label="Engagement"
              value={influencer.engagement ? formatCount(influencer.engagement) : "—"}
              tone="pink"
            />
          ) : (
            <StatCard
              icon={<Film className="w-4 h-4" />}
              label="CPV"
              value={influencer.cpv ?? "—"}
              tone="pink"
            />
          )}
          <StatCard
            icon={<BadgeIndianRupee className="w-4 h-4" />}
            label="Commercials"
            value={influencer.commercialsNumeric ? formatRupees(influencer.commercialsNumeric) : (influencer.commercialsRaw ?? "—")}
            tone="emerald"
          />
          <StatCard
            icon={<Tag className="w-4 h-4" />}
            label="Main genre"
            value={influencer.genre ?? "—"}
            tone="violet"
            small
          />
          <StatCard
            icon={<Tag className="w-4 h-4" />}
            label="Sub genre"
            value={influencer.subGenre ?? "—"}
            tone="amber"
            small
          />
          <StatCard
            icon={<Sparkles className="w-4 h-4" />}
            label="Last synced"
            value={new Date(influencer.syncedAt).toLocaleDateString()}
            tone="slate"
            small
          />
        </div>
      </div>
    </motion.div>
  );
}

/**
 * Right-side vertical action stack for the hero card. Shows up to 3 filled
 * buttons (Open platform · Email · DM) plus a small subtle refresh icon.
 *
 * Email button only renders when the bio contains a parseable email.
 * DM button only renders for Instagram (YouTube has no native DM).
 */
function ActionStack({
  influencer, live, loading, onRefresh,
}: {
  influencer: Influencer;
  live: LiveStats | null;
  loading: boolean;
  onRefresh: () => void;
}) {
  const platformLabel = influencer.platform === "instagram" ? "Instagram" : "YouTube";
  const email = extractEmail(live?.biography);
  const composeUrl = email
    ? buildGmailComposeUrl({ to: email, body: buildOutreachBody(influencer, live) })
    : null;

  // Instagram has a public deep-link for DMs (https://ig.me/m/<handle>) — works
  // on web and mobile, opens the IG app on devices that have it installed.
  // YouTube has no native DM concept, so we hide the button there entirely.
  const handle = (influencer.handle || "").replace(/^@/, "").trim();
  const dmUrl = influencer.platform === "instagram" && handle
    ? `https://ig.me/m/${encodeURIComponent(handle)}`
    : null;

  const btnBase =
    "btn-glow w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium text-white whitespace-nowrap";

  return (
    <div className="flex-shrink-0 w-48 flex flex-col gap-2.5 self-start relative">
      <a
        href={influencer.profileUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={btnBase}
      >
        <ExternalLink className="w-3.5 h-3.5" />
        Open {platformLabel}
      </a>

      {composeUrl && (
        <a
          href={composeUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={`Compose email to ${email} in Gmail`}
          className={btnBase}
        >
          <Mail className="w-3.5 h-3.5" />
          Email creator
        </a>
      )}

      {dmUrl && (
        <a
          href={dmUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={`Open Instagram DM with @${handle}`}
          className={btnBase}
        >
          <MessageCircle className="w-3.5 h-3.5" />
          DM creator
        </a>
      )}

      {/* Subtle refresh — kept accessible but out of the primary action stack */}
      <button
        onClick={onRefresh}
        disabled={loading}
        title="Re-fetch live data via Apify"
        className="self-center inline-flex items-center gap-1.5 text-[11px] text-white/40 hover:text-white/80 disabled:opacity-50 transition mt-1"
      >
        {loading ? (
          <Loader2 className="w-3 h-3 animate-spin" />
        ) : (
          <RefreshCw className="w-3 h-3" />
        )}
        Refresh live data
      </button>
    </div>
  );
}

/**
 * Render bio text, turning any email-shaped substring into a clickable
 * chip that opens a pre-filled Gmail compose tab. Non-email runs are
 * rendered as plain text, preserving the bio's original formatting.
 */
function BioWithEmailLinks({
  text, influencer, live,
}: {
  text: string;
  influencer: Influencer;
  live: LiveStats | null;
}) {
  const emailRegex = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = emailRegex.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    const email = match[0];
    const composeUrl = buildGmailComposeUrl({
      to: email,
      body: buildOutreachBody(influencer, live),
    });
    parts.push(
      <a
        key={`${match.index}-${email}`}
        href={composeUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={`Compose email to ${email} in Gmail`}
        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-violet-200 hover:text-violet-100 hover:bg-violet-500/10 underline decoration-violet-400/40 hover:decoration-violet-300 underline-offset-2 transition-colors"
      >
        <Mail className="w-3 h-3" />
        {email}
      </a>,
    );
    lastIndex = match.index + email.length;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return <>{parts}</>;
}

/**
 * Build the templated outreach email body. {firstName} is auto-filled from
 * the creator's display name; {Your name} is left as a literal placeholder
 * for the sender to replace before hitting send.
 */
function buildOutreachBody(influencer: Influencer, live: LiveStats | null): string {
  const fullName = live?.fullName || influencer.name;
  const firstName = fullName.split(/\s+/)[0] || fullName;
  const platformLabel = influencer.platform === "instagram" ? "Instagram" : "YouTube";
  return [
    `Hi ${firstName},`,
    ``,
    `I'm reaching out from Scaler. We came across your content on ${platformLabel} and would love to explore a potential collaboration.`,
    ``,
    `Open to a quick chat?`,
    ``,
    `Best,`,
    `{Your name}`,
  ].join("\n");
}

function GenreTag({ tone, label }: { tone: "violet" | "sky"; label: string }) {
  const cls = tone === "violet"
    ? "bg-violet-500/15 text-violet-200 border-violet-400/30"
    : "bg-sky-500/15 text-sky-200 border-sky-400/30";
  return (
    <span className={`px-2 py-0.5 text-[11px] rounded-full border ${cls}`}>{label}</span>
  );
}

function FollowerHero({
  live, loading, sheetCount, sheetRaw, platform,
}: {
  live: LiveStats | null;
  loading: boolean;
  sheetCount: number | null;
  sheetRaw: string | null;
  platform: "instagram" | "youtube";
}) {
  const liveAvailable = live?.source === "apify" && live.followers != null;
  const displayedNumber = liveAvailable ? live!.followers! : sheetCount;
  const displayedString = displayedNumber != null ? formatCount(displayedNumber) : (sheetRaw ?? "—");
  const label = platform === "youtube" ? "subscribers" : "followers";

  const delta = liveAvailable && sheetCount ? live!.followers! - sheetCount : null;
  const pct = delta != null && sheetCount ? (delta / sheetCount) * 100 : null;

  return (
    <div>
      <div className="flex items-end gap-3 flex-wrap">
        <div className="text-5xl font-semibold text-white tabular-nums leading-none">
          {loading ? <span className="inline-block w-32 h-12 rounded-lg shimmer align-middle" /> : displayedString}
        </div>
        <div className="text-base text-white/40 pb-1">{label}</div>
        {liveAvailable && (
          <div className="flex items-center gap-1.5 pb-1.5 ml-1">
            <span className="relative flex h-2 w-2">
              <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping" />
              <span className="relative rounded-full h-2 w-2 bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            </span>
            <span className="text-[11px] uppercase tracking-wider text-emerald-300/90 font-medium">LIVE</span>
          </div>
        )}
      </div>
      <div className="mt-2 flex items-center gap-3 text-xs text-white/40 flex-wrap">
        {liveAvailable ? (
          <>
            <span>Updated just now via Apify</span>
            {delta != null && pct != null && sheetCount != null && (
              <span className={`tabular-nums ${delta >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
                {delta >= 0 ? "↑" : "↓"} {formatCount(Math.abs(delta))} ({pct >= 0 ? "+" : ""}{pct.toFixed(1)}%) vs sheet ({formatCount(sheetCount)})
              </span>
            )}
          </>
        ) : loading ? (
          <LiveFetchTimer platform={platform} />
        ) : live?.source === "error" ? (
          <span className="text-rose-300/80">Live fetch failed · showing sheet value · {live.error?.slice(0, 80)}</span>
        ) : (
          <span>Showing sheet value · click Refresh for live</span>
        )}
      </div>
    </div>
  );
}

function Avatar({ live, fallback, platform, loading }: {
  live: LiveStats | null;
  fallback: string;
  platform: "instagram" | "youtube";
  loading: boolean;
}) {
  const initials = fallback.split(" ").map((w) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
  const gradient = platform === "instagram"
    ? "from-fuchsia-500 via-pink-500 to-orange-400"
    : "from-red-500 to-red-600";

  // Track per-URL load/fail state so a stale-or-blocked CDN URL falls back
  // to the gradient-initials avatar instead of rendering a broken <img> with
  // the alt text overlaid (the "hiten.codes" overlay bug).
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  useEffect(() => {
    setImgFailed(false);
    setImgLoaded(false);
  }, [live?.profilePicUrl]);

  const showImage = !loading && !!live?.profilePicUrl && !imgFailed;

  return (
    <div className="relative w-28 h-28 flex-shrink-0">
      <div className={`absolute inset-0 rounded-3xl bg-gradient-to-br ${gradient} blur-xl opacity-50`} />
      <div className={`relative w-full h-full rounded-3xl bg-gradient-to-br ${gradient} p-[2px]`}>
        <div className="relative w-full h-full rounded-[22px] bg-black/40 flex items-center justify-center overflow-hidden">
          {loading ? (
            <div className="w-full h-full shimmer" />
          ) : showImage ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={live!.profilePicUrl!}
                alt=""
                referrerPolicy="no-referrer"
                onLoad={() => setImgLoaded(true)}
                onError={() => setImgFailed(true)}
                className={`w-full h-full object-cover transition-opacity duration-300 ${imgLoaded ? "opacity-100" : "opacity-0"}`}
              />
              {!imgLoaded && (
                <span className="absolute text-3xl font-semibold text-white/80 select-none">{initials}</span>
              )}
            </>
          ) : (
            <span className="text-3xl font-semibold text-white/80 select-none">{initials}</span>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, tone, small }: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: "violet" | "sky" | "pink" | "emerald" | "amber" | "slate";
  small?: boolean;
}) {
  const tones: Record<string, string> = {
    violet: "from-violet-500/20 to-violet-500/0 text-violet-300",
    sky: "from-sky-500/20 to-sky-500/0 text-sky-300",
    pink: "from-pink-500/20 to-pink-500/0 text-pink-300",
    emerald: "from-emerald-500/20 to-emerald-500/0 text-emerald-300",
    amber: "from-amber-500/20 to-amber-500/0 text-amber-300",
    slate: "from-slate-400/20 to-slate-400/0 text-slate-300",
  };
  return (
    <div className="glass p-5 relative overflow-hidden group hover:border-white/[0.16] transition-colors">
      <div className={`absolute inset-0 bg-gradient-to-br ${tones[tone]} opacity-50 pointer-events-none`} />
      <div className="relative">
        <div className={`flex items-center gap-2 text-xs uppercase tracking-wider ${tones[tone].split(" ").slice(-1)} mb-2`}>
          {icon}
          <span>{label}</span>
        </div>
        <div className={small ? "text-base font-medium text-white/95 truncate" : "text-2xl font-semibold text-white tabular-nums"}>
          {value}
        </div>
      </div>
    </div>
  );
}

function LiveFetchTimer({ platform }: { platform: "instagram" | "youtube" }) {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const expected = platform === "instagram" ? "~5–15s" : "~15–90s (cold start)";
  return (
    <span>
      Fetching live from Apify · {secs}s elapsed · expected {expected}
    </span>
  );
}

/**
 * Live engagement panel — public engagement metrics computed from the
 * creator's last 30 days of posts (avg likes, avg comments, avg Reel views,
 * engagement rate). Sheet baseline (the "Engagement" + "Avg views" values
 * the user typed into Google Sheets) is shown side-by-side for comparison.
 */
function LiveEngagementPanel({
  engagement, loading, sheetEngagement, sheetAvgViews,
}: {
  engagement: LiveEngagement | undefined;
  loading: boolean;
  sheetEngagement: number | null;
  sheetAvgViews: number | null;
}) {
  // While loading the live fetch, show a skeleton so the layout doesn't jump.
  if (loading) {
    return (
      <div className="glass-strong p-6 relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-violet-500/10 blur-3xl pointer-events-none" />
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-3.5 h-3.5 text-violet-300" />
          <span className="text-[10px] uppercase tracking-[0.14em] font-semibold text-violet-300">
            Live engagement · last 30 days
          </span>
        </div>
        <div className="h-10 w-32 rounded shimmer mb-6" />
        <div className="grid grid-cols-3 gap-3">
          <div className="h-16 rounded-xl shimmer" />
          <div className="h-16 rounded-xl shimmer" />
          <div className="h-16 rounded-xl shimmer" />
        </div>
      </div>
    );
  }

  // No engagement object means the actor didn't return a posts array at all.
  if (!engagement) return null;

  // Posts exist but none fall in the 30-day window → creator hasn't posted recently.
  if (engagement.postsAnalyzed === 0) {
    return (
      <div className="glass p-5 flex items-center gap-3 text-sm text-white/60">
        <Info className="w-4 h-4 text-violet-300 flex-shrink-0" />
        <span>
          No posts in the last {engagement.windowDays} days — live engagement metrics not available.
        </span>
      </div>
    );
  }

  const tier = engagementTier(engagement.engagementRate);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="glass-strong p-6 relative overflow-hidden"
    >
      <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-gradient-to-br from-violet-500/20 via-pink-500/10 to-transparent blur-3xl pointer-events-none" />

      {/* Section header */}
      <div className="relative flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-violet-300" />
          <span className="text-[10px] uppercase tracking-[0.14em] font-semibold text-violet-300">
            Live engagement
          </span>
          <span className="text-[10px] uppercase tracking-wider text-white/35">
            · last {engagement.windowDays} days · from {engagement.postsAnalyzed} post{engagement.postsAnalyzed !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      <div className="relative grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Headline: engagement rate */}
        <div className="lg:col-span-1">
          <div className="text-[10px] uppercase tracking-wider text-white/45 mb-1">Engagement rate</div>
          <div className="flex items-baseline gap-2">
            <span className="text-5xl font-semibold text-white tabular-nums leading-none">
              {engagement.engagementRate != null ? `${engagement.engagementRate.toFixed(2)}%` : "—"}
            </span>
          </div>
          {tier && (
            <div className={`mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${tier.classes}`}>
              <span>{tier.emoji}</span>
              <span>{tier.label}</span>
            </div>
          )}
          <div className="text-[10px] text-white/35 mt-3 leading-relaxed">
            (avg likes + avg comments) ÷ followers. Industry norms shift with follower size.
          </div>
        </div>

        {/* Per-post breakdown */}
        <div className="lg:col-span-2 grid grid-cols-3 gap-3">
          <MiniMetric
            icon={<Heart className="w-3.5 h-3.5" />}
            label="Avg likes"
            value={engagement.avgLikes != null ? formatCount(engagement.avgLikes) : "—"}
            tone="pink"
          />
          <MiniMetric
            icon={<MessageCircle className="w-3.5 h-3.5" />}
            label="Avg comments"
            value={engagement.avgComments != null ? formatCount(engagement.avgComments) : "—"}
            tone="sky"
          />
          <MiniMetric
            icon={<Play className="w-3.5 h-3.5" />}
            label="Avg Reel views"
            value={engagement.avgReelViews != null ? formatCount(engagement.avgReelViews) : "—"}
            tone="violet"
            note={engagement.avgReelViews == null ? "no Reels" : undefined}
          />
        </div>
      </div>

      {/* Sheet baseline for side-by-side comparison */}
      {(sheetEngagement != null || sheetAvgViews != null) && (
        <div className="relative mt-5 pt-4 border-t border-white/[0.05] flex flex-wrap gap-x-6 gap-y-2 text-[11px]">
          <div className="flex items-center gap-1.5 text-white/45">
            <span className="uppercase tracking-wider text-white/35">Sheet baseline</span>
          </div>
          {sheetEngagement != null && (
            <div className="text-white/60">
              Engagement: <span className="text-white/85 tabular-nums font-medium">{formatCount(sheetEngagement)}</span>
            </div>
          )}
          {sheetAvgViews != null && (
            <div className="text-white/60">
              Avg views / post: <span className="text-white/85 tabular-nums font-medium">{formatCount(sheetAvgViews)}</span>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}

function MiniMetric({
  icon, label, value, tone, note,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: "violet" | "pink" | "sky";
  note?: string;
}) {
  const toneStyles: Record<string, string> = {
    violet: "from-violet-500/15 to-violet-500/0 text-violet-300 border-violet-400/15",
    pink: "from-pink-500/15 to-pink-500/0 text-pink-300 border-pink-400/15",
    sky: "from-sky-500/15 to-sky-500/0 text-sky-300 border-sky-400/15",
  };
  const colorClass = toneStyles[tone].split(" ").find(c => c.startsWith("text-")) || "text-white";
  return (
    <div className={`rounded-xl border bg-gradient-to-br p-3 ${toneStyles[tone]}`}>
      <div className={`flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-medium ${colorClass}`}>
        {icon}
        <span>{label}</span>
      </div>
      <div className="text-xl font-semibold text-white tabular-nums mt-1.5">
        {value}
      </div>
      {note && <div className="text-[10px] text-white/35 mt-0.5">{note}</div>}
    </div>
  );
}

/**
 * Map engagement rate → tier label. Thresholds based on the industry-standard
 * public-data benchmarks (Heepsy, Influencer Marketing Hub). Note these vary
 * by follower size — mega creators routinely fall below 1% which is normal
 * for their bracket. We surface that nuance in the helper text under the rate.
 */
function engagementTier(rate: number | null): { emoji: string; label: string; classes: string } | null {
  if (rate == null) return null;
  if (rate >= 6) return { emoji: "✨", label: "Exceptional", classes: "bg-emerald-500/15 text-emerald-200 border-emerald-400/25" };
  if (rate >= 3) return { emoji: "🚀", label: "Strong", classes: "bg-violet-500/15 text-violet-200 border-violet-400/25" };
  if (rate >= 1) return { emoji: "⚖️", label: "Average", classes: "bg-sky-500/15 text-sky-200 border-sky-400/25" };
  return { emoji: "🔻", label: "Below average", classes: "bg-amber-500/15 text-amber-200 border-amber-400/25" };
}

function LiveError({ message }: { message: string }) {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="glass p-5 flex items-start gap-3 border-rose-400/20"
    >
      <AlertCircle className="w-5 h-5 text-rose-300 flex-shrink-0 mt-0.5" />
      <div>
        <div className="text-sm text-white/90">Couldn&apos;t fetch live data</div>
        <div className="text-xs text-white/50 mt-1 font-mono">{message}</div>
      </div>
    </motion.div>
  );
}

function EmptyState() {
  return (
    <div className="flex-1 flex items-center justify-center h-full">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.4 }}
        className="text-center max-w-md px-8"
      >
        <div className="w-20 h-20 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-violet-500/30 via-pink-500/20 to-sky-500/30 flex items-center justify-center backdrop-blur-xl border border-white/10">
          <Sparkles className="w-8 h-8 text-white/80" />
        </div>
        <h2 className="text-3xl font-semibold text-gradient mb-3">Pick an influencer</h2>
        <p className="text-white/50 text-sm leading-relaxed">
          Search by name, handle, or genre on the left.
          Click any result to see the full profile with a live follower count pulled straight from {`{Instagram | YouTube}`}.
        </p>
      </motion.div>
    </div>
  );
}
