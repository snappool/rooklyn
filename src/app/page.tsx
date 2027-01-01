"use client";


import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Bot, ChevronRight, RefreshCw, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TIME_CONTROLS } from "@/lib/play/bots";
import { PUZZLE_BANK } from "@/lib/puzzles/bank";

interface RecentGame {
  id: string;
  platform: string;
  white: string;
  black: string;
  result: string;
  pgn?: string;
  analysis?: {
    whiteAccuracy: number;
    blackAccuracy: number;
  } | null;
}

const QUICK_TCS = TIME_CONTROLS.filter((t) =>
  ["1+0", "3+0", "5+0", "10+0", "15+10", "30+0"].includes(t.id)
);

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function resultTone(res: string): string {
  if (res === "1-0") return "text-[#81b64c]";
  if (res === "0-1") return "text-[#cf6e6e]";
  return "text-[#6b9fd4]";
}

export default function HomePage() {
  const { data: session } = useSession();
  const [handles, setHandles] = useState<{ userId?: string; cc?: string; li?: string }>({});
  const [games, setGames] = useState<RecentGame[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [puzzlesSolved, setPuzzlesSolved] = useState(0);
  const [lessonsDone, setLessonsDone] = useState(0);
  const [selectedTc, setSelectedTc] = useState("10+0");
  const [greeting, setGreeting] = useState("Welcome");

  async function loadGames(ccHandle?: string) {
    setSyncing(true);
    try {
      const savedRes = await fetch("/api/games");
      if (savedRes.ok) {
        const d = await savedRes.json();
        const list: RecentGame[] = Array.isArray(d) ? d : d.games ?? [];
        if (list.length > 0) {
          setGames(list.slice(0, 6));
          return;
        }
      }
      if (ccHandle) {
        const ccRes = await fetch(
          `/api/import/chesscom?username=${encodeURIComponent(ccHandle)}&max=6`
        );
        if (ccRes.ok) {
          const d = await ccRes.json();
          const imported = (d.games ?? []).map(
            (
              g: { platform: string; white: string; black: string; result: string; pgn: string },
              i: number
            ) => ({
              id: `cc-${i}`,
              platform: g.platform,
              white: g.white,
              black: g.black,
              result: g.result,
              pgn: g.pgn,
            })
          );
          setGames(imported);
        }
      }
    } catch {
      // ignore offline fetch errors
    } finally {
      setSyncing(false);
    }
  }

  useEffect(() => {
    setGreeting(getGreeting());
    let ccHandle = "";
    try {
      const hRaw = window.localStorage.getItem("rooklyn:handles");
      if (hRaw) {
        const parsed = JSON.parse(hRaw) as { userId?: string; cc?: string; li?: string };
        setHandles(parsed);
        ccHandle = parsed.cc ?? "";
      }
      const pRaw = window.localStorage.getItem("rooklyn:puzzles-progress");
      if (pRaw) {
        const parsed = JSON.parse(pRaw) as { solved?: number[] };
        setPuzzlesSolved(Array.isArray(parsed.solved) ? parsed.solved.length : 0);
      }
      const lRaw = window.localStorage.getItem("rooklyn:lessons-done");
      if (lRaw) {
        const parsed = JSON.parse(lRaw) as string[];
        setLessonsDone(Array.isArray(parsed) ? parsed.length : 0);
      }
    } catch {
      // ignore
    }
    void loadGames(ccHandle);
  }, []);

  const displayName = handles.userId || handles.cc || handles.li || "Player";
  const initial = displayName.slice(0, 1).toUpperCase();

  return (
    <div className="p-6 max-w-6xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold tracking-tight text-[#f5f1e8]">
          <span className="rk-wordmark text-2xl tracking-[0.18em] text-[#f3e3c9]">ROOK<span className="text-[#e5c99f]">LYN</span></span>
        </h1>
        <div className="flex items-center gap-2 text-xs font-mono">
        </div>
      </div>

      <section className="rounded-lg border border-zinc-800 bg-zinc-900/50 px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#d4a44b]/45 bg-[#d4a44b]/15 text-sm font-semibold text-[#f5e6c8]">
            {(session?.user?.name || displayName).charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="text-sm font-semibold text-[#f5f1e8] truncate">{session?.user?.name || displayName}</div>
              {session?.user && (() => {
                const elo = (session.user as { elo?: number }).elo ?? 400;
                const tier =
                  elo >= 1800 ? "Grandmaster" :
                  elo >= 1500 ? "Queen" :
                  elo >= 1200 ? "Rook" :
                  elo >= 900 ? "Bishop" :
                  elo >= 600 ? "Knight" : "Pawn";
                return (
                  <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[10px] font-mono text-[#e5c99f]">
                    {tier} · {elo} Elo
                  </span>
                );
              })()}
            </div>
            <div className="text-xs font-mono text-zinc-400 truncate flex flex-wrap gap-3">
              {handles.cc ? (
                <span className="text-[#81b64c]">Chess.com · {handles.cc}</span>
              ) : null}
              {handles.li ? (
                <span className="text-[#6b9fd4]">Lichess · {handles.li}</span>
              ) : null}
              {!handles.cc && !handles.li && <span>No linked handles</span>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <Link
            href="/analyze"
            className="rounded-md border border-[#d4a44b]/40 bg-[#d4a44b]/12 px-3 py-1.5 text-[#f5e6c8] hover:bg-[#d4a44b]/20"
          >
            Analyze
          </Link>
          <Link
            href="/profile"
            className="rounded-md border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-zinc-200 hover:bg-zinc-800"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 rounded-lg border border-zinc-800 bg-zinc-900/50 overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#f5f1e8]">Recent Games</h2>
            <div className="flex items-center gap-2">
              <Link
                href="/profile"
                className="rounded-md border border-zinc-800 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
              >
                Manage
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadGames(handles.cc)}
                disabled={syncing}
                className="h-7 px-2.5 text-xs gap-1.5"
              >
                <RefreshCw className={`h-3 w-3 text-[#d4a44b] ${syncing ? "animate-spin" : ""}`} />
                <span>Sync</span>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-12 px-4 py-2 text-[11px] font-mono uppercase tracking-wider text-zinc-500 border-b border-zinc-800/70">
            <span className="col-span-2">Result</span>
            <span className="col-span-5">Match</span>
            <span className="col-span-2">Source</span>
            <span className="col-span-3 text-right">Accuracy</span>
          </div>

          {games.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-zinc-400 space-y-3">
              <div>No games loaded yet. Link a handle or paste a PGN to review.</div>
              <Link
                href="/analyze"
                className="inline-flex rounded-md border border-[#d4a44b]/45 bg-[#d4a44b]/15 px-3 py-1.5 text-xs font-medium text-[#f5e6c8] hover:bg-[#d4a44b]/25"
              >
                Import PGN
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/80 text-xs font-mono">
              {games.map((g) => {
                const href = g.pgn
                  ? `/analyze?pgn=${encodeURIComponent(g.pgn)}`
                  : `/analyze?gameId=${encodeURIComponent(g.id)}`;
                return (
                  <Link
                    key={g.id}
                    href={href}
                    className="grid grid-cols-12 items-center px-4 py-3 hover:bg-zinc-800/50 transition-colors"
                  >
                    <span className={`col-span-2 font-semibold ${resultTone(g.result)}`}>
                      {g.result}
                    </span>
                    <span className="col-span-5 truncate text-zinc-100 pr-2">
                      {g.white} vs {g.black}
                    </span>
                    <span className="col-span-2 text-zinc-400 truncate">{g.platform}</span>
                    <span className="col-span-3 flex items-center justify-end gap-1 text-[#e0b35a]">
                      <span>
                        {g.analysis ? `${Math.round(g.analysis.whiteAccuracy)}%` : "Review"}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-zinc-500" />
                    </span>
                  </Link>
                );
              })}
            </div>
          )}

          <div className="px-4 py-2.5 border-t border-zinc-800 flex justify-between items-center text-xs">
            <Link href="/games" className="text-zinc-400 hover:text-[#e0b35a]">
              All saved games
            </Link>
            <Link href="/openings" className="text-zinc-400 hover:text-[#81b64c]">
              Opening explorer
            </Link>
          </div>
        </section>

        <aside className="lg:col-span-4 rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 space-y-4">
          <div className="space-y-0.5">
            <div className="text-xs font-mono uppercase tracking-wider text-[#d4a44b]">Play</div>
            <div className="text-sm font-semibold text-[#f5f1e8]">Start a game</div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-xs font-mono">
            {QUICK_TCS.map((tc) => (
              <button
                key={tc.id}
                type="button"
                onClick={() => setSelectedTc(tc.id)}
                className={`rounded-md py-2 border transition-colors ${
                  selectedTc === tc.id
                    ? "bg-[#81b64c]/20 text-[#b7df8b] border-[#81b64c]/60 font-semibold"
                    : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:bg-zinc-800"
                }`}
              >
                {tc.label}
              </button>
            ))}
          </div>

          <Link
            href={`/play?mode=online&tc=${encodeURIComponent(selectedTc)}`}
            className="block w-full rounded-md bg-[#d4a44b] py-2 text-center text-xs font-semibold text-zinc-950 hover:bg-[#e0b35a] transition-colors"
          >
            Start game
          </Link>

          <div className="pt-2 border-t border-zinc-800 grid grid-cols-2 gap-2 text-xs">
          </div>
        </aside>
      </div>

      {/* Quick Modes */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
        <Link
          href="/play?mode=bot"
          className="panel-3d group flex items-center justify-between rounded-xl border border-[#27272a] bg-[#121215] p-3.5 hover:border-[#52525b] hover:bg-[#1c1c20] transition-colors"
        >
          <span className="flex items-center gap-3 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#3f3f46] bg-[#27272a] text-[#e5c99f]">
              <Bot className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-[#f3e3c9] truncate">VS Bot</span>
              <span className="block text-[11px] text-[#9c876c] truncate">Practice offline</span>
            </span>
          </span>
          <ChevronRight className="h-4 w-4 text-[#7c6952] group-hover:translate-x-0.5 group-hover:text-[#e5c99f] transition-transform" />
        </Link>

        <Link
          href="/play?mode=local"
          className="panel-3d group flex items-center justify-between rounded-xl border border-[#27272a] bg-[#121215] p-3.5 hover:border-[#52525b] hover:bg-[#1c1c20] transition-colors"
        >
          <span className="flex items-center gap-3 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#3f3f46] bg-[#27272a] text-[#81b64c]">
              <Users className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-[#f3e3c9] truncate">2 Player</span>
              <span className="block text-[11px] text-[#9c876c] truncate">Pass &amp; play</span>
            </span>
          </span>
          <ChevronRight className="h-4 w-4 text-[#7c6952] group-hover:translate-x-0.5 group-hover:text-[#e5c99f] transition-transform" />
        </Link>

        <Link
          href="/openings"
          className="panel-3d group flex items-center justify-between rounded-xl border border-[#27272a] bg-[#121215] p-3.5 hover:border-[#52525b] hover:bg-[#1c1c20] transition-colors"
        >
          <span className="flex items-center gap-3 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#3f3f46] bg-[#27272a] text-[#8fa876]">
              <BookOpen className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-[#f3e3c9] truncate">Openings</span>
              <span className="block text-[11px] text-[#9c876c] truncate">Explorer &amp; lines</span>
            </span>
          </span>
          <ChevronRight className="h-4 w-4 text-[#7c6952] group-hover:translate-x-0.5 group-hover:text-[#e5c99f] transition-transform" />
        </Link>
      </div>
    </div>
  );
}