"use client";

import { useState } from "react";
import { Chess, type Square } from "chess.js";
import { RooklynBoard } from "@/components/board/RooklynBoard";
import { Button } from "@/components/ui/button";

const PUZZLES = [
  {
    title: "Mate in 1",
    fen: "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1",
    solution: "d1d8",
  },
  {
    title: "Fork",
    fen: "4k3/8/8/3q4/8/4N3/8/4K3 w - - 0 1",
    solution: "e3d5",
  },
];

export default function PuzzlesPage() {
  const [idx, setIdx] = useState(0);
  const [fen, setFen] = useState(PUZZLES[0].fen);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [status, setStatus] = useState<"" | "Solved" | "Retry">("");

  const puzzle = PUZZLES[idx];

  function handleMove(from: Square, to: Square, promotion?: "q" | "r" | "b" | "n") {
    const uci = `${from}${to}${promotion ?? ""}`;
    if (uci !== puzzle.solution) {
      setStatus("Retry");
      return false;
    }
    const next = new Chess(fen);
    next.move({ from, to, promotion });
    setFen(next.fen());
    setLastMove({ from, to });
    setStatus("Solved");
    return true;
  }

  const hintArrow = showHint
    ? [
        {
          startSquare: puzzle.solution.slice(0, 2),
          endSquare: puzzle.solution.slice(2, 4),
          color: "#22c55e",
        },
      ]
    : [];

  return (
    <div className="p-6 max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
      <RooklynBoard
        fen={fen}
        lastMove={lastMove}
        arrows={hintArrow}
        onMove={handleMove}
      />
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 space-y-3">
        <h1 className="text-lg font-semibold">Puzzles</h1>
        <p className="text-sm text-zinc-200">{puzzle.title}</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowHint(true)}>
            Hint
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const nextIdx = (idx + 1) % PUZZLES.length;
              setIdx(nextIdx);
              setFen(PUZZLES[nextIdx].fen);
              setLastMove(null);
              setShowHint(false);
              setStatus("");
            }}
          >
            Next
          </Button>
        </div>
        {status && <p className="text-xs text-zinc-300">{status}</p>}
      </div>
    </div>
  );
}