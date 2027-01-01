"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Shield, Swords, Trophy, ExternalLink, Check } from "lucide-react";

const STORAGE_KEY = "rooklyn_handles";

function getRankTier(elo: number) {
  if (elo >= 1800) return { label: "Grandmaster", next: 2400, min: 1800, color: "text-[#f5d08a]" };
  if (elo >= 1500) return { label: "Queen", next: 1800, min: 1500, color: "text-[#e5c99f]" };
  if (elo >= 1200) return { label: "Rook", next: 1500, min: 1200, color: "text-[#d4b499]" };
  if (elo >= 900) return { label: "Bishop", next: 1200, min: 900, color: "text-zinc-200" };
  if (elo >= 600) return { label: "Knight", next: 900, min: 600, color: "text-zinc-300" };
  return { label: "Pawn", next: 600, min: 0, color: "text-zinc-400" };
}

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [userId, setUserId] = useState("");
  const [cc, setCc] = useState("");
  const [li, setLi] = useState("");
  const [saved, setSaved] = useState(false);

  // Gate: only allow signed-in users on /profile
  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.userId) setUserId(parsed.userId);
        if (parsed.cc) setCc(parsed.cc);
        if (parsed.li) setLi(parsed.li);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!userId && session?.user?.name) {
      setUserId(session.user.name);
    }
  }, [session, userId]);

  function handleSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ userId, cc, li }));
      setSaved(true);
      setTimeout(() => setSaved(false), 1800);
    } catch {}
  }

  if (status === "loading" || !session?.user) {
    return (
      <div className="mx-auto max-w-4xl p-6 text-sm text-zinc-500">
        {status === "loading" ? "Loading profile..." : "Redirecting to log in..."}
      </div>
    );
  }

  const displayName = session.user.name || session.user.email || "Player";
  const initial = displayName.charAt(0).toUpperCase();
  const elo = (session.user as { elo?: number }).elo ?? 400;
  const tier = getRankTier(elo);
  const progress = Math.min(
    100,
    Math.max(4, Math.round(((elo - tier.min) / (tier.next - tier.min)) * 100))
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6 text-zinc-100">
      {/* Header Banner */}
      <div className="rounded-2xl border border-zinc-800 bg-[#111113] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[#d4a44b]/50 bg-[#d4a44b]/15 text-2xl font-bold text-[#f5e6c8]">
              {initial}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="truncate text-xl font-semibold text-white">{displayName}</h1>
                <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 text-[11px] font-mono text-[#e5c99f]">
                  {tier.label}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/play"
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-white transition-colors"
            >
              <Swords className="h-3.5 w-3.5" />
              Play Now
            </Link>
            <Link
              href="/settings?pane=profile"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg> <span>Edit</span>
            </Link>
          </div>
        </div>

        {/* Elo Progress Bar */}
        <div className="mt-6 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-zinc-400">
              Rating: <span className="text-zinc-100 font-semibold">{elo}</span>
            </span>
            <span className="text-zinc-500">
              Next tier at <span className="text-zinc-300">{tier.next}</span>
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-900 border border-zinc-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#8f6f3b] to-[#e5c99f] transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-800 bg-[#111113] p-4">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Trophy className="h-3.5 w-3.5 text-[#e5c99f]" />
            <span>Rooklyn Elo</span>
          </div>
          <div className="mt-1.5 text-2xl font-semibold font-mono text-white">{elo}</div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#111113] p-4">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Shield className="h-3.5 w-3.5 text-zinc-300" />
            <span>Current Tier</span>
          </div>
          <div className={`mt-1.5 text-2xl font-semibold ${tier.color}`}>{tier.label}</div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#111113] p-4">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <ExternalLink className="h-3.5 w-3.5 text-zinc-300" />
            <span>Linked Sites</span>
          </div>
          <div className="mt-1.5 text-2xl font-semibold font-mono text-white">
            {[cc, li].filter(Boolean).length}
            <span className="text-sm font-normal text-zinc-500"> / 2</span>
          </div>
        </div>
      </div>

      {/* Linked Handles */}
      <div className="rounded-2xl border border-zinc-800 bg-[#111113] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Linked Handles</h2>
          <Link
            href="/settings?pane=profile"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-100 hover:bg-zinc-800 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
            Edit
          </Link>
        </div>

        <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950/60 divide-y divide-zinc-800">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
              <img src="/icons/chess-com.png" alt="Chess.com" className="h-4 w-4 rounded-sm object-contain mix-blend-lighten" />
              <span>Chess.com</span>
            </div>
            <span className="text-sm text-zinc-400">
              {cc.trim() || "Not linked"}
            </span>
          </div>
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
              <img src="/icons/lichess.png" alt="Lichess" className="h-4 w-4 object-contain invert opacity-90" />
              <span>Lichess</span>
            </div>
            <span className="text-sm text-zinc-400">
              {li.trim() || "Not linked"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}