"use client";

import { useEffect, useState } from "react";
import { RooklynBoard } from "@/components/board/RooklynBoard";

const LESSONS = [
  {
    id: "center",
    title: "Center",
    fen: "rnbqkbnr/pppp1ppp/8/4p3/3PP3/8/PPP2PPP/RNBQKBNR b KQkq - 0 2",
    arrows: [
      { startSquare: "d4", endSquare: "e5", color: "#22c55e" },
      { startSquare: "e4", endSquare: "d5", color: "#22c55e" },
    ],
  },
  {
    id: "fork",
    title: "Fork",
    fen: "4k3/8/8/3q4/8/4N3/8/4K3 w - - 0 1",
    arrows: [
      { startSquare: "e3", endSquare: "d5", color: "#22c55e" },
      { startSquare: "d5", endSquare: "e7", color: "#38bdf8" },
    ],
  },
  {
    id: "opposition",
    title: "Opposition",
    fen: "4k3/8/4K3/4P3/8/8/8/8 w - - 0 1",
    arrows: [{ startSquare: "e6", endSquare: "d6", color: "#22c55e" }],
  },
  {
    id: "lucena",
    title: "Lucena",
    fen: "3K4/3P1k2/8/8/8/8/4r3/3R4 w - - 0 1",
    arrows: [{ startSquare: "d1", endSquare: "d4", color: "#22c55e" }],
  },
];

const DONE_KEY = "rooklyn:lessons-done";

export default function LearnPage() {
  const [activeId, setActiveId] = useState(LESSONS[0].id);
  const [done, setDone] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DONE_KEY);
      if (raw) setDone(JSON.parse(raw) as string[]);
    } catch {
      setDone([]);
    }
  }, []);

  const current = LESSONS.find((l) => l.id === activeId) ?? LESSONS[0];
  const isDone = done.includes(current.id);

  function toggleDone(id: string) {
    const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
    setDone(next);
    window.localStorage.setItem(DONE_KEY, JSON.stringify(next));
  }

  return (
    <div className="p-6 max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
      <RooklynBoard fen={current.fen} arrows={current.arrows} interactive={false} />
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold">Learn</h1>
          <span className="text-xs font-mono text-zinc-400">
            {done.length}/{LESSONS.length}
          </span>
        </div>
        <div className="divide-y divide-zinc-800 rounded-lg border border-zinc-800 bg-zinc-900/50 text-xs">
          {LESSONS.map((l) => (
            <button
              key={l.id}
              onClick={() => setActiveId(l.id)}
              className={`w-full px-3 py-2.5 flex justify-between items-center text-left ${
                l.id === current.id ? "bg-zinc-800 text-white font-medium" : "hover:bg-zinc-800/50"
              }`}
            >
              <span>{l.title}</span>
              <span className="font-mono text-emerald-400">
                {done.includes(l.id) ? "✓" : ""}
              </span>
            </button>
          ))}
        </div>
        <button
          onClick={() => toggleDone(current.id)}
          className="rounded-md border border-zinc-700 px-3 py-1.5 text-xs hover:bg-zinc-800"
        >
          {isDone ? "Undo" : "Done"}
        </button>
      </div>
    </div>
  );
}