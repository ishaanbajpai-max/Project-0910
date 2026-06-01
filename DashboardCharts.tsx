"use client";

import { motion } from "framer-motion";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, LabelList,
} from "recharts";
import Link from "next/link";
import { InstagramIcon, YoutubeIcon } from "./BrandIcons";
import { formatCount } from "@/lib/parse";

// Premium accent palette — used across all charts for consistency
export const PALETTE = [
  "#a78bfa", "#38bdf8", "#f472b6", "#34d399", "#fbbf24",
  "#f87171", "#60a5fa", "#c084fc", "#22d3ee", "#fb923c",
  "#a3e635", "#fb7185",
];

const TOOLTIP_STYLE = {
  background: "rgba(15, 14, 25, 0.96)",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: "12px",
  backdropFilter: "blur(20px)",
  fontSize: "12px",
  color: "white",
  padding: "8px 12px",
  boxShadow: "0 20px 60px -10px rgba(0,0,0,0.5)",
};

// ===== Genre Donut Chart =====

interface GenreData {
  name: string;
  count: number;
  reach: number;
  instagram: number;
  youtube: number;
}

export function GenreDonutCard({ genres, totalCount }: { genres: GenreData[]; totalCount: number }) {
  // Bucket beyond top 8 as "Others" to keep the donut readable
  const TOP_N = 8;
  const sorted = [...genres].sort((a, b) => b.count - a.count);
  const top = sorted.slice(0, TOP_N);
  const rest = sorted.slice(TOP_N);
  const restCount = rest.reduce((s, g) => s + g.count, 0);
  const restReach = rest.reduce((s, g) => s + g.reach, 0);
  const chartData = restCount > 0
    ? [...top, { name: `Others (${rest.length})`, count: restCount, reach: restReach, instagram: 0, youtube: 0 }]
    : top;

  const dominantGenre = sorted[0];
  const dominantPct = totalCount > 0 ? ((dominantGenre?.count ?? 0) / totalCount) * 100 : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="glass-strong p-6 relative overflow-hidden"
    >
      <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-violet-500/15 blur-3xl pointer-events-none" />
      <div className="relative flex items-start justify-between mb-4">
        <div>
          <div className="text-[10px] uppercase tracking-[0.14em] font-semibold text-violet-300 mb-1">Genre Distribution</div>
          <h2 className="text-base font-semibold text-white tracking-tight">By count</h2>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase tracking-wider text-white/40">Dominant</div>
          <div className="text-sm font-semibold text-white">{dominantGenre?.name ?? "—"}</div>
          <div className="text-[11px] text-violet-300 tabular-nums">{dominantPct.toFixed(1)}%</div>
        </div>
      </div>
      <div className="relative grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
        <div className="md:col-span-2 h-56 relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="count"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={88}
                paddingAngle={2}
                stroke="rgba(0,0,0,0.5)"
                strokeWidth={2}
              >
                {chartData.map((_, i) => (
                  <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value, _name, entry) => {
                  const p = (entry as { payload?: GenreData }).payload;
                  return [
                    `${value} influencers · ${formatCount(p?.reach ?? 0)} reach`,
                    p?.name ?? "",
                  ];
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          {/* Center label */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center">
              <div className="text-2xl font-bold text-white tabular-nums leading-none">{genres.length}</div>
              <div className="text-[10px] uppercase tracking-wider text-white/40 mt-0.5">genres</div>
            </div>
          </div>
        </div>

        <div className="md:col-span-3 space-y-1 max-h-56 overflow-y-auto pr-1">
          {chartData.map((g, i) => {
            const pct = totalCount > 0 ? (g.count / totalCount) * 100 : 0;
            const isOthers = g.name.startsWith("Others");
            const content = (
              <div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/[0.04] transition group cursor-pointer">
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ background: PALETTE[i % PALETTE.length], boxShadow: `0 0 8px ${PALETTE[i % PALETTE.length]}40` }}
                />
                <span className="text-sm text-white/90 flex-1 truncate">{g.name}</span>
                <span className="text-[11px] text-white/40 tabular-nums w-10 text-right">{pct.toFixed(1)}%</span>
                <span className="text-xs text-white/70 tabular-nums w-8 text-right">{g.count}</span>
              </div>
            );
            return isOthers ? (
              <div key={g.name}>{content}</div>
            ) : (
              <Link key={g.name} href={`/search?q=${encodeURIComponent(g.name)}`}>{content}</Link>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}

// ===== Platform Split Card =====

export function PlatformSplitCard({
  igCount, ytCount, igReach, ytReach,
}: {
  igCount: number; ytCount: number;
  igReach: number; ytReach: number;
}) {
  const total = igCount + ytCount;
  const totalReach = igReach + ytReach;
  const data = [
    { name: "Instagram", value: igCount, fill: "#ec4899" },
    { name: "YouTube", value: ytCount, fill: "#ef4444" },
  ];
  const igCountPct = total > 0 ? (igCount / total) * 100 : 0;
  const ytCountPct = total > 0 ? (ytCount / total) * 100 : 0;
  const igReachPct = totalReach > 0 ? (igReach / totalReach) * 100 : 0;
  const ytReachPct = totalReach > 0 ? (ytReach / totalReach) * 100 : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.05 }}
      className="glass-strong p-6 relative overflow-hidden"
    >
      <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-pink-500/15 blur-3xl pointer-events-none" />
      <div className="relative mb-4">
        <div className="text-[10px] uppercase tracking-[0.14em] font-semibold text-pink-300 mb-1">Platform Split</div>
        <h2 className="text-base font-semibold text-white tracking-tight">Count vs. reach by platform</h2>
      </div>
      <div className="relative grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
        <div className="md:col-span-2 h-56 relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={88}
                paddingAngle={3}
                stroke="rgba(0,0,0,0.5)"
                strokeWidth={2}
              >
                {data.map((d, i) => <Cell key={i} fill={d.fill} />)}
              </Pie>
              <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`${v} influencers`, ""]} />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center">
              <div className="text-2xl font-bold text-white tabular-nums leading-none">{total}</div>
              <div className="text-[10px] uppercase tracking-wider text-white/40 mt-0.5">total</div>
            </div>
          </div>
        </div>

        <div className="md:col-span-3 space-y-2.5">
          <PlatformRow
            label="Instagram"
            icon={<InstagramIcon className="w-3.5 h-3.5 text-white" />}
            gradient="from-fuchsia-500 via-pink-500 to-orange-400"
            count={igCount}
            countPct={igCountPct}
            reach={igReach}
            reachPct={igReachPct}
          />
          <PlatformRow
            label="YouTube"
            icon={<YoutubeIcon className="w-3.5 h-3.5 text-white" />}
            gradient="from-red-500 to-red-600"
            count={ytCount}
            countPct={ytCountPct}
            reach={ytReach}
            reachPct={ytReachPct}
          />
        </div>
      </div>
    </motion.div>
  );
}

function PlatformRow({
  label, icon, gradient, count, countPct, reach, reachPct,
}: {
  label: string; icon: React.ReactNode; gradient: string;
  count: number; countPct: number; reach: number; reachPct: number;
}) {
  return (
    <div className="rounded-xl p-3 bg-white/[0.02] border border-white/[0.05]">
      <div className="flex items-center gap-2 mb-2">
        <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${gradient} flex items-center justify-center shadow-md`}>
          {icon}
        </div>
        <span className="text-sm font-semibold text-white">{label}</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-white/40">Count</div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-semibold text-white tabular-nums">{count}</span>
            <span className="text-[11px] text-white/40 tabular-nums">{countPct.toFixed(0)}%</span>
          </div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-white/40">Reach</div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-semibold text-white tabular-nums">{formatCount(reach)}</span>
            <span className="text-[11px] text-white/40 tabular-nums">{reachPct.toFixed(0)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ===== Tiers Bar Chart =====

interface Tier {
  name: string;
  min: number;
  max: number | null;
  count: number;
  reach: number;
}

export function TiersCard({ tiers, totalCount }: { tiers: Tier[]; totalCount: number }) {
  const TIER_COLORS: Record<string, string> = {
    Micro: "#34d399",   // emerald
    Mid: "#38bdf8",     // sky
    Macro: "#a78bfa",   // violet
    Mega: "#f472b6",    // pink
  };

  const data = tiers.map((t) => ({
    ...t,
    pct: totalCount > 0 ? (t.count / totalCount) * 100 : 0,
    label: t.max != null ? `${formatCount(t.min)}–${formatCount(t.max)}` : `${formatCount(t.min)}+`,
    fill: TIER_COLORS[t.name] || "#a78bfa",
  }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
      className="glass-strong p-6 relative overflow-hidden"
    >
      <div className="absolute -top-20 -left-20 w-64 h-64 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
      <div className="relative mb-4">
        <div className="text-[10px] uppercase tracking-[0.14em] font-semibold text-emerald-300 mb-1">Influencer Tiers</div>
        <h2 className="text-base font-semibold text-white tracking-tight">By follower size</h2>
      </div>
      <div className="relative h-44">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 64, bottom: 0, left: 64 }}>
            <XAxis type="number" hide domain={[0, "dataMax"]} />
            <YAxis
              type="category"
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "rgba(255,255,255,0.7)", fontSize: 12, fontWeight: 600 }}
              width={56}
            />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.03)" }}
              contentStyle={TOOLTIP_STYLE}
              formatter={(_v, _n, entry: { payload?: Tier & { pct: number; label: string } }) => {
                const p = entry.payload;
                if (!p) return ["", ""];
                return [`${p.count} influencers · ${formatCount(p.reach)} reach`, p.label];
              }}
            />
            <Bar dataKey="count" radius={[8, 8, 8, 8]} barSize={26}>
              {data.map((d, i) => <Cell key={i} fill={d.fill} fillOpacity={0.85} />)}
              <LabelList
                dataKey="count"
                position="right"
                fill="white"
                fontSize={12}
                fontWeight={600}
                offset={10}
                formatter={(v: unknown) => `${v}`}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="relative grid grid-cols-4 gap-1.5 mt-1">
        {data.map((t) => (
          <div key={t.name} className="text-center">
            <div className="text-[10px] text-white/40 tabular-nums">{t.label}</div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

// ===== Insights Panel =====

interface Insight {
  icon: string;
  tone: "violet" | "sky" | "pink" | "emerald" | "amber";
  headline: string;
  detail: string;
}

export function InsightsCard({ insights }: { insights: Insight[] }) {
  const toneStyles: Record<string, string> = {
    violet: "from-violet-500/15 to-transparent border-violet-400/20 text-violet-200",
    sky: "from-sky-500/15 to-transparent border-sky-400/20 text-sky-200",
    pink: "from-pink-500/15 to-transparent border-pink-400/20 text-pink-200",
    emerald: "from-emerald-500/15 to-transparent border-emerald-400/20 text-emerald-200",
    amber: "from-amber-500/15 to-transparent border-amber-400/20 text-amber-200",
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.15 }}
      className="glass-strong p-6 relative overflow-hidden h-full"
    >
      <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />
      <div className="relative mb-4">
        <div className="text-[10px] uppercase tracking-[0.14em] font-semibold text-sky-300 mb-1">Key Insights</div>
        <h2 className="text-base font-semibold text-white tracking-tight">What your roster looks like</h2>
      </div>
      <div className="relative space-y-2.5">
        {insights.map((ins, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.05 + i * 0.05 }}
            className={`p-3 rounded-xl bg-gradient-to-r border ${toneStyles[ins.tone]} flex items-start gap-3`}
          >
            <span className="text-lg leading-none flex-shrink-0 mt-0.5">{ins.icon}</span>
            <div className="min-w-0">
              <div className="text-[13px] text-white font-semibold leading-tight">{ins.headline}</div>
              <div className="text-[11px] text-white/60 mt-1 leading-snug">{ins.detail}</div>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
