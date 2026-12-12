"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { RooklynBoard } from "@/components/board/RooklynBoard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const START_COUNTS: Record<"p" | "n" | "b" | "r" | "q", number> = {
  q: 1,
  r: 2,
  b: 2,
  n: 2,
  p: 8,
};

const PIECE_VALUE: Record<"p" | "n" | "b" | "r" | "q", number> = {
  q: 9,
  r: 5,
  b: 3,
  n: 3,
  p: 1,
};

const GLYPH: Record<"w" | "b", Record<"p" | "n" | "b" | "r" | "q", string>> = {
  w: { q: "♕", r: "♖", b: "♗", n: "♘", p: "♙" },
  b: { q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" },
};

const ORDER: Array<"q" | "r" | "b" | "n" | "p"> = ["q", "r", "b", "n", "p"];

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function getMaterialSummary(chess: Chess) {
  const onBoard: Record<"w" | "b", Record<"p" | "n" | "b" | "r" | "q", number>> = {
    w: { q: 0, r: 0, b: 0, n: 0, p: 0 },
    b: { q: 0, r: 0, b: 0, n: 0, p: 0 },
  };
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell || cell.type === "k") continue;
      onBoard[cell.color][cell.type] += 1;
    }
  }

  const capturedByWhite: string[] = [];
  const capturedByBlack: string[] = [];
  let whitePts = 0;
  let blackPts = 0;

  for (const t of ORDER) {
    whitePts += onBoard.w[t] * PIECE_VALUE[t];
    blackPts += onBoard.b[t] * PIECE_VALUE[t];
    const missingBlack = Math.max(0, START_COUNTS[t] - onBoard.b[t]);
    const missingWhite = Math.max(0, START_COUNTS[t] - onBoard.w[t]);
    for (let i = 0; i < missingBlack; i++) capturedByWhite.push(GLYPH.b[t]);
    for (let i = 0; i < missingWhite; i++) capturedByBlack.push(GLYPH.w[t]);
  }

  return {
    capturedByWhite,
    capturedByBlack,
    whiteDiff: whitePts - blackPts,
    blackDiff: blackPts - whitePts,
  };
}

export default function PlayPage() {
  const [chess, setChess] = useState(() => new Chess());
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [skill, setSkill] = useState(8);
  const [moveTimeMs, setMoveTimeMs] = useState(500);
  const [baseMin, setBaseMin] = useState(5);
  const [incSec, setIncSec] = useState(3);
  const [whiteMs, setWhiteMs] = useState(5 * 60_000);
  const [blackMs, setBlackMs] = useState(5 * 60_000);
  const [started, setStarted] = useState(false);
  const [timeoutWinner, setTimeoutWinner] = useState<"w" | "b" | null>(null);
  const workerRef = useRef<Worker | null>(null);

  const gameOver = chess.isGameOver() || timeoutWinner !== null;

  useEffect(() => {
    const worker = new Worker(new URL("../../workers/stockfish.worker.ts", import.meta.url));
    worker.onmessage = (e: MessageEvent<{ type: string; bestmove?: string }>) => {
      if (e.data.type === "bestmove" && e.data.bestmove && e.data.bestmove !== "(none)") {
        const bm = e.data.bestmove;
        setChess((prev) => {
          if (prev.isGameOver()) return prev;
          const next = new Chess(prev.fen());
          const played = next.move({
            from: bm.slice(0, 2),
            to: bm.slice(2, 4),
            promotion: bm[4],
          });
          if (played) {
            setLastMove({ from: played.from, to: played.to });
            setBlackMs((ms) => ms + incSec * 1000);
          }
          return next;
        });
      }
    };
    workerRef.current = worker;
    return () => worker.terminate();
  }, [incSec]);

  useEffect(() => {
    if (!started || gameOver) return;
    const turn = chess.turn();
    const id = window.setInterval(() => {
      if (turn === "w") {
        setWhiteMs((ms) => {
          if (ms <= 100) {
            setTimeoutWinner("b");
            return 0;
          }
          return ms - 100;
        });
      } else {
        setBlackMs((ms) => {
          if (ms <= 100) {
            setTimeoutWinner("w");
            return 0;
          }
          return ms - 100;
        });
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [started, gameOver, chess]);

  function handleUserMove(from: Square, to: Square, promotion?: "q" | "r" | "b" | "n") {
    if (timeoutWinner) return false;
    const next = new Chess(chess.fen());
    const move = next.move({ from, to, promotion });
    if (!move) return false;
    setStarted(true);
    setWhiteMs((ms) => ms + incSec * 1000);
    setChess(next);
    setLastMove({ from: move.from, to: move.to });
    if (!next.isGameOver()) {
      workerRef.current?.postMessage({ cmd: `setoption name Skill Level value ${skill}` });
      workerRef.current?.postMessage({ cmd: `position fen ${next.fen()}` });
      workerRef.current?.postMessage({ cmd: `go movetime ${moveTimeMs}` });
    }
    return true;
  }

  function resetGame(minutes = baseMin) {
    workerRef.current?.postMessage({ cmd: "stop" });
    setChess(new Chess());
    setLastMove(null);
    setStarted(false);
    setTimeoutWinner(null);
    setWhiteMs(minutes * 60_000);
    setBlackMs(minutes * 60_000);
  }

  const mat = useMemo(() => getMaterialSummary(chess), [chess]);
  const activeTurn = chess.turn();

  return (
    <div className="p-6 max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
      <div className="space-y-2 w-full max-w-[440px]">
        <div className="flex items-center justify-between rounded-md border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold">Black</span>
            <span className="truncate text-sm leading-none text-zinc-300">
              {mat.capturedByBlack.join("")}
            </span>
            {mat.blackDiff > 0 && (
              <span className="font-mono text-zinc-300">+{mat.blackDiff}</span>
            )}
          </div>
          <span
            className={`font-mono px-2 py-0.5 rounded ${
              started && activeTurn === "b" && !gameOver
                ? "bg-zinc-100 text-zinc-950 font-semibold"
                : "bg-zinc-950 text-zinc-300"
            }`}
          >
            {formatClock(blackMs)}
          </span>
        </div>

        <RooklynBoard
          fen={chess.fen()}
          allowedTurn="w"
          lastMove={lastMove}
          timeoutWinner={timeoutWinner}
          onMove={handleUserMove}
        />

        <div className="flex items-center justify-between rounded-md border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold">White</span>
            <span className="truncate text-sm leading-none text-zinc-300">
              {mat.capturedByWhite.join("")}
            </span>
            {mat.whiteDiff > 0 && (
              <span className="font-mono text-zinc-300">+{mat.whiteDiff}</span>
            )}
          </div>
          <span
            className={`font-mono px-2 py-0.5 rounded ${
              started && activeTurn === "w" && !gameOver
                ? "bg-zinc-100 text-zinc-950 font-semibold"
                : "bg-zinc-950 text-zinc-300"
            }`}
          >
            {formatClock(whiteMs)}
          </span>
        </div>
      </div>

      <div className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
        <h1 className="text-lg font-semibold">Play</h1>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <label className="space-y-1">
            <span className="text-zinc-400">Skill (0-20)</span>
            <Input
              type="number"
              min={0}
              max={20}
              value={skill}
              onChange={(e) => setSkill(Number(e.target.value))}
            />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">AI (ms)</span>
            <Input
              type="number"
              min={100}
              max={10000}
              value={moveTimeMs}
              onChange={(e) => setMoveTimeMs(Number(e.target.value))}
            />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Min</span>
            <Input
              type="number"
              min={1}
              max={60}
              value={baseMin}
              onChange={(e) => {
                const v = Math.max(1, Number(e.target.value));
                setBaseMin(v);
                if (!started) resetGame(v);
              }}
            />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Inc (s)</span>
            <Input
              type="number"
              min={0}
              max={60}
              value={incSec}
              onChange={(e) => setIncSec(Math.max(0, Number(e.target.value)))}
            />
          </label>
        </div>
        <Button variant="outline" size="sm" onClick={() => resetGame()}>
          New
        </Button>
      </div>
    </div>
  );
}