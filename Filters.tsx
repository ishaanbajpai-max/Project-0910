"use client";

import * as Slider from "@radix-ui/react-slider";
import * as Popover from "@radix-ui/react-popover";
import { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, RotateCcw, X } from "lucide-react";
import { formatCount } from "@/lib/parse";

export interface FilterState {
  followersMin: number;
  followersMax: number;
  genres: string[];
  subGenres: string[];
}

interface Props {
  filters: FilterState;
  setFilters: (f: FilterState) => void;
  followerRange: { min: number; max: number };
  allGenres: string[];
  allSubGenres: string[];
  resultCount: number;
}

/**
 * Always-visible filter panel. Each filter has its own section header
 * and the controls render inline — no toggles, no accordions. Modeled
 * after the filter rails in Linear, Modash, and Vercel's dashboards.
 */
export default function Filters({
  filters, setFilters, followerRange, allGenres, allSubGenres, resultCount,
}: Props) {
  const activeCount =
    (filters.followersMin > followerRange.min ? 1 : 0) +
    (filters.followersMax < followerRange.max ? 1 : 0) +
    filters.genres.length +
    filters.subGenres.length;

  const reset = () => setFilters({
    followersMin: followerRange.min,
    followersMax: followerRange.max,
    genres: [],
    subGenres: [],
  });

  return (
    <div className="px-5 pb-4 pt-1 space-y-5">
      {/* Section title + clear-all */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-[10px] uppercase tracking-[0.14em] font-semibold text-white/45">
            Filters
          </span>
          {activeCount > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-violet-500/20 text-violet-200 border border-violet-400/30 tabular-nums">
              {activeCount}
            </span>
          )}
        </div>
        {activeCount > 0 && (
          <button
            onClick={reset}
            className="inline-flex items-center gap-1 text-[11px] text-white/50 hover:text-white transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        )}
      </div>

      <FilterSection label="Followers">
        <FollowerRange
          min={followerRange.min}
          max={followerRange.max}
          value={[
            Math.max(filters.followersMin, followerRange.min),
            Math.min(filters.followersMax, followerRange.max),
          ]}
          onChange={([fmin, fmax]) => setFilters({ ...filters, followersMin: fmin, followersMax: fmax })}
        />
      </FilterSection>

      <FilterSection label="Genres">
        <MultiSelect
          label="Genres"
          options={allGenres}
          selected={filters.genres}
          onChange={(genres) => setFilters({ ...filters, genres })}
          placeholder="Any genre"
        />
      </FilterSection>

      <FilterSection label="Sub-genres">
        <MultiSelect
          label="Sub-genres"
          options={allSubGenres}
          selected={filters.subGenres}
          onChange={(subGenres) => setFilters({ ...filters, subGenres })}
          placeholder="Any sub-genre"
        />
      </FilterSection>

      {/* Result count footer */}
      <div className="pt-2 border-t border-white/[0.05]">
        <span className="text-[11px] text-white/45 tabular-nums">
          <span className="text-white/80 font-medium">{resultCount}</span>
          {" "}{resultCount === 1 ? "match" : "matches"}
        </span>
      </div>
    </div>
  );
}

function FilterSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-[0.14em] font-semibold text-white/40 mb-2.5">
        {label}
      </div>
      {children}
    </div>
  );
}

// ===== Follower range slider with log scale for better feel across 1K → 17M =====

function FollowerRange({
  min, max, value, onChange,
}: {
  min: number; max: number;
  value: [number, number];
  onChange: (v: [number, number]) => void;
}) {
  // Log scale gives the slider a much nicer feel — without it, 99% of the track
  // covers values > 1M and you can barely select small accounts.
  const toSlider = (v: number) => Math.log10(Math.max(v, 1));
  const fromSlider = (s: number) => Math.round(Math.pow(10, s));

  const sliderMin = toSlider(Math.max(min, 1));
  const sliderMax = toSlider(Math.max(max, 10));

  const [internal, setInternal] = useState<[number, number]>([toSlider(value[0]), toSlider(value[1])]);

  // Sync from outside when range or value changes
  useEffect(() => {
    setInternal([toSlider(value[0]), toSlider(value[1])]);
  }, [value]);

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-baseline gap-1.5 text-xs text-white/85 tabular-nums font-semibold">
          <span>{formatCount(fromSlider(internal[0]))}</span>
          <span className="text-white/30 font-normal">–</span>
          <span>{formatCount(fromSlider(internal[1]))}</span>
        </div>
      </div>
      <Slider.Root
        value={internal}
        onValueChange={(v) => setInternal(v as [number, number])}
        onValueCommit={(v) => onChange([fromSlider(v[0]), fromSlider(v[1])])}
        min={sliderMin}
        max={sliderMax}
        step={0.01}
        minStepsBetweenThumbs={1}
        className="relative flex items-center select-none touch-none w-full h-5"
      >
        <Slider.Track className="bg-white/[0.06] relative grow rounded-full h-1.5">
          <Slider.Range className="absolute bg-gradient-to-r from-violet-500 to-sky-500 rounded-full h-full" />
        </Slider.Track>
        <Slider.Thumb
          className="block w-4 h-4 bg-white rounded-full shadow-[0_2px_10px_rgba(167,139,250,0.5)] border border-violet-300 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-violet-400/50 transition-transform cursor-grab active:cursor-grabbing"
          aria-label="Minimum followers"
        />
        <Slider.Thumb
          className="block w-4 h-4 bg-white rounded-full shadow-[0_2px_10px_rgba(56,189,248,0.5)] border border-sky-300 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-sky-400/50 transition-transform cursor-grab active:cursor-grabbing"
          aria-label="Maximum followers"
        />
      </Slider.Root>
      <div className="flex justify-between mt-1 text-[10px] text-white/30 tabular-nums">
        <span>{formatCount(min)}</span>
        <span>{formatCount(max)}</span>
      </div>
    </div>
  );
}

// ===== Multi-select dropdown =====

function MultiSelect({
  label, options, selected, onChange, placeholder,
}: {
  label: string;
  options: string[];
  selected: string[];
  onChange: (v: string[]) => void;
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  // Reset search when popover closes
  useEffect(() => { if (!open) setSearch(""); }, [open]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.toLowerCase().includes(q));
  }, [options, search]);

  const toggle = (opt: string) => {
    if (selected.includes(opt)) onChange(selected.filter((s) => s !== opt));
    else onChange([...selected, opt]);
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          className="w-full px-3 py-2 rounded-xl bg-black/30 border border-white/[0.08] text-left flex items-center justify-between hover:border-white/[0.16] focus:border-violet-400/40 focus:outline-none transition data-[state=open]:border-violet-400/40 min-h-[40px]"
        >
          <div className="flex-1 min-w-0 flex flex-wrap gap-1.5 items-center">
            {selected.length === 0 ? (
              <span className="text-sm text-white/40">{placeholder}</span>
            ) : (
              selected.slice(0, 3).map((s) => (
                <span key={s} className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-full bg-violet-500/15 text-violet-200 border border-violet-400/25">
                  <span className="truncate max-w-[110px]">{s}</span>
                  <X
                    className="w-3 h-3 cursor-pointer hover:text-white"
                    onClick={(e) => { e.stopPropagation(); toggle(s); }}
                  />
                </span>
              ))
            )}
            {selected.length > 3 && (
              <span className="text-[11px] text-white/50 self-center">+{selected.length - 3}</span>
            )}
          </div>
          <ChevronDown className={`w-4 h-4 text-white/40 flex-shrink-0 ml-2 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          side="right"
          align="start"
          sideOffset={12}
          collisionPadding={16}
          avoidCollisions
          className="z-50 w-[320px] rounded-xl bg-[#0f0e19]/95 border border-white/[0.1] shadow-[0_30px_80px_-10px_rgba(0,0,0,0.7)] backdrop-blur-xl overflow-hidden data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95"
        >
          {/* Header with title + count */}
          <div className="px-3 py-2.5 border-b border-white/[0.06] flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-[0.14em] font-semibold text-white/50">{label}</span>
            <span className="text-[11px] text-white/40 tabular-nums">
              {selected.length > 0 ? `${selected.length} of ${options.length}` : `${options.length} options`}
            </span>
          </div>

          {/* Search */}
          <div className="p-2 border-b border-white/[0.06]">
            <input
              autoFocus
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${label.toLowerCase()}…`}
              className="w-full px-2.5 py-1.5 bg-black/40 border border-white/[0.06] rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-violet-400/40 transition"
            />
          </div>

          {/* Options list — tall enough to fit ~16 items without scroll */}
          <div className="overflow-y-auto py-1" style={{ maxHeight: "min(75vh, 600px)" }}>
            {filtered.length === 0 && (
              <div className="px-3 py-6 text-center text-xs text-white/40">No matches</div>
            )}
            {filtered.map((opt) => {
              const isSel = selected.includes(opt);
              return (
                <button
                  key={opt}
                  onClick={() => toggle(opt)}
                  className="w-full px-3 py-2 flex items-center gap-2.5 text-left text-sm text-white/90 hover:bg-white/[0.05] transition"
                >
                  <span className={[
                    "w-4 h-4 rounded flex items-center justify-center border transition-colors flex-shrink-0",
                    isSel
                      ? "bg-violet-500 border-violet-400"
                      : "border-white/20",
                  ].join(" ")}>
                    {isSel && <Check className="w-3 h-3 text-white" />}
                  </span>
                  <span className="flex-1 truncate">{opt}</span>
                </button>
              );
            })}
          </div>

          {/* Footer with selected count + clear */}
          {selected.length > 0 && (
            <div className="border-t border-white/[0.06] p-2 flex items-center justify-between">
              <span className="text-[11px] text-white/40 pl-1">{selected.length} selected</span>
              <button
                onClick={() => onChange([])}
                className="px-2 py-1 text-[11px] text-white/60 hover:text-white rounded transition"
              >
                Clear
              </button>
            </div>
          )}

          <Popover.Arrow className="fill-[#0f0e19]/95" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
