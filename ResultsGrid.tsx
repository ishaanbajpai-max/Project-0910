"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Users } from "lucide-react";
import { InstagramIcon, YoutubeIcon } from "./BrandIcons";
import type { Influencer } from "@/lib/types";
import { formatCount, getAvatarUrl } from "@/lib/parse";

interface Props {
  results: Influencer[];
  loading: boolean;
  onSelect: (inf: Influencer) => void;
  totalInDb: number;
}

export default function ResultsGrid({ results, loading, onSelect, totalInDb }: Props) {
  // Loading skeleton
  if (loading && results.length === 0) {
    return (
      <div className="h-full overflow-y-auto p-6">
        <div
          className="grid gap-4"
          style={{ gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))" }}
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="rounded-2xl shimmer h-[220px]" />
          ))}
        </div>
      </div>
    );
  }

  // Empty state
  if (results.length === 0 && !loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center max-w-sm px-8"
        >
          <div className="w-20 h-20 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-violet-500/30 via-pink-500/20 to-sky-500/30 flex items-center justify-center backdrop-blur-xl border border-white/10">
            <Sparkles className="w-8 h-8 text-white/80" />
          </div>
          <h2 className="text-2xl font-semibold text-gradient mb-3">
            {totalInDb === 0 ? "No data yet" : "No matches"}
          </h2>
          <p className="text-white/50 text-sm leading-relaxed">
            {totalInDb === 0
              ? "Click Sync from Sheet in the top bar to pull in your influencer roster."
              : "Try adjusting your search or filters to find what you're looking for."}
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Results count header */}
      <div className="flex-shrink-0 px-6 pt-5 pb-3 flex items-center gap-2">
        <Users className="w-3.5 h-3.5 text-white/40" />
        <span className="text-sm text-white/50">
          <span className="text-white/90 font-semibold tabular-nums">{results.length}</span>
          {" "}influencer{results.length !== 1 ? "s" : ""}
          {loading && <span className="ml-2 text-violet-300 text-xs">updating…</span>}
        </span>
      </div>

      {/* Card grid */}
      <div className="flex-1 overflow-y-auto px-6 pb-6">
        <AnimatePresence mode="popLayout">
          <div
            className="grid gap-4"
            style={{ gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))" }}
          >
            {results.map((inf, i) => (
              <InfluencerCard
                key={inf.id}
                influencer={inf}
                index={i}
                onClick={() => onSelect(inf)}
              />
            ))}
          </div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function InfluencerCard({
  influencer, index, onClick,
}: {
  influencer: Influencer;
  index: number;
  onClick: () => void;
}) {
  const isIG = influencer.platform === "instagram";
  const gradient = isIG
    ? "from-fuchsia-500 via-pink-500 to-orange-400"
    : "from-red-500 to-red-600";
  const glowColor = isIG ? "rgba(236,72,153,0.25)" : "rgba(239,68,68,0.25)";

  const initials = influencer.name
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  // Avatar source:
  //   - YouTube: try unavatar.io (free CDN proxy, works reliably for YT) →
  //     fall back to platform-gradient initials if the image fails to load.
  //   - Instagram: skip image entirely. Instagram's anti-hotlinking blocks
  //     every viable scraping path (unavatar 403s, raw IG CDN URLs fail in
  //     browsers due to signed-URL + referrer checks). The only reliable
  //     fix is a server-side binary proxy, which we decided was overkill.
  //     Initials in the IG brand-gradient ring keep the cards looking sharp.
  const avatarUrl = influencer.platform === "youtube"
    ? getAvatarUrl({
        platform: influencer.platform,
        handle: influencer.handle,
        profileUrl: influencer.profileUrl,
      })
    : null;
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const showImage = avatarUrl != null && !imgFailed;

  return (
    <motion.button
      layout
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.012, 0.18) }}
      onClick={onClick}
      className="group text-left glass-strong p-5 rounded-2xl relative overflow-hidden flex flex-col items-center text-center transition-all duration-200 hover:border-white/[0.18] hover:scale-[1.02] active:scale-[0.99] cursor-pointer"
      style={{ boxShadow: "0 4px 24px rgba(0,0,0,0.3)" }}
    >
      {/* Glow halo on hover */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-2xl"
        style={{ background: `radial-gradient(circle at 50% 0%, ${glowColor}, transparent 70%)` }}
      />

      {/* Platform-colored avatar */}
      <div className="relative mb-4 flex-shrink-0">
        {/* outer glow ring */}
        <div className={`absolute inset-0 rounded-full bg-gradient-to-br ${gradient} blur-lg opacity-40 scale-110`} />
        <div className={`relative w-20 h-20 rounded-full bg-gradient-to-br ${gradient} p-[2.5px] shadow-lg`}>
          <div className="relative w-full h-full rounded-full bg-[#0d0c18] flex items-center justify-center overflow-hidden">
            {showImage ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={avatarUrl!}
                  alt={influencer.name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onLoad={() => setImgLoaded(true)}
                  onError={() => setImgFailed(true)}
                  className={`w-full h-full object-cover transition-opacity duration-300 ${
                    imgLoaded ? "opacity-100" : "opacity-0"
                  }`}
                />
                {/* Initials shown underneath until the image loads, so there's never a blank circle */}
                {!imgLoaded && (
                  <span className="absolute text-xl font-bold text-white/80 leading-none select-none">
                    {initials}
                  </span>
                )}
              </>
            ) : (
              <span className="text-xl font-bold text-white/90 leading-none select-none">
                {initials}
              </span>
            )}
          </div>
        </div>
        {/* Platform icon badge */}
        <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center border-2 border-[#0d0c18] shadow-md`}>
          {isIG
            ? <InstagramIcon className="w-3 h-3 text-white" />
            : <YoutubeIcon className="w-3 h-3 text-white" />
          }
        </div>
      </div>

      {/* Name */}
      <div className="w-full mb-1">
        <div className="text-sm font-semibold text-white/95 leading-snug truncate group-hover:text-white transition-colors">
          {influencer.name}
        </div>
        {influencer.handle && (
          <div className="text-[11px] text-white/40 font-mono truncate mt-0.5">
            {influencer.handle}
          </div>
        )}
      </div>

      {/* Genre tag */}
      {influencer.genre && (
        <div className="mt-2 mb-3">
          <span className="inline-block px-2 py-0.5 text-[10px] rounded-full bg-violet-500/15 text-violet-200 border border-violet-400/25 truncate max-w-[150px]">
            {influencer.genre}
          </span>
        </div>
      )}

      {/* Divider */}
      <div className="w-full border-t border-white/[0.06] my-2" />

      {/* Follower count */}
      <div className="w-full flex items-center justify-between mt-1">
        <span className="text-[10px] uppercase tracking-wider text-white/35 font-medium">
          {isIG ? "Followers" : "Subscribers"}
        </span>
        <span className="text-sm font-bold text-white/90 tabular-nums">
          {influencer.followersNumeric
            ? formatCount(influencer.followersNumeric)
            : influencer.followersRaw ?? "—"}
        </span>
      </div>

      {/* Commercials row (if present) */}
      {influencer.commercialsRaw && influencer.commercialsRaw.toLowerCase() !== "awaiting" && (
        <div className="w-full flex items-center justify-between mt-1.5">
          <span className="text-[10px] uppercase tracking-wider text-white/35 font-medium">Rate</span>
          <span className="text-[11px] text-emerald-300 font-medium tabular-nums">
            {influencer.commercialsRaw}
          </span>
        </div>
      )}
    </motion.button>
  );
}
