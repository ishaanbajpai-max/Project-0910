"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import ResultsGrid from "@/components/ResultsGrid";
import ProfileView from "@/components/ProfileView";
import type { FilterState } from "@/components/Filters";
import type { Influencer, Platform } from "@/lib/types";

interface SearchResponse {
  ok: boolean;
  results: Influencer[];
  stats: { total: number; instagram: number; youtube: number; lastSyncedAt: string | null };
  followerRange: { min: number; max: number };
  genres: string[];
  subGenres: string[];
}

export default function SearchPageWrapper() {
  return (
    <Suspense fallback={<div className="p-8 text-white/40">Loading…</div>}>
      <SearchPage />
    </Suspense>
  );
}

function SearchPage() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const initialPlatform = searchParams.get("platform");

  const [query, setQuery] = useState(initialQuery);
  const [platform, setPlatform] = useState<Platform | "all">(
    initialPlatform === "instagram" || initialPlatform === "youtube" ? initialPlatform : "all"
  );
  const [results, setResults] = useState<Influencer[]>([]);
  const [totals, setTotals] = useState({ total: 0, instagram: 0, youtube: 0, lastSyncedAt: null as string | null });
  const [followerRange, setFollowerRange] = useState({ min: 0, max: 0 });
  const [allGenres, setAllGenres] = useState<string[]>([]);
  const [allSubGenres, setAllSubGenres] = useState<string[]>([]);
  const [filters, setFilters] = useState<FilterState>({
    followersMin: 0,
    followersMax: Number.MAX_SAFE_INTEGER,
    genres: [],
    subGenres: [],
  });
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Influencer | null>(null);
  const [filtersInitialized, setFiltersInitialized] = useState(false);

  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const runSearch = useCallback(async (q: string, p: Platform | "all", f: FilterState) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (p !== "all") params.set("platform", p);
      if (f.followersMin > 0) params.set("followersMin", String(f.followersMin));
      if (f.followersMax > 0 && f.followersMax < Number.MAX_SAFE_INTEGER) {
        params.set("followersMax", String(f.followersMax));
      }
      f.genres.forEach((g) => params.append("genre", g));
      f.subGenres.forEach((g) => params.append("subGenre", g));

      const res = await fetch(`/api/influencers?${params}`);
      const data: SearchResponse = await res.json();
      if (data.ok) {
        setResults(data.results);
        setTotals(data.stats);
        setFollowerRange(data.followerRange);
        setAllGenres(data.genres);
        setAllSubGenres(data.subGenres);
        // On first load, seed the filter range to actual data extents
        if (!filtersInitialized && data.followerRange.max > 0) {
          setFilters((prev) => ({
            ...prev,
            followersMin: prev.followersMin === 0 ? data.followerRange.min : prev.followersMin,
            followersMax: prev.followersMax === Number.MAX_SAFE_INTEGER ? data.followerRange.max : prev.followersMax,
          }));
          setFiltersInitialized(true);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [filtersInitialized]);

  // Initial + debounced search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => runSearch(query, platform, filters), 200);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, platform, filters, runSearch]);

  // Refresh on sync
  useEffect(() => {
    const handler = () => runSearch(query, platform, filters);
    window.addEventListener("influencers:synced", handler);
    return () => window.removeEventListener("influencers:synced", handler);
  }, [query, platform, filters, runSearch]);

  return (
    <div className="flex gap-0 h-full overflow-hidden">
      {/* Left: narrow filter panel */}
      <div className="flex-shrink-0 p-4 pr-2 h-full">
        <Sidebar
          query={query}
          setQuery={setQuery}
          platform={platform}
          setPlatform={setPlatform}
          loading={loading}
          totals={totals}
          filters={filters}
          setFilters={setFilters}
          followerRange={followerRange}
          allGenres={allGenres}
          allSubGenres={allSubGenres}
          resultCount={results.length}
        />
      </div>

      {/* Right: results grid OR profile view */}
      <div className="flex-1 min-w-0 h-full overflow-hidden relative">
        <AnimatePresence mode="wait">
          {selected ? (
            <motion.div
              key="profile"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="h-full flex flex-col overflow-hidden"
            >
              {/* Back bar */}
              <div className="flex-shrink-0 px-6 pt-5 pb-1">
                <button
                  onClick={() => setSelected(null)}
                  className="inline-flex items-center gap-2 text-sm text-white/50 hover:text-white transition-colors group"
                >
                  <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
                  Back to results
                </button>
              </div>
              {/* Profile content — takes its own scroll */}
              <div className="flex-1 overflow-y-auto">
                <ProfileView influencer={selected} />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="h-full"
            >
              <ResultsGrid
                results={results}
                loading={loading}
                onSelect={setSelected}
                totalInDb={totals.total}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
