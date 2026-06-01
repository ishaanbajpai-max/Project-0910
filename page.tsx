"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Users, TrendingUp, ArrowRight, Sparkles,
  Layers, Activity,
} from "lucide-react";
import { InstagramIcon, YoutubeIcon } from "@/components/BrandIcons";
import { GenreDonutCard, PlatformSplitCard, TiersCard, InsightsCard } from "@/components/DashboardCharts";
import type { Influencer } from "@/lib/types";
import { formatCount } from "@/lib/parse";

interface DashboardResponse {
  ok: boolean;
  totals: { total: number; instagram: number; youtube: number; lastSyncedAt: string | null };
  totalReach: { all: number; instagram: number; youtube: number };
  genres: { name: string; count: number; instagram: number; youtube: number; reach: number }[];
  topInfluencers: Influencer[];
  tiers: { name: string; min: number; max: number | null; count: number; reach: number }[];
  avgReachPerInfluencer: number;
  medianFollowers: number;
  top10ReachPct: number;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/stats", { cache: "no-store" });
      const json: DashboardResponse = await res.json();
      if (json.ok) setData(json);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const handler = () => load();
    window.addEventListener("influencers:synced", handler);
    return () => window.removeEventListener("influencers:synced", handler);
  }, [load]);

  // Auto-generated executive insights from the data
  const insights = useMemo(() => {
    if (!data) return [];
    const dominant = [...data.genres].sort((a, b) => b.count - a.count)[0];
    const dominantPct = dominant ? (dominant.count / data.totals.total) * 100 : 0;
    const mega = data.tiers.find((t) => t.name === "Mega");
    const micro = data.tiers.find((t) => t.name === "Micro");
    const reachIgPct = (data.totalReach.instagram / data.totalReach.all) * 100;
    const reachYtPct = (data.totalReach.youtube / data.totalReach.all) * 100;
    const skewedTo = reachYtPct > reachIgPct ? "YouTube" : "Instagram";
    const skewedPct = Math.max(reachIgPct, reachYtPct);
    const ratio = data.avgReachPerInfluencer && data.medianFollowers
      ? (data.avgReachPerInfluencer / data.medianFollowers).toFixed(1)
      : "—";

    return [
      {
        icon: "🎯",
        tone: "violet" as const,
        headline: `${dominant?.name ?? "—"} dominates your roster`,
        detail: `${dominant?.count ?? 0} influencers (${dominantPct.toFixed(0)}% of all) work in this genre, with ${formatCount(dominant?.reach ?? 0)} combined reach.`,
      },
      {
        icon: "📊",
        tone: "sky" as const,
        headline: `${skewedTo} drives ${skewedPct.toFixed(0)}% of total reach`,
        detail: `Despite ${data.totals.instagram} IG vs ${data.totals.youtube} YT influencers, the reach split is heavily ${skewedTo.toLowerCase()}-weighted — typical of long-form video.`,
      },
      {
        icon: "👑",
        tone: "pink" as const,
        headline: `Top 10 account for ${data.top10ReachPct.toFixed(0)}% of total reach`,
        detail: `${mega?.count ?? 0} mega-tier influencers (>1M followers) carry the bulk of your reach. Significant concentration at the top.`,
      },
      {
        icon: "⚖️",
        tone: "emerald" as const,
        headline: `Mean ${formatCount(data.avgReachPerInfluencer)} vs median ${formatCount(data.medianFollowers)}`,
        detail: `Average is ${ratio}× the median — a strong right-skew. Half your roster sits below ${formatCount(data.medianFollowers)}, but mega creators pull the mean up.`,
      },
      {
        icon: "🌱",
        tone: "amber" as const,
        headline: `${micro?.count ?? 0} micro-influencers (<100K) for niche campaigns`,
        detail: `These have ${formatCount(micro?.reach ?? 0)} combined reach but typically deliver higher engagement rates and lower CPMs than mega tier.`,
      },
    ];
  }, [data]);

  if (loading || !data) {
    return (
      <div className="p-6 h-full">
        <div className="grid grid-cols-5 gap-4 mb-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 rounded-2xl shimmer" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-5">
          <div className="h-80 rounded-2xl shimmer" />
          <div className="h-80 rounded-2xl shimmer" />
        </div>
      </div>
    );
  }

  if (data.totals.total === 0) {
    return <EmptyState />;
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-6 max-w-[1600px] mx-auto space-y-5">
        {/* KPI strip */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <KpiCard
            label="Total Influencers"
            value={data.totals.total.toLocaleString()}
            sub={`${data.totals.instagram} IG · ${data.totals.youtube} YT`}
            icon={<Users className="w-4 h-4" />}
            tone="violet"
          />
          <KpiCard
            label="Combined Reach"
            value={formatCount(data.totalReach.all)}
            sub="across both platforms"
            icon={<TrendingUp className="w-4 h-4" />}
            tone="emerald"
          />
          <KpiCard
            label="Avg Reach"
            value={formatCount(data.avgReachPerInfluencer)}
            sub={`median ${formatCount(data.medianFollowers)}`}
            icon={<Activity className="w-4 h-4" />}
            tone="sky"
          />
          <KpiCard
            label="Unique Genres"
            value={data.genres.length.toString()}
            sub="categorical diversity"
            icon={<Layers className="w-4 h-4" />}
            tone="amber"
          />
          <KpiCard
            label="Top-10 Concentration"
            value={`${data.top10ReachPct.toFixed(0)}%`}
            sub="of total reach"
            icon={<Sparkles className="w-4 h-4" />}
            tone="pink"
          />
        </div>

        {/* Distribution row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <GenreDonutCard genres={data.genres} totalCount={data.totals.total} />
          <PlatformSplitCard
            igCount={data.totals.instagram}
            ytCount={data.totals.youtube}
            igReach={data.totalReach.instagram}
            ytReach={data.totalReach.youtube}
          />
        </div>

        {/* Tiers + Insights row */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <div className="lg:col-span-2">
            <TiersCard tiers={data.tiers} totalCount={data.totals.total} />
          </div>
          <div className="lg:col-span-3">
            <InsightsCard insights={insights} />
          </div>
        </div>

        {/* Top influencers */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="glass-strong p-6 relative overflow-hidden"
        >
          <div className="absolute -top-20 -left-20 w-64 h-64 rounded-full bg-violet-500/10 blur-3xl pointer-events-none" />
          <div className="relative flex items-center justify-between mb-4">
            <div>
              <div className="text-[10px] uppercase tracking-[0.14em] font-semibold text-violet-300 mb-1">Power List</div>
              <h2 className="text-base font-semibold text-white tracking-tight">Top 10 by Followers</h2>
            </div>
            <Link href="/search" className="text-xs text-white/40 hover:text-white/80 transition inline-flex items-center gap-1">
              Search all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="relative grid grid-cols-1 md:grid-cols-2 gap-1.5">
            {data.topInfluencers.map((inf, i) => (
              <Link
                key={inf.id}
                href={`/search?q=${encodeURIComponent(inf.name)}`}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/[0.04] border border-transparent hover:border-white/[0.06] transition group"
              >
                <span className="text-[11px] text-white/30 font-mono w-6 tabular-nums">{(i + 1).toString().padStart(2, "0")}</span>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg ${
                  inf.platform === "instagram"
                    ? "bg-gradient-to-br from-fuchsia-500 via-pink-500 to-orange-400 shadow-pink-500/20"
                    : "bg-gradient-to-br from-red-500 to-red-600 shadow-red-500/20"
                }`}>
                  {inf.platform === "instagram"
                    ? <InstagramIcon className="w-4 h-4 text-white" />
                    : <YoutubeIcon className="w-4 h-4 text-white" />
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-white/95 truncate font-medium">{inf.name}</div>
                  <div className="text-[11px] text-white/40 truncate">{inf.genre ?? "—"}</div>
                </div>
                <div className="text-sm text-white/90 tabular-nums font-semibold">
                  {inf.followersNumeric ? formatCount(inf.followersNumeric) : "—"}
                </div>
              </Link>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function KpiCard({ label, value, sub, icon, tone }: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ReactNode;
  tone: "violet" | "pink" | "emerald" | "sky" | "amber";
}) {
  const tones: Record<string, { grad: string; text: string }> = {
    violet:  { grad: "from-violet-500/25 via-violet-500/5 to-transparent", text: "text-violet-300" },
    pink:    { grad: "from-pink-500/25 via-pink-500/5 to-transparent",   text: "text-pink-300" },
    emerald: { grad: "from-emerald-500/25 via-emerald-500/5 to-transparent", text: "text-emerald-300" },
    sky:     { grad: "from-sky-500/25 via-sky-500/5 to-transparent",     text: "text-sky-300" },
    amber:   { grad: "from-amber-500/25 via-amber-500/5 to-transparent", text: "text-amber-300" },
  };
  const t = tones[tone];
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="glass-strong p-4 relative overflow-hidden"
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${t.grad} pointer-events-none`} />
      <div className="relative">
        <div className={`flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] font-semibold ${t.text}`}>
          {icon}
          <span>{label}</span>
        </div>
        <div className="text-2xl font-bold text-white mt-2 tabular-nums leading-none">{value}</div>
        {sub && <div className="text-[11px] text-white/40 mt-1.5">{sub}</div>}
      </div>
    </motion.div>
  );
}

function EmptyState() {
  return (
    <div className="h-full flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center max-w-md px-8"
      >
        <div className="w-20 h-20 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-violet-500/30 via-pink-500/20 to-sky-500/30 flex items-center justify-center backdrop-blur-xl border border-white/10">
          <Sparkles className="w-8 h-8 text-white/80" />
        </div>
        <h2 className="text-3xl font-semibold text-gradient mb-3">No data yet</h2>
        <p className="text-white/50 text-sm leading-relaxed">
          Click <span className="text-violet-300 font-medium">Sync from Sheet</span> in the top right to pull your influencers from Google Sheets.
        </p>
      </motion.div>
    </div>
  );
}
