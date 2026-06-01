"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Home, Search, Database, Loader2 } from "lucide-react";

interface ShellStats {
  total: number;
  instagram: number;
  youtube: number;
  lastSyncedAt: string | null;
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [stats, setStats] = useState<ShellStats>({ total: 0, instagram: 0, youtube: 0, lastSyncedAt: null });
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  async function refreshStats() {
    try {
      const res = await fetch("/api/influencers?q=&limit=1");
      const data = await res.json();
      if (data.ok) setStats(data.stats);
    } catch {/* ignore */}
  }

  useEffect(() => {
    refreshStats();
    const id = setInterval(refreshStats, 30000);
    return () => clearInterval(id);
  }, []);

  async function handleSync() {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/sync", { method: "POST" });
      const data = await res.json();
      if (data.ok) {
        setSyncMessage(`✓ Synced ${data.inserted} rows (${data.instagram} IG, ${data.youtube} YT)`);
        await refreshStats();
        // Trigger a custom event so other parts of the app can refresh
        window.dispatchEvent(new CustomEvent("influencers:synced"));
      } else {
        setSyncMessage(`✗ ${data.error}`);
      }
    } catch (e) {
      setSyncMessage(`✗ ${(e as Error).message}`);
    } finally {
      setSyncing(false);
      setTimeout(() => setSyncMessage(null), 4000);
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left nav rail */}
      <nav className="w-[72px] flex-shrink-0 flex flex-col items-center py-5 gap-2 border-r border-white/[0.05]">
        <Link href="/" className="w-10 h-10 mb-2 rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-sky-500 flex items-center justify-center font-bold text-white shadow-lg shadow-violet-500/30">
          S
        </Link>
        <NavItem href="/" icon={<Home className="w-[18px] h-[18px]" />} active={pathname === "/"} label="Dashboard" />
        <NavItem href="/search" icon={<Search className="w-[18px] h-[18px]" />} active={pathname.startsWith("/search")} label="Search" />
      </nav>

      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top header */}
        <header className="h-[68px] flex-shrink-0 flex items-center justify-between px-6 border-b border-white/[0.05] bg-black/20 backdrop-blur-md">
          <div>
            <div className="text-[15px] font-semibold text-white tracking-tight">
              {pathname === "/" ? "Dashboard" : pathname.startsWith("/search") ? "Search Influencers" : "Scaler"}
            </div>
            <div className="text-[11px] text-white/40 mt-0.5">
              {stats.total > 0
                ? `${stats.total} influencers · ${stats.instagram} Instagram · ${stats.youtube} YouTube`
                : "No data yet — click Sync from Sheet"}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {syncMessage && (
              <motion.div
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                className="text-xs text-white/70 font-mono"
              >
                {syncMessage}
              </motion.div>
            )}
            {stats.lastSyncedAt && !syncMessage && (
              <div className="text-[11px] text-white/30 hidden md:block">
                Last synced {timeAgo(stats.lastSyncedAt)}
              </div>
            )}
            <button
              onClick={handleSync}
              disabled={syncing}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium bg-white/[0.06] border border-white/[0.1] text-white/90 hover:bg-white/[0.12] hover:border-white/[0.18] disabled:opacity-50 transition"
            >
              {syncing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Syncing…
                </>
              ) : (
                <>
                  <Database className="w-3.5 h-3.5" />
                  Sync from Sheet
                </>
              )}
            </button>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 min-h-0 overflow-hidden">{children}</div>
      </div>
    </div>
  );
}

function NavItem({ href, icon, active, label }: { href: string; icon: React.ReactNode; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      title={label}
      className={[
        "relative w-11 h-11 flex items-center justify-center rounded-xl transition-all",
        active
          ? "bg-white/[0.08] text-white border border-white/[0.12] shadow-lg shadow-violet-500/10"
          : "text-white/40 hover:text-white hover:bg-white/[0.05]",
      ].join(" ")}
    >
      {active && (
        <motion.span
          layoutId="nav-indicator"
          className="absolute -left-[14px] top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-gradient-to-b from-violet-400 to-sky-400"
        />
      )}
      {icon}
    </Link>
  );
}

function timeAgo(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}
