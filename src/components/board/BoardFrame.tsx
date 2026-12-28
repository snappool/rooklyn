"use client";

import React from "react";

export interface PlayerInfo {
  name: string;
  rating?: string | number | null;
  avatar?: string | null;
  countryFlag?: string | null; // e.g. "🇮🇳" or short emoji/node
  flair?: string | null;
  online?: boolean;
  clock?: string | null;
  isTurn?: boolean;
  captured?: React.ReactNode;
}

export interface BoardFrameProps {
  white: PlayerInfo;
  black: PlayerInfo;
  orientation?: "white" | "black";
  evalBar?: React.ReactNode;
  children: React.ReactNode;
}

function PlayerBar({ player }: { player: PlayerInfo }) {
  const initial = (player.name || "?").trim().charAt(0).toUpperCase();
  const ratingText =
    player.rating !== undefined && player.rating !== null && String(player.rating).trim() !== ""
      ? `(${player.rating})`
      : "";
  const active = Boolean(player.isTurn);

  return (
    <div className="flex w-full items-center justify-between gap-3 py-1.5 select-none">
      {/* Left: Square Avatar + Name / Rating / Flag / Captured */}
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-[4px] bg-[#3a3632]">
          {player.avatar ? (
            <img
              src={player.avatar}
              alt={player.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm font-bold text-[#e8dfd5]">
              {initial}
            </div>
          )}
          {player.online && (
            <span className="absolute bottom-0.5 right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#160f0d] bg-[#81b64c]" />
          )}
        </div>

        <div className="flex min-w-0 flex-col justify-center">
          <div className="flex items-center gap-1.5 truncate text-[13px] leading-tight">
            <span className="truncate font-semibold text-[#f3ece4]">{player.name}</span>
            {ratingText && (
              <span className="shrink-0 font-normal text-[#a89888]">{ratingText}</span>
            )}
            {player.countryFlag && (
              <span className="shrink-0 text-xs leading-none">{player.countryFlag}</span>
            )}
            {player.flair && (
              <span className="shrink-0 text-xs leading-none">{player.flair}</span>
            )}
          </div>
          {player.captured && (
            <div className="mt-0.5 flex items-center gap-0.5 text-[11px] leading-none text-[#a89888]">
              {player.captured}
            </div>
          )}
        </div>
      </div>

      {/* Right: Clock pill (white when active turn, dark muted when waiting) */}
      {player.clock !== undefined && player.clock !== null && player.clock !== "" && (
        <div
          className={`flex min-w-[92px] shrink-0 items-center justify-between gap-2 rounded-[4px] px-2.5 py-1.5 font-mono text-[16px] font-bold leading-none transition-colors ${
            active
              ? "bg-white text-[#1a1a1a] shadow-sm"
              : "bg-[#2a2826] text-[#8c8884]"
          }`}
        >
          <span
            className={`inline-flex h-4 w-4 items-center justify-center rounded-full border ${
              active ? "border-[#1a1a1a] text-[#1a1a1a]" : "border-transparent opacity-0"
            }`}
            aria-hidden="true"
          >
            <svg viewBox="0 0 16 16" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="8" cy="8" r="6" />
              <path d="M8 4.5v3.5l2.5 1.5" strokeLinecap="round" />
            </svg>
          </span>
          <span className="tabular-nums">{player.clock}</span>
        </div>
      )}
    </div>
  );
}

export function BoardFrame({
  white,
  black,
  orientation = "white",
  evalBar,
  children,
}: BoardFrameProps) {
  const topPlayer = orientation === "black" ? white : black;
  const bottomPlayer = orientation === "black" ? black : white;

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col">
      <PlayerBar player={topPlayer} />
      <div className="flex w-full items-stretch gap-2">
        {evalBar && <div className="shrink-0">{evalBar}</div>}
        <div className="min-w-0 flex-1 overflow-hidden rounded-[2px]">{children}</div>
      </div>
      <PlayerBar player={bottomPlayer} />
    </div>
  );
}

export default BoardFrame;