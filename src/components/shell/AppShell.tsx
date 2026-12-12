"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home, Swords, Microscope, Library, GraduationCap,
  Puzzle, BookOpen, User, Settings,
} from "lucide-react";

const NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/play", label: "Play", icon: Swords },
  { href: "/analyze", label: "Analyze", icon: Microscope },
  { href: "/games", label: "Games", icon: Library },
  { href: "/learn", label: "Learn", icon: GraduationCap },
  { href: "/puzzles", label: "Puzzles", icon: Puzzle },
  { href: "/openings", label: "Openings", icon: BookOpen },
  { href: "/profile", label: "Profile", icon: User },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-zinc-950 text-zinc-100">
      <aside className="hidden md:flex md:w-56 md:flex-col border-r border-zinc-800 p-3 gap-1 shrink-0">
        <div className="px-3 py-2 text-lg font-semibold tracking-tight">Rooklyn</div>
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition ${
                active ? "bg-zinc-800 text-white" : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </aside>

      <main className="flex-1 min-w-0 pb-16 md:pb-0">{children}</main>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur">
        {NAV.slice(0, 5).map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center justify-center py-2 text-[11px] ${
                active ? "text-white" : "text-zinc-400"
              }`}
            >
              <Icon className="h-4 w-4 mb-0.5" />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
