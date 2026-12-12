"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface SavedGame {
  id: string;
  platform: string;
  white: string;
  black: string;
  result: string;
  eco?: string | null;
  opening?: string | null;
  timeControl?: string | null;
}

export default function GamesPage() {
  const [userId, setUserId] = useState("");
  const [opponent, setOpponent] = useState("");
  const [opening, setOpening] = useState("");
  const [games, setGames] = useState<SavedGame[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function loadGames() {
    setError(null);
    if (!userId.trim()) return setError("Enter a User ID to query saved games.");
    const q = new URLSearchParams({ userId: userId.trim() });
    if (opponent.trim()) q.set("opponent", opponent.trim());
    if (opening.trim()) q.set("opening", opening.trim());
    const res = await fetch(`/api/games?${q.toString()}`);
    const data = await res.json();
    if (!res.ok) return setError(data.error ?? "Failed to load games");
    setGames(data.games ?? []);
    setSelected([]);
  }

  async function bulkDelete() {
    if (selected.length === 0) return;
    await fetch("/api/games", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: userId.trim(), ids: selected }),
    });
    await loadGames();
  }

  return (
    <div className="p-6 max-w-5xl space-y-4">
      <h1 className="text-xl font-semibold">Game Library</h1>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <Input value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="User ID" />
        <Input value={opponent} onChange={(e) => setOpponent(e.target.value)} placeholder="Opponent" />
        <Input value={opening} onChange={(e) => setOpening(e.target.value)} placeholder="Opening or ECO" />
        <div className="flex gap-2">
          <Button onClick={loadGames}>Search</Button>
          {userId.trim() && (
            <a href={`/api/games?userId=${encodeURIComponent(userId.trim())}&format=pgn`}>
              <Button variant="outline">Export PGN</Button>
            </a>
          )}
        </div>
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}

      {selected.length > 0 && (
        <Button variant="destructive" size="sm" onClick={bulkDelete}>
          Delete selected ({selected.length})
        </Button>
      )}

      <div className="divide-y divide-zinc-800 border border-zinc-800 rounded-lg">
        {games.length === 0 ? (
          <p className="p-4 text-xs text-zinc-500">No games loaded yet.</p>
        ) : (
          games.map((g) => (
            <label key={g.id} className="flex items-center justify-between gap-3 p-3 text-xs hover:bg-zinc-900">
              <span className="flex items-center gap-2 min-w-0">
                <input
                  type="checkbox"
                  checked={selected.includes(g.id)}
                  onChange={(e) =>
                    setSelected((prev) =>
                      e.target.checked ? [...prev, g.id] : prev.filter((id) => id !== g.id)
                    )
                  }
                />
                <span className="truncate font-medium">
                  {g.white} vs {g.black}
                </span>
                <span className="text-zinc-500">
                  {g.platform} {g.eco ? `· ${g.eco}` : ""} {g.timeControl ? `· ${g.timeControl}` : ""}
                </span>
              </span>
              <span className="font-mono text-zinc-300 shrink-0">{g.result}</span>
            </label>
          ))
        )}
      </div>
    </div>
  );
}
