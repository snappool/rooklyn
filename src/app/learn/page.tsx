"use client";

import { useEffect, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { RooklynBoard } from "@/components/board/RooklynBoard";
import { BoardFrame } from "@/components/board/BoardFrame";
import { Button } from "@/components/ui/button";

interface Lesson {
  id: string;
  title: string;
  startFen: string;
  /** Alternating UCI sequence: player move, opponent reply, player move... */
  line: string[];
  prompts: string[];
}

const LESSONS: Lesson[] = [
  {
    id: "italian",
    title: "Italian Development",
    startFen: new Chess().fen(),
    line: ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4"],
    prompts: ["Play e4", "Develop knight to f3", "Aim bishop at f7 (Bc4)"],
  },
  {
    id: "opposition",
    title: "Pawn Promotion (Opposition)",
    startFen: "4k3/8/4K3/4P3/8/8/8/8 w - - 0 1",
    line: ["e6d6", "e8d8", "e5e6", "d8e8", "e6e7"],
    prompts: ["Step to d6", "Push e6", "Advance to e7"],
  },
  {
    id: "lucena",
    title: "Lucena Bridge",
    startFen: "3K4/3P1k2/8/8/8/8/4r3/3R4 w - - 0 1",
    line: ["d1d4", "e2e1", "d8c7", "e1c1", "c7d6"],
    prompts: ["Lift rook to d4", "Step king to c7", "Approach d6"],
  },
  {
    id: "scholars-defense",
    title: "Refute Scholar's Mate",
    startFen: "r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3",
    line: ["g7g6", "h5f3", "g8f6"],
    prompts: ["Block with g6", "Develop knight to f6"],
  },
];

const DONE_KEY = "rooklyn:lessons-done";

export default function LearnPage() {
  const [lessonIdx, setLessonIdx] = useState(0);
  const [step, setStep] = useState(0);
  const [fen, setFen] = useState(LESSONS[0].startFen);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [status, setStatus] = useState("");
  const [done, setDone] = useState<string[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DONE_KEY);
      if (raw) setDone(JSON.parse(raw) as string[]);
    } catch {
      setDone([]);
    }
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const lesson = LESSONS[lessonIdx];
  const expected = lesson.line[step] ?? "";
  const promptIdx = Math.floor(step / 2);
  const orientation = new Chess(lesson.startFen).turn() === "b" ? "black" : "white";

  function selectLesson(nextIdx: number) {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setLessonIdx(nextIdx);
    setStep(0);
    setFen(LESSONS[nextIdx].startFen);
    setLastMove(null);
    setStatus("");
  }

  function handleMove(from: Square, to: Square, promotion?: "q" | "r" | "b" | "n") {
    if (!expected) return false;
    if (`${from}${to}${promotion ?? ""}` !== expected && `${from}${to}` !== expected) {
      setStatus("Try highlighted square");
      return false;
    }

    const next = new Chess(fen);
    const moved = next.move({ from, to, promotion });
    if (!moved) return false;
    setFen(next.fen());
    setLastMove({ from, to });
    setStatus("");

    const afterPlayer = step + 1;
    if (afterPlayer >= lesson.line.length) {
      setStep(afterPlayer);
      setStatus("Completed");
      const updated = done.includes(lesson.id) ? done : [...done, lesson.id];
      setDone(updated);
      window.localStorage.setItem(DONE_KEY, JSON.stringify(updated));
      return true;
    }

    const replyUci = lesson.line[afterPlayer];
    timerRef.current = window.setTimeout(() => {
      const afterReply = new Chess(next.fen());
      const reply = afterReply.move({
        from: replyUci.slice(0, 2) as Square,
        to: replyUci.slice(2, 4) as Square,
      });
      if (reply) {
        setFen(afterReply.fen());
        setLastMove({ from: reply.from, to: reply.to });
        setStep(afterPlayer + 1);
      }
    }, 350);

    return true;
  }

  const guideArrow =
    expected.length >= 4
      ? [
          {
            startSquare: expected.slice(0, 2),
            endSquare: expected.slice(2, 4),
            color: "#38bdf8",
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
        arrows={guideArrow}
        onMove={handleMove}
      />
      </BoardFrame>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold">Learn</h1>
          <span className="text-xs font-mono text-zinc-400">
            {done.length}/{LESSONS.length}
          </span>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-3 text-xs space-y-1">
          <div className="font-medium text-zinc-100">{lesson.title}</div>
          <div className="text-zinc-400">
            {status === "Completed"
              ? "Completed"
              : lesson.prompts[promptIdx] ?? "Follow arrow"}
          </div>
        </div>

        <div className="divide-y divide-zinc-800 rounded-lg border border-zinc-800 bg-zinc-900/50 text-xs">
          {LESSONS.map((l, i) => (
            <button
              key={l.id}
              onClick={() => selectLesson(i)}
              className={`w-full px-3 py-2.5 flex justify-between items-center text-left ${
                i === lessonIdx ? "bg-zinc-800 text-white font-medium" : "hover:bg-zinc-800/50"
              }`}
            >
              <span>{l.title}</span>
              <span className="font-mono text-emerald-400">
                {done.includes(l.id) ? "✓" : ""}
              </span>
            </button>
          ))}
        </div>

        <Button variant="outline" size="sm" onClick={() => selectLesson(lessonIdx)}>
          Restart
        </Button>
      </div>
    </div>
  );
}