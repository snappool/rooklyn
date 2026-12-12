"use client";

import { useEffect, useState } from "react";
import { Chess, type Square } from "chess.js";
import { RooklynBoard } from "@/components/board/RooklynBoard";
import { Button } from "@/components/ui/button";

interface ExplorerMove {
  san: string;
  uci: string;
  white: number;
  draws: number;
  black: number;
}

export default function OpeningsPage() {
  const [fen, setFen] = useState(() => new Chess().fen());
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [openingName, setOpeningName] = useState("Start");
  const [moves, setMoves] = useState<ExplorerMove[]>([]);

  useEffect(() => {
    let active = true;
    fetch(`https://explorer.lichess.ovh/lichess?variant=standard&fen=${encodeURIComponent(fen)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setOpeningName(d.opening ? `${d.opening.eco} ${d.opening.name}` : "Start");
        setMoves((d.moves ?? []).slice(0, 10));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [fen]);

  function handleBoardMove(from: Square, to: Square, promotion?: "q" | "r" | "b" | "n") {
    const next = new Chess(fen);
    const m = next.move({ from, to, promotion });
    if (!m) return false;
    setFen(next.fen());
    setLastMove({ from: m.from, to: m.to });
    return true;
  }

  function playSan(san: string) {
    const next = new Chess(fen);
    const m = next.move(san);
    if (!m) return;
    setFen(next.fen());
    setLastMove({ from: m.from, to: m.to });
  }

  return (
    <div className="p-6 max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
      <div className="space-y-3">
        <RooklynBoard fen={fen} lastMove={lastMove} onMove={handleBoardMove} />
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setFen(new Chess().fen());
            setLastMove(null);
          }}
        >
          Reset
        </Button>
      </div>
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 space-y-3">
        <h1 className="text-lg font-semibold">Openings</h1>
        <p className="text-xs text-zinc-400">{openingName}</p>
        <div className="divide-y divide-zinc-800 border border-zinc-800 rounded text-xs font-mono">
          {moves.map((m) => {
            const total = Math.max(1, m.white + m.draws + m.black);
            return (
              <button
                key={m.uci}
                onClick={() => playSan(m.san)}
                className="w-full px-3 py-2 hover:bg-zinc-800/70 flex justify-between"
              >
                <span className="font-semibold text-zinc-100">{m.san}</span>
                <span className="text-zinc-400">
                  {Math.round((m.white / total) * 100)}% / {Math.round((m.draws / total) * 100)}% /{" "}
                  {Math.round((m.black / total) * 100)}%
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}