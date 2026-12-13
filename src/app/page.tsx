"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  History,
  Microscope,
  Puzzle,
  Settings,
  Swords,
} from "lucide-react";
import { PUZZLE_BANK } from "@/lib/puzzles/bank";

const CARDS = [
  { href: "/play", title: "Play", icon: Swords },
  { href: "/analyze", title: "Analyze", icon: Microscope },
  { href: "/games", title: "Games", icon: History },
  { href: "/puzzles", title: "Puzzles", icon: Puzzle },
  { href: "/openings", title: "Openings", icon: BookOpen },
  { href: "/learn", title: "Learn", icon: GraduationCap },
];

export default function HomePage() {
  const [puzzlesSolved, setPuzzlesSolved] = useState(0);
  const [lessonsDone, setLessonsDone] = useState(0);
  const [handles, setHandles] = useState<{ cc?: string; li?: string }>({});

  useEffect(() => {
    try {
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
      const hRaw = window.localStorage.getItem("rooklyn:handles");
      if (hRaw) setHandles(JSON.parse(hRaw) as { cc?: string; li?: string });
    } catch {
      // ignore
    }
  }, []);

  return (
    <div className="p-6 max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">
          Rooklyn
        </h1>
        <div className="flex items-center gap-2">
          <Link
            href="/play"
            className="rounded-md bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-950 hover:bg-zinc-200"
          >
            Play
          </Link>
          <Link
            href="/analyze"
            className="rounded-md border border-zinc-800 px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-900"
          >
            Analyze
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
        <Link
          href="/puzzles"
          className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 flex items-center justify-between hover:border-zinc-700"
        >
          <span className="text-zinc-400">Puzzles</span>
          <span className="text-zinc-100">
            {puzzlesSolved}/{PUZZLE_BANK.length}
          </span>
        </Link>
        <Link
          href="/learn"
          className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 flex items-center justify-between hover:border-zinc-700"
        >
          <span className="text-zinc-400">Learn</span>
          <span className="text-zinc-100">{lessonsDone}/4</span>
        </Link>
        <Link
          href="/profile"
          className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 flex items-center justify-between hover:border-zinc-700"
        >
          <span className="text-zinc-400">Linked</span>
          <span className="text-zinc-100 truncate max-w-[140px]">
            {[handles.cc, handles.li].filter(Boolean).join(" · ") || "—"}
          </span>
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {CARDS.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.href}
              href={c.href}
              className="group rounded-lg border border-zinc-800 bg-zinc-900/50 p-5 flex items-center justify-between text-sm font-medium text-zinc-200 hover:bg-zinc-800/70 hover:border-zinc-700 transition-colors"
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 text-zinc-400" />
                <span>{c.title}</span>
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
            </Link>
          );
        })}
      </div>

      <div className="flex justify-end">
        <Link
          href="/settings"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200"
        >
          <Settings className="h-3.5 w-3.5" />
          <span>Settings</span>
        </Link>
      </div>
    </div>
  );
}