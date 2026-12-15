"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";

interface SavedGame {
  id: string;
  platform: string;
  white: string;
  black: string;
  result: string;
  playedAt: string;
  analysis?: {
    depth: number;
    whiteAccuracy: number;
    blackAccuracy: number;
  } | null;
}

export default function GamesPage() {
  const [games, setGames] = useState<SavedGame[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/games")
      .then((r) => (r.ok ? r.json() : { games: [] }))
      .then((d) => setGames(Array.isArray(d) ? d : d.games ?? []))
      .catch(() => setGames([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return games;
    return games.filter(
      (g) =>
        g.white.toLowerCase().includes(q) ||
        g.black.toLowerCase().includes(q) ||
        g.platform.toLowerCase().includes(q)
    );
  }, [games, query]);

  return (
    <div className="p-6 max-w-4xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Games</h1>
        <div className="flex items-center gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter"
            className="w-44 h-8 text-xs"
          />
          <Link
            href="/analyze"
            className="rounded-md border border-zinc-700 px-3 py-1.5 text-xs hover:bg-zinc-800 shrink-0"
          >
            Import
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="text-xs text-zinc-400">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-6 text-xs text-zinc-400">
          No saved games.
        </div>
      ) : (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 divide-y divide-zinc-800 text-xs font-mono">
          {filtered.map((g) => (
            <Link
              key={g.id}
              href={`/analyze?gameId=${encodeURIComponent(g.id)}`}
              className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-zinc-800/60 transition-colors"
            >
              <div className="min-w-0 truncate text-zinc-100">
                {g.white} vs {g.black}
              </div>
              <div className="flex items-center gap-4 shrink-0 text-zinc-400">
                {g.analysis && (
                  <span>
                    W {Math.round(g.analysis.whiteAccuracy)}% · B{" "}
                    {Math.round(g.analysis.blackAccuracy)}%
                  </span>
                )}
                <span>{g.result}</span>
                <span>{g.platform}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}