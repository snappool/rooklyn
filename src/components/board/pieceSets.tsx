"use client";

import React from "react";

export type PieceSetId = "classic" | "neo" | "staunton" | "wood" | "glass";

export interface PieceSetMeta {
  id: PieceSetId;
  label: string;
}

export const PIECE_SETS: PieceSetMeta[] = [
  { id: "classic", label: "Classic" },
  { id: "neo", label: "Neo" },
  { id: "staunton", label: "Staunton" },
  { id: "wood", label: "Wood" },
  { id: "glass", label: "Glass" },
];

const PIECE_KEYS = [
  "wP", "wN", "wB", "wR", "wQ", "wK",
  "bP", "bN", "bB", "bR", "bQ", "bK",
] as const;

type PieceKey = (typeof PIECE_KEYS)[number];

interface Palette {
  fill: string;
  stroke: string;
  detail: string;
  strokeWidth: number;
  opacity?: number;
  shadow?: string;
}

function getPalette(setId: PieceSetId, isWhite: boolean): Palette {
  switch (setId) {
    case "neo":
      return isWhite
        ? { fill: "#fff7e8", stroke: "#4a3129", detail: "#e5c99f", strokeWidth: 2.2, shadow: "drop-shadow(0 2px 2px rgba(0,0,0,0.35))" }
        : { fill: "#2c1e1a", stroke: "#0e0907", detail: "#563329", strokeWidth: 2.2, shadow: "drop-shadow(0 2px 2px rgba(0,0,0,0.55))" };
    case "staunton":
      return isWhite
        ? { fill: "#f5f1e8", stroke: "#160f0d", detail: "#160f0d", strokeWidth: 3.1 }
        : { fill: "#1f1715", stroke: "#f3e3c9", detail: "#e5c99f", strokeWidth: 2.4 };
    case "wood":
      return isWhite
        ? { fill: "#e6c38d", stroke: "#5c3a1e", detail: "#c89b5d", strokeWidth: 2.5, shadow: "drop-shadow(0 2px 3px rgba(0,0,0,0.45))" }
        : { fill: "#5a2b20", stroke: "#26100b", detail: "#8a4434", strokeWidth: 2.5, shadow: "drop-shadow(0 2px 3px rgba(0,0,0,0.55))" };
    case "glass":
      return isWhite
        ? { fill: "#f0f7ff", stroke: "#7fa6d6", detail: "#ffffff", strokeWidth: 2, opacity: 0.88, shadow: "drop-shadow(0 2px 4px rgba(107,159,212,0.45))" }
        : { fill: "#1c2d42", stroke: "#8cc0f0", detail: "#4a78a8", strokeWidth: 2, opacity: 0.88, shadow: "drop-shadow(0 2px 4px rgba(0,0,0,0.6))" };
    case "classic":
    default:
      return isWhite
        ? { fill: "#ffffff", stroke: "#1a1a1a", detail: "#1a1a1a", strokeWidth: 2 }
        : { fill: "#1c1c1c", stroke: "#000000", detail: "#ffffff", strokeWidth: 2 };
  }
}

export function PieceSvg({
  piece,
  setId,
  size = "100%",
}: {
  piece: PieceKey;
  setId: PieceSetId;
  size?: number | string;
}) {
  const isWhite = piece[0] === "w";
  const type = piece[1];
  const p = getPalette(setId, isWhite);
  const rounded = setId === "neo" || setId === "glass";

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      style={{
        display: "block",
        pointerEvents: "none",
        opacity: p.opacity ?? 1,
        filter: p.shadow,
      }}
    >
      {type === "P" && (
        <g strokeLinejoin={rounded ? "round" : "miter"} strokeLinecap="round">
          <circle cx="32" cy="18" r="8" fill={p.fill} stroke={p.stroke} strokeWidth={p.strokeWidth} />
          <path
            d="M24 27h16c-1 6 3 11 6 16H18c3-5 7-10 6-16Z"
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth={p.strokeWidth}
          />
          <rect x="15" y="43" width="34" height="8" rx={rounded ? 4 : 1} fill={p.fill} stroke={p.stroke} strokeWidth={p.strokeWidth} />
        </g>
      )}

      {type === "R" && (
        <g strokeLinejoin={rounded ? "round" : "miter"} strokeLinecap="round">
          <path
            d="M17 12h7v6h5v-6h6v6h5v-6h7v10l-4 4v18l5 4v7H16v-7l5-4V26l-4-4V12Z"
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth={p.strokeWidth}
          />
          <line x1="21" y1="26" x2="43" y2="26" stroke={p.detail} strokeWidth="2" />
          <line x1="18" y1="48" x2="46" y2="48" stroke={p.detail} strokeWidth="2" />
        </g>
      )}

      {type === "N" && (
        <g strokeLinejoin="round" strokeLinecap="round">
          <path
            d="M18 52h28v-6l-4-4c3-11 0-24-11-30l-3 5-6-3-2 7-7 8 4 5 7-2-2 10-4 4v6Z"
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth={p.strokeWidth}
          />
          <circle cx="24" cy="24" r="2" fill={p.detail} />
          <path d="M32 16c4 4 6 10 6 18" stroke={p.detail} strokeWidth="2" fill="none" />
        </g>
      )}

      {type === "B" && (
        <g strokeLinejoin={rounded ? "round" : "miter"} strokeLinecap="round">
          <circle cx="32" cy="11" r="3.5" fill={p.fill} stroke={p.stroke} strokeWidth={p.strokeWidth} />
          <path
            d="M32 15c8 5 11 13 8 22H24c-3-9 0-17 8-22Z"
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth={p.strokeWidth}
          />
          <path d="M32 21v10M27 26h10" stroke={p.detail} strokeWidth="2.2" />
          <path d="M22 37h20l4 8v6H18v-6l4-8Z" fill={p.fill} stroke={p.stroke} strokeWidth={p.strokeWidth} />
        </g>
      )}

      {type === "Q" && (
        <g strokeLinejoin="round" strokeLinecap="round">
          <circle cx="13" cy="18" r="3" fill={p.fill} stroke={p.stroke} strokeWidth={p.strokeWidth} />
          <circle cx="23" cy="13" r="3" fill={p.fill} stroke={p.stroke} strokeWidth={p.strokeWidth} />
          <circle cx="32" cy="11" r="3" fill={p.fill} stroke={p.stroke} strokeWidth={p.strokeWidth} />
          <circle cx="41" cy="13" r="3" fill={p.fill} stroke={p.stroke} strokeWidth={p.strokeWidth} />
          <circle cx="51" cy="18" r="3" fill={p.fill} stroke={p.stroke} strokeWidth={p.strokeWidth} />
          <path
            d="M15 21l8 12 4-16 5 15 5-15 4 16 8-12-4 22H19l-4-22Z"
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth={p.strokeWidth}
          />
          <rect x="17" y="43" width="30" height="8" rx={rounded ? 4 : 1} fill={p.fill} stroke={p.stroke} strokeWidth={p.strokeWidth} />
        </g>
      )}

      {type === "K" && (
        <g strokeLinejoin={rounded ? "round" : "miter"} strokeLinecap="round">
          <path d="M32 7v11M27 12h10" stroke={p.stroke} strokeWidth="3.5" />
          <path
            d="M32 19c9 0 16 6 14 16l-4 8H22l-4-8c-2-10 5-16 14-16Z"
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth={p.strokeWidth}
          />
          <rect x="17" y="43" width="30" height="8" rx={rounded ? 4 : 1} fill={p.fill} stroke={p.stroke} strokeWidth={p.strokeWidth} />
          <path d="M32 23v14" stroke={p.detail} strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}

export function buildCustomPieces(setId: string) {
  const safeId: PieceSetId = PIECE_SETS.some((s) => s.id === setId)
    ? (setId as PieceSetId)
    : "classic";
  const map: Record<string, ({ squareWidth }: { squareWidth: number }) => React.ReactElement> = {};
  for (const key of PIECE_KEYS) {
    map[key] = ({ squareWidth }) => (
      <PieceSvg piece={key} setId={safeId} size={squareWidth} />
    );
  }
  return map;
}