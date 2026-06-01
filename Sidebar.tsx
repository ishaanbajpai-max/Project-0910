"use client";

import { Search, Loader2, LayoutGrid } from "lucide-react";
import { InstagramIcon, YoutubeIcon } from "./BrandIcons";
import Filters, { type FilterState } from "./Filters";
import type { Platform } from "@/lib/types";

interface Props {
  query: string;
  setQuery: (s: string) => void;
  platform: Platform | "all";
  setPlatform: (p: Platform | "all") => void;
  loading: boolean;
  totals: { total: number; instagram: number; youtube: number; lastSyncedAt: string | null };
  filters: FilterState;
  setFilters: (f: FilterState) => void;
  followerRange: { min: number; max: number };
  allGenres: string[];
  allSubGenres: string[];
  resultCount: number;
}

export default function Sidebar({
  query, setQuery, platform, setPlatform,
  loading, totals,
  filters, setFilters, followerRange, allGenres, allSubGenres, resultCount,
}: Props) {
  return (
    <aside className="glass-strong w-[300px] flex-shrink-0 flex flex-col h-full overflow-hidden">
      {/* Search box */}
      <div className="p-5 pb-4">
        <div className="relative group">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 group-focus-within:text-violet-300 transition-colors" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, handle, or genre…"
            className="w-full pl-10 pr-9 py-3 bg-black/30 border border-white/[0.08] rounded-2xl text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-violet-400/40 focus:bg-black/50 transition-all"
          />
          {loading && (
            <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-violet-300 animate-spin" />
          )}
        </div>
      </div>

      {/* Scrollable filter area — platform + filter sections */}
      <div className="flex-1 overflow-y-auto">
        {/* Platform — vertical list */}
        <div className="px-5 pb-5 space-y-3">
          <div className="text-[10px] uppercase tracking-[0.14em] font-semibold text-white/45">
            Platform
          </div>
          <div className="space-y-1">
            <PlatformRow
              active={platform === "all"}
              onClick={() => setPlatform("all")}
              label="All"
              count={totals.total}
              icon={<LayoutGrid className="w-3.5 h-3.5" />}
              activeColor="text-violet-300"
              activeRing="bg-violet-400/60"
            />
            <PlatformRow
              active={platform === "instagram"}
              onClick={() => setPlatform("instagram")}
              label="Instagram"
              count={totals.instagram}
              icon={<InstagramIcon className="w-3.5 h-3.5" />}
              activeColor="text-pink-300"
              activeRing="bg-pink-400/60"
            />
            <PlatformRow
              active={platform === "youtube"}
              onClick={() => setPlatform("youtube")}
              label="YouTube"
              count={totals.youtube}
              icon={<YoutubeIcon className="w-3.5 h-3.5" />}
              activeColor="text-red-300"
              activeRing="bg-red-400/60"
            />
          </div>
        </div>

        {/* Divider */}
        <div className="mx-5 border-t border-white/[0.05]" />

        {/* Filters — always visible, no dropdown */}
        <div className="pt-4">
          <Filters
            filters={filters}
            setFilters={setFilters}
            followerRange={followerRange}
            allGenres={allGenres}
            allSubGenres={allSubGenres}
            resultCount={resultCount}
          />
        </div>
      </div>

      {/* Last synced footer */}
      {totals.lastSyncedAt && (
        <div className="px-5 py-3 border-t border-white/[0.06] text-[11px] text-white/30 flex-shrink-0">
          Last synced {new Date(totals.lastSyncedAt).toLocaleString()}
        </div>
      )}
    </aside>
  );
}

function PlatformRow({
  active, onClick, label, count, icon, activeColor, activeRing,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
  icon: React.ReactNode;
  activeColor: string;
  activeRing: string;
}) {
  return (
    <button
      onClick={onClick}
      className={[
        "group relative w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-all",
        active
          ? "bg-white/[0.06] border border-white/[0.1]"
          : "border border-transparent hover:bg-white/[0.03]",
      ].join(" ")}
    >
      {/* Active indicator bar */}
      {active && (
        <span className={`absolute left-0 top-2 bottom-2 w-[2px] rounded-r-full ${activeRing}`} />
      )}
      <span className={active ? activeColor : "text-white/40 group-hover:text-white/70 transition-colors"}>
        {icon}
      </span>
      <span
        className={[
          "text-[13px] flex-1 transition-colors",
          active ? "text-white font-medium" : "text-white/70 group-hover:text-white",
        ].join(" ")}
      >
        {label}
      </span>
      <span
        className={[
          "text-[11px] tabular-nums px-1.5 py-0.5 rounded transition-colors",
          active ? "text-white/80 bg-white/[0.08]" : "text-white/40 group-hover:text-white/60",
        ].join(" ")}
      >
        {count}
      </span>
    </button>
  );
}
