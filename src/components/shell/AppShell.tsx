"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  GraduationCap,
  History,
  Home,
  Microscope,
  PanelLeftClose,
  PanelLeftOpen,
  Puzzle,
  Settings,
  Swords,
  User,
} from "lucide-react";
import { PREFS_EVENT, readPrefs, writePrefs } from "@/lib/prefs/store";

const NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/play", label: "Play", icon: Swords },
  { href: "/analyze", label: "Analyze", icon: Microscope },
  { href: "/games", label: "Games", icon: History },
  { href: "/learn", label: "Learn", icon: GraduationCap },
  { href: "/puzzles", label: "Puzzles", icon: Puzzle },
  { href: "/openings", label: "Openings", icon: BookOpen },
  { href: "/profile", label: "Profile", icon: User },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const sync = () => setCollapsed(readPrefs().sidebarCollapsed);
    sync();
    window.addEventListener(PREFS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PREFS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  function toggleSidebar() {
    const current = readPrefs();
    const next = !collapsed;
    setCollapsed(next);
    writePrefs({ ...current, sidebarCollapsed: next });
  }

  return (
    <div className="min-h-screen flex bg-zinc-950 text-zinc-100">
      <aside
        className={`hidden md:flex shrink-0 flex-col border-r border-zinc-800/80 bg-zinc-950 py-4 transition-all duration-150 ${
          collapsed ? "w-16 px-2 items-center" : "w-56 px-3"
        }`}
      >
        <div
          className={`flex items-center pb-5 w-full ${
            collapsed ? "justify-center" : "justify-between px-2"
          }`}
        >
          {!collapsed && (
            <Link href="/" className="text-base font-semibold tracking-tight text-zinc-100">
              Rooklyn
            </Link>
          )}
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={collapsed ? "Open sidebar" : "Close sidebar"}
            title={collapsed ? "Open" : "Close"}
            className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100 transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex flex-col gap-1 text-sm w-full">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`flex items-center rounded-lg py-2 transition-colors ${
                  collapsed ? "justify-center px-2" : "gap-3 px-3"
                } ${
                  active
                    ? "bg-zinc-800/90 text-white font-medium"
                    : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>
      </aside>

      <main className="flex-1 min-w-0 pb-16 md:pb-0">{children}</main>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 flex items-center justify-around border-t border-zinc-800 bg-zinc-950/95 backdrop-blur-sm py-2">
        {NAV.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 text-[10px] ${
                active ? "text-zinc-100" : "text-zinc-500"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}