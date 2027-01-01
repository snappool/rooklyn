"use client";


import { useSession, signOut } from "next-auth/react";
import { LogIn, LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Bot,
  ChevronRight,
  Crown,
  FileText,
  Globe,
  Microscope,
  History,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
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

const TOP_NAV: NavItem[] = [
  { href: "/", label: "Home", icon: Home, iconColor: "text-[#e5c99f]" },
  {
    href: "/play",
    label: "Play",
    icon: Swords,
    iconColor: "text-[#81b64c]",
    sub: [
      { href: "/play?mode=online", label: "VS Player", icon: Wifi, iconColor: "text-[#6b9fd4]" },
      { href: "/play?mode=bot", label: "VS Bot", icon: Bot, iconColor: "text-[#e5c99f]" },
      { href: "/play?mode=local", label: "2 Player", icon: Users, iconColor: "text-[#81b64c]" },
    ],
  },
  { href: "/games", label: "Games", icon: History, iconColor: "text-[#d4a44b]" },
  {
    href: "/analyze",
    label: "Analyze",
    icon: Microscope,
    iconColor: "text-[#6b9fd4]",
    sub: [
      { href: "/analyze?tab=chesscom", label: "Chess.com", icon: Crown, iconColor: "text-[#81b64c]" },
      { href: "/analyze?tab=lichess", label: "Lichess", icon: Globe, iconColor: "text-[#e5c99f]" },
      { href: "/analyze?tab=pgn", label: "PGN / FEN", icon: FileText, iconColor: "text-[#6b9fd4]" },
    ],
  },
  { href: "/openings", label: "Openings", icon: BookOpen, iconColor: "text-[#8fa876]" },
];

const BOTTOM_NAV: NavItem[] = [
  { href: "/profile", label: "Profile", icon: User, iconColor: "text-[#d4b499]" },
  { href: "/settings", label: "Settings", icon: Settings, iconColor: "text-[#b59c82]" },
];

function RookLogo() {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#52525b] bg-[#27272a] p-0.5 shadow-sm">
      <svg viewBox="0 0 64 64" className="h-6 w-6" fill="none" aria-hidden="true">
        <path
          d="M17 10h6v6h6v-6h6v6h6v-6h6v11l-4 4v21l5 4v6H16v-6l5-4V25l-4-4V10Z"
          fill="#f5f1e8"
          stroke="#09090b"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M21 25h22" stroke="#09090b" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M22 30h8M22 35h10M22 40h9M23 45h11" stroke="#09090b" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
        <path d="M18 51h28" stroke="#09090b" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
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

  function renderNavItem(item: NavItem) {
    const Icon = item.icon;
    const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
    return (
      <div key={item.href} className="relative group">
        <Link
          href={item.href}
          title={collapsed ? item.label : undefined}
          className={`relative flex items-center rounded-lg py-2 ${
            collapsed ? "justify-center px-2" : "justify-between px-3"
          } ${
            active
              ? "bg-[#27272a] text-[#f4f4f5] font-medium border border-[#52525b] hover:bg-[#27272a] hover:border-[#52525b]"
              : "text-[#a1a1aa] hover:bg-[#27272a] hover:text-[#f4f4f5] border border-transparent hover:bg-[#27272a] hover:border-[#3f3f46]"
          }`}
        >
          {active && !collapsed && (
            <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-[#f4f4f5]" />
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
            <div className="rk-flyout w-48 rounded-xl border border-[#27272a] bg-[#1c1c20] p-1.5 shadow-2xl space-y-0.5">
              {item.sub.map((s) => {
                const SubIcon = s.icon;
                return (
                  <Link
                    key={s.label}
                    href={s.href}
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-[#f4f4f5] hover:bg-[#27272a] hover:bg-[#2f201b]"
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
  }

  return (
    <div className="min-h-screen flex bg-[#09090b] text-[#f4f4f5]">
      <aside
        className={`hidden md:flex shrink-0 flex-col border-r border-[#27272a] bg-[#121215] py-4 transition-all duration-200 z-30 h-screen sticky top-0 ${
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
                <span className="text-[#f4f4f5]">LYN</span>
              </span>
            </Link>
          )}
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={collapsed ? "Open sidebar" : "Close sidebar"}
            className="rounded-md p-1.5 text-[#a1a1aa] hover:bg-[#27272a] hover:text-[#f4f4f5]"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex flex-col gap-1 text-sm w-full flex-1">
          {TOP_NAV.map(renderNavItem)}
        </nav>

        <nav className="flex flex-col gap-1 text-sm w-full pt-3 border-t border-[#27272a]">
                    {!session?.user && (
            <Link
              href="/login"
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-zinc-300 hover:bg-[#27272a] hover:text-white transition-colors"
            >
              <LogIn className="h-4 w-4 shrink-0 text-zinc-400" />
              <span>Log In</span>
            </Link>
          )}
          {BOTTOM_NAV.filter((item) => item.href !== "/profile" || !!session?.user).map(renderNavItem)}
        </nav>
      </aside>

      <main className="flex-1 min-w-0 pb-16 md:pb-0">{children}</main>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 flex items-center justify-around border-t border-[#27272a] bg-[#121215]/95 backdrop-blur-sm py-2">
        {[...TOP_NAV.slice(0, 3), ...BOTTOM_NAV].map((item) => {
          const Icon = item.icon;
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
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