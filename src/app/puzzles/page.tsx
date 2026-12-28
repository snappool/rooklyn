"use client";

import { useEffect, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { RooklynBoard } from "@/components/board/RooklynBoard";
import { BoardFrame } from "@/components/board/BoardFrame";
import { Button } from "@/components/ui/button";
import { PUZZLE_BANK } from "@/lib/puzzles/bank";

const PROGRESS_KEY = "rooklyn:puzzles-progress";

export default function PuzzlesPage() {
  const [idx, setIdx] = useState(0);
  const [step, setStep] = useState(0);
  const [fen, setFen] = useState(PUZZLE_BANK[0]?.fen ?? new Chess().fen());
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [status, setStatus] = useState<"" | "Solved" | "Retry" | "Good">("");
  const [solvedLevels, setSolvedLevels] = useState<number[]>([]);
  const [fetchingLive, setFetchingLive] = useState(false);
  const [livePuzzle, setLivePuzzle] = useState<{
    rating: number;
    theme: string;
    fen: string;
    line: string[];
  } | null>(null);
  const replyTimer = useRef<number | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(PROGRESS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { solved?: number[]; idx?: number };
      if (Array.isArray(parsed.solved)) setSolvedLevels(parsed.solved);
      if (typeof parsed.idx === "number" && PUZZLE_BANK[parsed.idx]) {
        setIdx(parsed.idx);
        setFen(PUZZLE_BANK[parsed.idx].fen);
      }
    } catch {
      // ignore
    }
    return () => {
      if (replyTimer.current) window.clearTimeout(replyTimer.current);
    };
  }, []);

  const active = livePuzzle ?? PUZZLE_BANK[idx] ?? PUZZLE_BANK[0];
  const expectedUci = active.line[step] ?? "";

  function loadLevel(nextIdx: number) {
    if (replyTimer.current) window.clearTimeout(replyTimer.current);
    const safeIdx = Math.max(0, Math.min(PUZZLE_BANK.length - 1, nextIdx));
    setLivePuzzle(null);
    setIdx(safeIdx);
    setStep(0);
    setFen(PUZZLE_BANK[safeIdx].fen);
    setLastMove(null);
    setShowHint(false);
    setStatus("");
    window.localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({ solved: solvedLevels, idx: safeIdx })
    );
  }

  async function loadDailyLichess() {
    setFetchingLive(true);
    setStatus("");
    try {
      const res = await fetch("https://lichess.org/api/puzzle/daily");
      if (!res.ok) return;
      const data = (await res.json()) as {
        game?: { pgn?: string };
        puzzle?: { rating?: number; themes?: string[]; solution?: string[]; initialPly?: number };
      };
      if (!data.game?.pgn || !data.puzzle?.solution?.length) return;
      const replay = new Chess();
      replay.loadPgn(data.game.pgn);
      const history = replay.history({ verbose: true });
      const start = new Chess();
      const targetPly = data.puzzle.initialPly ?? history.length;
      for (let i = 0; i <= targetPly && i < history.length; i++) {
        start.move(history[i]);
      }
      setLivePuzzle({
        rating: data.puzzle.rating ?? 1500,
        theme: data.puzzle.themes?.[0] ?? "Daily",
        fen: start.fen(),
        line: data.puzzle.solution,
      });
      setStep(0);
      setFen(start.fen());
      setLastMove(null);
      setShowHint(false);
    } finally {
      setFetchingLive(false);
    }
  }

  function handleMove(from: Square, to: Square, promotion?: "q" | "r" | "b" | "n") {
    if (!expectedUci || status === "Solved") return false;
    const uci = `${from}${to}${promotion ?? ""}`;
    if (uci !== expectedUci && `${from}${to}` !== expectedUci) {
      setStatus("Retry");
      return false;
    }

    const next = new Chess(fen);
    const played = next.move({
      from,
      to,
      promotion: (expectedUci[4] as "q" | "r" | "b" | "n" | undefined) ?? promotion,
    });
    if (!played) return false;

    setFen(next.fen());
    setLastMove({ from, to });
    setShowHint(false);

    const nextStep = step + 1;
    if (nextStep >= active.line.length) {
      setStep(nextStep);
      setStatus("Solved");
      if (!livePuzzle) {
        const level = PUZZLE_BANK[idx].level;
        const updated = solvedLevels.includes(level) ? solvedLevels : [...solvedLevels, level];
        setSolvedLevels(updated);
        window.localStorage.setItem(PROGRESS_KEY, JSON.stringify({ solved: updated, idx }));
      }
      return true;
    }

    // Play opponent's forced reply automatically
    setStatus("Good");
    const replyUci = active.line[nextStep];
    replyTimer.current = window.setTimeout(() => {
      const afterReply = new Chess(next.fen());
      const reply = afterReply.move({
        from: replyUci.slice(0, 2) as Square,
        to: replyUci.slice(2, 4) as Square,
        promotion: (replyUci[4] as "q" | "r" | "b" | "n" | undefined) ?? undefined,
      });
      if (reply) {
        setFen(afterReply.fen());
        setLastMove({ from: reply.from, to: reply.to });
        setStep(nextStep + 1);
      }
    }, 350);

    return true;
  }

  const orientation = new Chess(active.fen).turn() === "b" ? "black" : "white";
  const hintArrow =
    showHint && expectedUci.length >= 4
      ? [
          {
            startSquare: expectedUci.slice(0, 2),
            endSquare: expectedUci.slice(2, 4),
            color: "#22c55e",
          },
        ]
      : [];

  return (
    <div className="p-6 max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
      <BoardFrame
        white={{ name: "White" }}
        black={{ name: "Black" }}
        orientation={orientation}
      >
        <RooklynBoard
        fen={fen}
        orientation={orientation}
        lastMove={lastMove}
        arrows={hintArrow}
        onMove={handleMove}
      />
      </BoardFrame>
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold">Puzzles</h1>
          <span className="text-xs font-mono text-zinc-400">
            {solvedLevels.length}/{PUZZLE_BANK.length}
          </span>
        </div>

        <div className="flex items-center justify-between text-xs font-mono text-zinc-300">
          <span>
            {livePuzzle ? "Daily" : `Lv ${idx + 1}`} · {active.theme}
          </span>
          <span className="text-zinc-400">{active.rating}</span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Button variant="outline" size="sm" onClick={() => loadLevel(idx - 1)} disabled={idx === 0}>
            &lt;
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadLevel(idx + 1)}
            disabled={idx >= PUZZLE_BANK.length - 1}
          >
            &gt;
          </Button>
          <Button variant="outline" size="sm" onClick={() => void loadDailyLichess()} disabled={fetchingLive}>
            {fetchingLive ? "..." : "Daily"}
          </Button>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowHint(true)}>
            Hint
          </Button>
          <Button size="sm" onClick={() => loadLevel((idx + 1) % PUZZLE_BANK.length)}>
            Next
          </Button>
        </div>

        {status && <p className="text-xs font-mono text-zinc-300">{status}</p>}
      </div>
    </div>
  );
}