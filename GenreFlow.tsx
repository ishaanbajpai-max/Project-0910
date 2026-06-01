"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  Position,
  type Node,
  type Edge,
  type NodeProps,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import dagre from "@dagrejs/dagre";
import { Loader2, ChevronDown, Users, Sparkles, Network } from "lucide-react";
import { InstagramIcon, YoutubeIcon } from "./BrandIcons";
import { formatCount } from "@/lib/parse";
import type { Platform } from "@/lib/types";

interface GenreData {
  name: string;
  count: number;
  reach: number;
  subGenres: { name: string; count: number; reach: number }[];
}

interface PlatformData {
  platform: Platform;
  count: number;
  reach: number;
  genres: GenreData[];
}

interface TreeResponse {
  ok: boolean;
  total: number;
  totalReach: number;
  platforms: PlatformData[];
}

// ===== Node components =====

interface RootNodeData {
  count: number;
  reach: number;
  expanded: boolean;
  onToggle: () => void;
  [key: string]: unknown;
}

function RootNode({ data }: NodeProps<Node<RootNodeData>>) {
  return (
    <button
      onClick={data.onToggle}
      className="group relative flex items-center gap-3 px-7 py-4 cursor-pointer transition-all hover:-translate-y-0.5"
      style={{
        background: "linear-gradient(135deg, rgb(187, 247, 208) 0%, rgb(134, 239, 172) 100%)",
        borderRadius: "999px",
        border: "1.5px solid rgb(34, 197, 94)",
        boxShadow: "0 12px 36px -10px rgba(34, 197, 94, 0.45), inset 0 1px 0 rgba(255,255,255,0.6)",
        minWidth: 240,
      }}
    >
      <Handle type="source" position={Position.Bottom} style={{ background: "rgb(22, 163, 74)", border: "none", width: 8, height: 8, bottom: -4 }} />
      <div className="w-9 h-9 rounded-full bg-emerald-600/90 flex items-center justify-center flex-shrink-0 shadow-inner">
        <Users className="w-4 h-4 text-white" />
      </div>
      <div className="flex-1 text-left">
        <div className="text-[10px] uppercase tracking-[0.16em] font-bold text-emerald-900/70 leading-none">All Influencers</div>
        <div className="flex items-baseline gap-2 mt-1">
          <span className="text-2xl font-bold text-emerald-950 tabular-nums leading-none">{data.count}</span>
          <span className="text-[11px] text-emerald-900/60 tabular-nums">{formatCount(data.reach)} reach</span>
        </div>
      </div>
      <ChevronDown
        className="w-4 h-4 text-emerald-900/70 transition-transform duration-300 flex-shrink-0"
        style={{ transform: data.expanded ? "rotate(180deg)" : "rotate(0deg)" }}
      />
    </button>
  );
}

interface PlatformNodeData {
  platform: Platform;
  count: number;
  reach: number;
  expanded: boolean;
  onToggle: () => void;
  onFilter: () => void;
  [key: string]: unknown;
}

function PlatformNode({ data }: NodeProps<Node<PlatformNodeData>>) {
  const isIg = data.platform === "instagram";
  const fill = isIg
    ? "linear-gradient(135deg, rgb(254, 226, 226) 0%, rgb(252, 165, 165) 100%)"
    : "linear-gradient(135deg, rgb(254, 226, 226) 0%, rgb(248, 113, 113) 100%)";
  const border = isIg ? "rgb(236, 72, 153)" : "rgb(239, 68, 68)";
  const shadow = isIg ? "rgba(236, 72, 153, 0.35)" : "rgba(239, 68, 68, 0.35)";
  const textDark = isIg ? "rgb(131, 24, 67)" : "rgb(127, 29, 29)";
  const textMuted = isIg ? "rgba(131, 24, 67, 0.7)" : "rgba(127, 29, 29, 0.7)";

  return (
    <div
      className="group relative flex items-stretch overflow-hidden transition-all"
      style={{
        background: fill,
        border: `1.5px solid ${border}`,
        borderRadius: 14,
        boxShadow: `0 10px 30px -10px ${shadow}, inset 0 1px 0 rgba(255,255,255,0.5)`,
        minWidth: 230,
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: border, border: "none", width: 7, height: 7, top: -3.5 }} />
      <Handle type="source" position={Position.Bottom} style={{ background: border, border: "none", width: 7, height: 7, bottom: -3.5 }} />

      <button onClick={data.onFilter} className="flex-1 text-left px-4 py-3 flex items-center gap-3 hover:bg-white/30 transition-colors">
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 shadow-md`}
          style={{ background: isIg ? "rgb(236, 72, 153)" : "rgb(220, 38, 38)" }}>
          {isIg ? <InstagramIcon className="w-4 h-4 text-white" /> : <YoutubeIcon className="w-4 h-4 text-white" />}
        </div>
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-[0.14em] font-bold leading-none" style={{ color: textMuted }}>
            {isIg ? "Instagram" : "YouTube"}
          </div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-bold tabular-nums leading-none" style={{ color: textDark }}>{data.count}</span>
            <span className="text-[11px] tabular-nums" style={{ color: textMuted }}>{formatCount(data.reach)}</span>
          </div>
        </div>
      </button>

      <button
        onClick={(e) => { e.stopPropagation(); data.onToggle(); }}
        className="px-3 flex items-center justify-center hover:bg-white/30 transition-colors"
        style={{ borderLeft: `1px solid ${border}` }}
        title={data.expanded ? "Collapse genres" : "Expand genres"}
      >
        <ChevronDown
          className="w-4 h-4 transition-transform duration-300"
          style={{ transform: data.expanded ? "rotate(180deg)" : "rotate(0deg)", color: textDark }}
        />
      </button>
    </div>
  );
}

interface GenreNodeData {
  label: string;
  count: number;
  reach: number;
  expanded: boolean;
  hasChildren: boolean;
  onToggle: () => void;
  onFilter: () => void;
  [key: string]: unknown;
}

function GenreNode({ data }: NodeProps<Node<GenreNodeData>>) {
  return (
    <div
      className="group relative flex items-stretch overflow-hidden transition-all"
      style={{
        background: "linear-gradient(135deg, rgb(254, 240, 199) 0%, rgb(253, 224, 71) 100%)",
        border: "1.5px solid rgb(202, 138, 4)",
        borderRadius: 12,
        boxShadow: "0 8px 24px -8px rgba(202, 138, 4, 0.4), inset 0 1px 0 rgba(255,255,255,0.5)",
        minWidth: 210,
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: "rgb(202, 138, 4)", border: "none", width: 6, height: 6, top: -3 }} />
      <Handle type="source" position={Position.Bottom} style={{ background: "rgb(202, 138, 4)", border: "none", width: 6, height: 6, bottom: -3 }} />

      <button onClick={data.onFilter} className="flex-1 text-left px-3.5 py-2.5 hover:bg-white/30 transition-colors min-w-0">
        <div className="text-[9px] uppercase tracking-[0.14em] font-bold text-amber-900/70 leading-none">Genre</div>
        <div className="text-[13px] font-bold text-amber-950 leading-tight truncate mt-1">{data.label}</div>
        <div className="flex items-baseline gap-2 mt-1">
          <span className="text-base font-bold text-amber-950 tabular-nums leading-none">{data.count}</span>
          <span className="text-[10px] text-amber-900/65 tabular-nums">{formatCount(data.reach)}</span>
        </div>
      </button>

      {data.hasChildren && (
        <button
          onClick={(e) => { e.stopPropagation(); data.onToggle(); }}
          className="px-2.5 flex items-center justify-center hover:bg-white/30 transition-colors"
          style={{ borderLeft: "1px solid rgb(202, 138, 4)" }}
          title={data.expanded ? "Collapse sub-genres" : "Expand sub-genres"}
        >
          <ChevronDown
            className="w-3.5 h-3.5 text-amber-900 transition-transform duration-300"
            style={{ transform: data.expanded ? "rotate(180deg)" : "rotate(0deg)" }}
          />
        </button>
      )}
    </div>
  );
}

interface SubGenreNodeData {
  label: string;
  count: number;
  reach: number;
  onFilter: () => void;
  [key: string]: unknown;
}

function SubGenreNode({ data }: NodeProps<Node<SubGenreNodeData>>) {
  return (
    <button
      onClick={data.onFilter}
      className="group relative px-3 py-2 text-left transition-all hover:-translate-y-0.5 cursor-pointer"
      style={{
        background: "linear-gradient(135deg, rgb(243, 232, 255) 0%, rgb(216, 180, 254) 100%)",
        border: "1.5px solid rgb(147, 51, 234)",
        borderRadius: 10,
        boxShadow: "0 6px 18px -6px rgba(147, 51, 234, 0.35), inset 0 1px 0 rgba(255,255,255,0.5)",
        minWidth: 190,
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: "rgb(147, 51, 234)", border: "none", width: 5, height: 5, top: -2.5 }} />
      <div className="text-[9px] uppercase tracking-[0.12em] font-bold text-purple-900/70 leading-none">Sub-genre</div>
      <div className="text-[12px] font-bold text-purple-950 leading-tight truncate mt-0.5">{data.label}</div>
      <div className="flex items-baseline gap-2 mt-1">
        <span className="text-[13px] font-bold text-purple-950 tabular-nums leading-none">{data.count}</span>
        <span className="text-[10px] text-purple-900/65 tabular-nums">{formatCount(data.reach)}</span>
      </div>
    </button>
  );
}

const nodeTypes = {
  root: RootNode,
  platform: PlatformNode,
  genre: GenreNode,
  sub: SubGenreNode,
};

// ===== Layout =====

interface Callbacks {
  toggle: (id: string) => void;
  filter: (q: string) => void;
}

function buildLayout(
  data: TreeResponse,
  expanded: Set<string>,
  cb: Callbacks
): { nodes: Node[]; edges: Edge[] } {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  // TOP-DOWN flow — Influencers → Platforms → Genres → Sub-genres, ranked vertically
  g.setGraph({ rankdir: "TB", nodesep: 28, ranksep: 90, marginx: 40, marginy: 40, ranker: "tight-tree" });

  const nodes: Node[] = [];
  const edges: Edge[] = [];

  const ROOT_ID = "root";
  const rootExpanded = expanded.has(ROOT_ID);

  g.setNode(ROOT_ID, { width: 260, height: 76 });
  nodes.push({
    id: ROOT_ID,
    type: "root",
    position: { x: 0, y: 0 },
    data: {
      count: data.total,
      reach: data.totalReach,
      expanded: rootExpanded,
      onToggle: () => cb.toggle(ROOT_ID),
    },
  });

  if (!rootExpanded) {
    dagre.layout(g);
    const n = g.node(ROOT_ID);
    nodes[0].position = { x: n.x - n.width / 2, y: n.y - n.height / 2 };
    return { nodes, edges };
  }

  // Platforms
  data.platforms.forEach((platform) => {
    const platformId = `p:${platform.platform}`;
    const platformExpanded = expanded.has(platformId);
    g.setNode(platformId, { width: 240, height: 72 });
    g.setEdge(ROOT_ID, platformId);

    edges.push({
      id: `e:${ROOT_ID}->${platformId}`,
      source: ROOT_ID,
      target: platformId,
      type: "smoothstep",
      // Edge label like the screenshot — "Instagram" / "YouTube" on the connector
      label: platform.platform === "instagram" ? "Instagram" : "YouTube",
      labelStyle: {
        fill: platform.platform === "instagram" ? "rgb(244, 114, 182)" : "rgb(248, 113, 113)",
        fontSize: 11,
        fontWeight: 600,
        textTransform: "uppercase" as const,
        letterSpacing: "0.08em",
      },
      labelBgStyle: {
        fill: "rgb(15, 14, 25)",
        fillOpacity: 0.85,
        stroke: "rgba(255,255,255,0.08)",
        strokeWidth: 1,
      },
      labelBgPadding: [8, 4],
      labelBgBorderRadius: 6,
      style: {
        stroke: "rgba(255,255,255,0.35)",
        strokeWidth: 1.5,
      },
    });

    nodes.push({
      id: platformId,
      type: "platform",
      position: { x: 0, y: 0 },
      data: {
        platform: platform.platform,
        count: platform.count,
        reach: platform.reach,
        expanded: platformExpanded,
        onToggle: () => cb.toggle(platformId),
        onFilter: () => cb.filter(platform.platform === "instagram" ? "platform:instagram" : "platform:youtube"),
      },
    });

    if (!platformExpanded) return;

    platform.genres.forEach((genre, gi) => {
      const genreId = `g:${platform.platform}:${gi}`;
      const genreExpanded = expanded.has(genreId);
      const hasChildren = genre.subGenres.length > 0;

      g.setNode(genreId, { width: 220, height: 68 });
      g.setEdge(platformId, genreId);
      edges.push({
        id: `e:${platformId}->${genreId}`,
        source: platformId,
        target: genreId,
        type: "smoothstep",
        style: { stroke: "rgba(255,255,255,0.25)", strokeWidth: 1.25 },
      });

      nodes.push({
        id: genreId,
        type: "genre",
        position: { x: 0, y: 0 },
        data: {
          label: genre.name,
          count: genre.count,
          reach: genre.reach,
          expanded: genreExpanded,
          hasChildren,
          onToggle: () => cb.toggle(genreId),
          onFilter: () => cb.filter(genre.name),
        },
      });

      if (!genreExpanded || !hasChildren) return;

      genre.subGenres.forEach((sub, si) => {
        const subId = `s:${platform.platform}:${gi}:${si}`;
        g.setNode(subId, { width: 200, height: 60 });
        g.setEdge(genreId, subId);
        edges.push({
          id: `e:${genreId}->${subId}`,
          source: genreId,
          target: subId,
          type: "smoothstep",
          style: { stroke: "rgba(255,255,255,0.2)", strokeWidth: 1 },
        });
        nodes.push({
          id: subId,
          type: "sub",
          position: { x: 0, y: 0 },
          data: {
            label: sub.name,
            count: sub.count,
            reach: sub.reach,
            onFilter: () => cb.filter(sub.name),
          },
        });
      });
    });
  });

  dagre.layout(g);
  nodes.forEach((n) => {
    const layouted = g.node(n.id);
    if (layouted) {
      n.position = { x: layouted.x - layouted.width / 2, y: layouted.y - layouted.height / 2 };
    }
  });

  return { nodes, edges };
}

// ===== Main =====

function GenreFlowInner() {
  const router = useRouter();
  const { fitView } = useReactFlow();
  const [data, setData] = useState<TreeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const handleFilter = useCallback(
    (label: string) => {
      if (label === "platform:instagram") router.push(`/search?platform=instagram`);
      else if (label === "platform:youtube") router.push(`/search?platform=youtube`);
      else router.push(`/search?q=${encodeURIComponent(label)}`);
    },
    [router]
  );

  const handleToggle = useCallback((id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        for (const k of Array.from(next)) {
          if (k.startsWith(id + ":") || (id === "root" && (k.startsWith("p:") || k.startsWith("g:") || k.startsWith("s:")))) {
            next.delete(k);
          }
        }
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/genre-tree", { cache: "no-store" });
      const json: TreeResponse = await res.json();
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

  const { nodes, edges } = useMemo(() => {
    if (!data) return { nodes: [], edges: [] };
    return buildLayout(data, expanded, { toggle: handleToggle, filter: handleFilter });
  }, [data, expanded, handleToggle, handleFilter]);

  useEffect(() => {
    if (nodes.length === 0) return;
    const t = setTimeout(() => {
      fitView({ duration: 500, padding: 0.2, maxZoom: nodes.length === 1 ? 1 : 1.1 });
    }, 80);
    return () => clearTimeout(t);
  }, [nodes.length, fitView]);

  const expandAll = () => {
    if (!data) return;
    const all = new Set<string>(["root"]);
    data.platforms.forEach((p) => {
      all.add(`p:${p.platform}`);
      p.genres.forEach((_, gi) => all.add(`g:${p.platform}:${gi}`));
    });
    setExpanded(all);
  };
  const collapseAll = () => setExpanded(new Set());

  if (loading && !data) {
    return (
      <div className="h-[600px] flex items-center justify-center">
        <Loader2 className="w-7 h-7 text-violet-300 animate-spin" />
      </div>
    );
  }

  const expandedCount = expanded.size;
  const platformCount = data?.platforms.length ?? 0;
  const genreCount = data?.platforms.reduce((s, p) => s + p.genres.length, 0) ?? 0;
  const subCount = data?.platforms.reduce((s, p) => s + p.genres.reduce((ss, g) => ss + g.subGenres.length, 0), 0) ?? 0;

  return (
    <div className="flex flex-col">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.05]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500/30 via-fuchsia-500/20 to-sky-500/30 border border-white/[0.1] flex items-center justify-center flex-shrink-0">
            <Network className="w-4 h-4 text-violet-200" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-white tracking-tight">Influencer Hierarchy</h2>
              <span className="text-[10px] uppercase tracking-wider text-white/30 hidden md:inline">Interactive</span>
            </div>
            <p className="text-[11px] text-white/40 mt-0.5">
              {platformCount} platforms · {genreCount} genres · {subCount} sub-genres · {expandedCount} expanded
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={expandAll}
            className="px-3 py-1.5 rounded-full text-[11px] font-medium text-white/80 hover:text-white border border-white/[0.08] hover:bg-white/[0.06] hover:border-white/[0.14] transition"
          >
            Expand all
          </button>
          <button
            onClick={collapseAll}
            disabled={expandedCount === 0}
            className="px-3 py-1.5 rounded-full text-[11px] font-medium text-white/80 hover:text-white border border-white/[0.08] hover:bg-white/[0.06] hover:border-white/[0.14] disabled:opacity-30 disabled:cursor-not-allowed transition"
          >
            Collapse all
          </button>
        </div>
      </div>

      {/* Hint bar when collapsed */}
      {expandedCount === 0 && (
        <div className="px-6 py-2.5 flex items-center gap-2 text-[11px] text-white/40 border-b border-white/[0.04] bg-white/[0.015]">
          <Sparkles className="w-3 h-3 text-violet-300/70" />
          <span>Click the <span className="text-white/70">All Influencers</span> button to drill down by platform → genre → sub-genre</span>
        </div>
      )}

      {/* Flow */}
      <div className="relative h-[720px]" style={{
        background: "radial-gradient(ellipse at center, rgba(255,255,255,0.015) 0%, rgba(0,0,0,0) 70%)",
      }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.2, maxZoom: 1.1 }}
          proOptions={{ hideAttribution: true }}
          minZoom={0.2}
          maxZoom={1.6}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          panOnScroll
          zoomOnScroll={false}
          panOnDrag
          defaultEdgeOptions={{
            type: "smoothstep",
            style: { strokeWidth: 1.25, stroke: "rgba(255,255,255,0.25)" },
          }}
        >
          <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="rgba(255,255,255,0.05)" />
          <Controls
            showInteractive={false}
            position="bottom-right"
            className="!bg-black/60 !border-white/10 !rounded-xl backdrop-blur-md !shadow-2xl [&_button]:!bg-transparent [&_button]:!border-white/10 [&_button]:!text-white/70 [&_button:hover]:!bg-white/10 [&_button:hover]:!text-white"
          />
        </ReactFlow>
      </div>
    </div>
  );
}

export default function GenreFlow() {
  return (
    <ReactFlowProvider>
      <GenreFlowInner />
    </ReactFlowProvider>
  );
}
