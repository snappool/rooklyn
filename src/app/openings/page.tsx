"use client";

import { useEffect, useState } from "react";
import { Chess, type Square } from "chess.js";
import { RooklynBoard } from "@/components/board/RooklynBoard";
import { BoardFrame } from "@/components/board/BoardFrame";
import { Button } from "@/components/ui/button";

interface BookMove {
  san: string;
  eco: string;
  name: string;
  white: number;
  draws: number;
  black: number;
}

export default function OpeningsPage() {
  const [sans, setSans] = useState<string[]>([]);
  const [fen, setFen] = useState(() => new Chess().fen());
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [label, setLabel] = useState("Start");
  const [moves, setMoves] = useState<BookMove[]>([]);
  const [autoReply, setAutoReply] = useState(true);

  const lineKey = sans.join(" ");

  useEffect(() => {
    let active = true;
    fetch(
      `/api/openings?line=${encodeURIComponent(lineKey)}&fen=${encodeURIComponent(fen)}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setLabel(d.eco ? `${d.eco} · ${d.name}` : d.name ?? "Start");
        const nextMoves: BookMove[] = d.moves ?? [];
        setMoves(nextMoves);

        // When autoReply is enabled and it's Black's turn, automatically play the top book reply
        if (autoReply && sans.length % 2 === 1 && nextMoves.length > 0) {
          const replySan = nextMoves[0].san;
          window.setTimeout(() => {
            if (!active) return;
            const c = new Chess(fen);
            const m = c.move(replySan);
            if (!m) return;
            setSans((prev) => [...prev, m.san]);
            setFen(c.fen());
            setLastMove({ from: m.from, to: m.to });
          }, 300);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [lineKey, fen, autoReply, sans.length]);

  function applySan(san: string) {
    const c = new Chess(fen);
    const m = c.move(san);
    if (!m) return false;
    setSans((prev) => [...prev, m.san]);
    setFen(c.fen());
    setLastMove({ from: m.from, to: m.to });
    return true;
  }

  function handleBoardMove(from: Square, to: Square, promotion?: "q" | "r" | "b" | "n") {
    const c = new Chess(fen);
    const m = c.move({ from, to, promotion });
    if (!m) return false;
    setSans((prev) => [...prev, m.san]);
    setFen(c.fen());
    setLastMove({ from: m.from, to: m.to });
    return true;
  }

  function stepBack() {
    if (sans.length === 0) return;
    const trimmed = sans.slice(0, -1);
    const c = new Chess();
    let prev: { from: string; to: string } | null = null;
    for (const s of trimmed) {
      const m = c.move(s);
      if (m) prev = { from: m.from, to: m.to };
    }
    setSans(trimmed);
    setFen(c.fen());
    setLastMove(prev);
  }

  return (
    <div className="mx-auto grid w-full max-w-[1100px] grid-cols-1 items-start gap-4 p-4 lg:grid-cols-12 lg:p-6">
      <div className="flex flex-col items-center gap-3 lg:col-span-7">
        <div className="board-3d rounded-xl"><BoardFrame
          white={{ name: "White" }}
          black={{ name: "Black" }}
        >
          <RooklynBoard fen={fen} lastMove={lastMove} onMove={handleBoardMove} />
        </BoardFrame></div>
        <div className="flex w-full max-w-[560px] flex-wrap items-center justify-between gap-2 rounded-lg border border-[#27272a] bg-[#09090b] p-2.5">
          <Button variant="outline" size="sm" onClick={stepBack} disabled={sans.length === 0}>
            Back
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSans([]);
              setFen(new Chess().fen());
              setLastMove(null);
            }}
          >
            Reset
          </Button>
          <Button
            variant={autoReply ? "default" : "outline"}
            size="sm"
            onClick={() => setAutoReply((v) => !v)}
          >
            {autoReply ? "Drill: On" : "Drill: Off"}
          </Button>
        </div>
      </div>

      <div className="w-full min-w-0 lg:col-span-5 rounded-lg border border-[#27272a] bg-[#09090b] p-4 space-y-3"><h2 className="text-lg font-bold text-[#f3ece4]">Openings</h2>
        <div className="text-xs font-mono text-zinc-300">{label}</div>
        {sans.length > 0 && (
          <div className="text-xs font-mono text-zinc-400">
            {sans.map((s, i) => (i % 2 === 0 ? `${Math.floor(i / 2) + 1}.${s} ` : `${s} `)).join("")}
          </div>
        )}

        <div className="divide-y divide-zinc-800 border border-zinc-800 rounded text-xs font-mono">
          {moves.length === 0 ? (
            <div className="px-3 py-3 text-zinc-500">Out of book</div>
          ) : (
            moves.map((m) => (
              <button
                key={m.san}
                onClick={() => applySan(m.san)}
                className="w-full px-3 py-2.5 hover:bg-zinc-800/70 space-y-1 text-left"
              >
                <div className="flex justify-between">
                  <span className="font-semibold text-zinc-100">
                    {m.san} <span className="font-normal text-zinc-400">{m.name}</span>
                  </span>
                  <span className="text-zinc-400">
                    {m.white}/{m.draws}/{m.black}
                  </span>
                </div>
                <div className="flex h-1.5 w-full overflow-hidden rounded bg-zinc-800">
                  <span className="bg-zinc-200" style={{ width: `${m.white}%` }} />
                  <span className="bg-zinc-500" style={{ width: `${m.draws}%` }} />
                  <span className="bg-zinc-950" style={{ width: `${m.black}%` }} />
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}