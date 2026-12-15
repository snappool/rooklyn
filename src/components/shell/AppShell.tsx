"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Bot,
  Calendar,
  ChevronRight,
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
  Users,
  Wifi,
} from "lucide-react";
import { PREFS_EVENT, readPrefs, writePrefs } from "@/lib/prefs/store";

interface SubItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  sub?: SubItem[];
}

const NAV: NavItem[] = [
  { href: "/", label: "Home", icon: Home, iconColor: "text-[#e5c99f]" },
  {
    href: "/play",
    label: "Play",
    icon: Swords,
    iconColor: "text-[#81b64c]",
    sub: [
      { href: "/play", label: "Bots (12 Tiers)", icon: Bot, iconColor: "text-[#e5c99f]" },
      { href: "/play", label: "2 Player Local", icon: Users, iconColor: "text-[#81b64c]" },
      { href: "/play", label: "Online Room", icon: Wifi, iconColor: "text-[#6b9fd4]" },
    ],
  },
  {
    href: "/analyze",
    label: "Analyze",
    icon: Microscope,
    iconColor: "text-[#6b9fd4]",
    sub: [
      { href: "/analyze", label: "Game Review", icon: Microscope, iconColor: "text-[#6b9fd4]" },
      { href: "/games", label: "Saved Games", icon: History, iconColor: "text-[#d4a44b]" },
      { href: "/openings", label: "Openings Explorer", icon: BookOpen, iconColor: "text-[#81b64c]" },
    ],
  },
  { href: "/games", label: "Games", icon: History, iconColor: "text-[#d4a44b]" },
  { href: "/learn", label: "Learn", icon: GraduationCap, iconColor: "text-[#7fa6d6]" },
  {
    href: "/puzzles",
    label: "Puzzles",
    icon: Puzzle,
    iconColor: "text-[#d99b4e]",
    sub: [
      { href: "/puzzles", label: "Progressive Levels", icon: Puzzle, iconColor: "text-[#d99b4e]" },
      { href: "/puzzles", label: "Daily Puzzle", icon: Calendar, iconColor: "text-[#e5c99f]" },
    ],
  },
  { href: "/openings", label: "Openings", icon: BookOpen, iconColor: "text-[#8fa876]" },
  { href: "/profile", label: "Profile", icon: User, iconColor: "text-[#d4b499]" },
  { href: "/settings", label: "Settings", icon: Settings, iconColor: "text-[#b59c82]" },
];

function RookLogo() {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#8a4434] bg-[#6e3528] text-[#f3e3c9] shadow-sm">
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
        <path d="M5 4h3v2.5h2.5V4h3v2.5H16V4h3v5l-2 1.8V17l2 1.8V20H5v-1.2L7 17v-6.2L5 9V4zm4.2 6.8V17h5.6v-6.2H9.2z" />
      </svg>
    </span>
  );
}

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
    <div className="min-h-screen flex bg-[#160f0d] text-[#f3e3c9]">
      <aside
        className={`hidden md:flex shrink-0 flex-col border-r border-[#3a2620] bg-[#1b120f] py-4 transition-all duration-200 z-30 ${
          collapsed ? "w-16 px-2 items-center" : "w-56 px-3"
        }`}
      >
        <div
          className={`flex items-center pb-5 w-full ${
            collapsed ? "justify-center" : "justify-between px-2"
          }`}
        >
          {!collapsed && (
            <Link href="/" className="flex items-center gap-2.5 text-base tracking-tight">
              <RookLogo />
              <span className="rk-wordmark text-sm">
                <span className="text-[#e5c99f]">ROOK</span>
                <span className="text-[#f3e3c9]">LYN</span>
              </span>
            </Link>
          )}
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={collapsed ? "Open sidebar" : "Close sidebar"}
            title={collapsed ? "Open" : "Close"}
            className="rounded-md p-1.5 text-[#c2ae92] hover:bg-[#2c1e1a] hover:text-[#f3e3c9]"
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
              <div key={item.href} className="relative group">
                <Link
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={`relative flex items-center rounded-lg py-2 ${
                    collapsed ? "justify-center px-2" : "justify-between px-3"
                  } ${
                    active
                      ? "bg-[#2c1e1a] text-[#f3e3c9] font-medium border border-[#563329]"
                      : "text-[#c2ae92] hover:bg-[#241815] hover:text-[#f3e3c9] border border-transparent"
                  }`}
                >
                  {active && !collapsed && (
                    <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-[#e5c99f]" />
                  )}
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className={`h-4 w-4 shrink-0 ${item.iconColor}`} />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!collapsed && item.sub && (
                    <ChevronRight className="h-3.5 w-3.5 text-[#8c765c] group-hover:translate-x-0.5 group-hover:text-[#e5c99f]" />
                  )}
                </Link>

                {item.sub && (
                  <div className="hidden group-hover:block group-focus-within:block absolute left-full top-0 pl-2 z-50">
                    <div className="rk-flyout w-52 rounded-xl border border-[#4a3129] bg-[#221714] p-1.5 shadow-2xl space-y-0.5">
                      {item.sub.map((s) => {
                        const SubIcon = s.icon;
                        return (
                          <Link
                            key={s.label}
                            href={s.href}
                            className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-[#f3e3c9] hover:bg-[#2f201b]"
                          >
                            <SubIcon className={`h-3.5 w-3.5 shrink-0 ${s.iconColor}`} />
                            <span className="truncate">{s.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </aside>

      <main className="flex-1 min-w-0 pb-16 md:pb-0">{children}</main>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 flex items-center justify-around border-t border-[#3a2620] bg-[#1b120f]/95 backdrop-blur-sm py-2">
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
                active ? "text-[#e5c99f]" : "text-[#9c876c]"
              }`}
            >
              <Icon className={`h-4 w-4 ${item.iconColor}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}