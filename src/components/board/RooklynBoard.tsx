"use client";

import { buildCustomPieces } from "@/components/board/pieceSets";

import { useEffect, useMemo, useRef, useState } from "react";
import { playChessSound } from "@/lib/sound/sfx";
import { Chess, type Square } from "chess.js";
import { Chessboard } from "react-chessboard";
import { AnimatePresence, motion } from "framer-motion";
import {
  BOARD_THEMES,
  DEFAULT_PREFS,
  PREFS_EVENT,
  readPrefs,
  type BoardThemeKey,
  getActiveBoardColors,
} from "@/lib/prefs/store";

type Arrow = { startSquare: string; endSquare: string; color: string };
type PromotionPiece = "q" | "r" | "b" | "n";

export interface MoveBadge {
  square: string;
  label: string;
}

const BADGE_STYLE: Record<string, { glyph: string; bg: string; fg: string }> = {
  Brilliant: { glyph: "!!", bg: "#1bada6", fg: "#ffffff" },
  Great: { glyph: "!", bg: "#5c8bb0", fg: "#ffffff" },
  Best: { glyph: "★", bg: "#81b64c", fg: "#ffffff" },
  Excellent: { glyph: "✓", bg: "#96bc4b", fg: "#181410" },
  Good: { glyph: "○", bg: "#95af8a", fg: "#181410" },
  Book: { glyph: "B", bg: "#a88865", fg: "#ffffff" },
  Inaccuracy: { glyph: "?!", bg: "#f0c15c", fg: "#1b140d" },
  Mistake: { glyph: "?", bg: "#e58f2a", fg: "#ffffff" },
  Blunder: { glyph: "??", bg: "#ca3431", fg: "#ffffff" },
};

function badgeCoords(square: string, orientation: "white" | "black") {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  if (file < 0 || file > 7 || rank < 0 || rank > 7) return null;
  const col = orientation === "white" ? file : 7 - file;
  const row = orientation === "white" ? 7 - rank : rank;
  return { leftPct: (col + 1) * 12.5, topPct: row * 12.5 };
}

const PIECE_SET_FILTER: Record<string, string> = {
  classic: "none",
  neo: "contrast(1.18) saturate(0.85) drop-shadow(0 2px 2px rgba(0,0,0,0.45))",
  staunton: "sepia(0.28) contrast(1.08) brightness(0.98) drop-shadow(0 1px 2px rgba(0,0,0,0.5))",
  alpha: "brightness(1.06) contrast(1.22) saturate(0.65)",
  wood: "sepia(0.55) saturate(1.25) contrast(1.05) brightness(0.93) drop-shadow(0 2px 2px rgba(0,0,0,0.55))",
};

function readPieceSet(): string {
  if (typeof window === "undefined") return "classic";
  try {
    const raw = window.localStorage.getItem("rooklyn:settings-extra");
    if (raw) {
      const p = JSON.parse(raw) as { pieceSet?: string };
      if (typeof p.pieceSet === "string" && p.pieceSet in PIECE_SET_FILTER) return p.pieceSet;
    }
  } catch {}
  return "classic";
}



export function RooklynBoard({
  fen,
  onMove,
  orientation = "white",
  arrows = [],
  lastMove,
  interactive = true,
  allowedTurn,
  timeoutWinner,
  gameResult,
  moveBadge,
}: {
  fen: string;
  onMove?: (from: Square, to: Square, promotion?: PromotionPiece) => boolean;
  orientation?: "white" | "black";
  arrows?: Arrow[];
  lastMove?: { from: string; to: string } | null;
  interactive?: boolean;
  allowedTurn?: "w" | "b";
  timeoutWinner?: "w" | "b" | null;
  gameResult?: string | null;
  moveBadge?: MoveBadge | null;
}) {
  const [pieceSet, setPieceSet] = useState("classic");
  useEffect(() => {
    const syncPieceSet = () => setPieceSet(readPieceSet());
    syncPieceSet();
    window.addEventListener("rooklyn:prefs", syncPieceSet);
    window.addEventListener("storage", syncPieceSet);
    return () => {
      window.removeEventListener("rooklyn:prefs", syncPieceSet);
      window.removeEventListener("storage", syncPieceSet);
    };
  }, []);
  const [selected, setSelected] = useState<Square | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{ from: Square; to: Square } | null>(null);
  const [themeKey, setThemeKey] = useState<BoardThemeKey>(DEFAULT_PREFS.theme);
  const [autoQueen, setAutoQueen] = useState<boolean>(DEFAULT_PREFS.autoQueen);
  const [soundOn, setSoundOn] = useState<boolean>(DEFAULT_PREFS.sound);
  const prevBoardRef = useRef<{ placement: string; count: number } | null>(null);

  useEffect(() => {
    const sync = () => {
      const p = readPrefs();
      setThemeKey(p.theme); setPrefs(p);
      setAutoQueen(p.autoQueen);
      setSoundOn(p.sound);
    };
    sync();
    window.addEventListener(PREFS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PREFS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

    const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  useEffect(() => {
    const sync = () => setPrefs(readPrefs());
    sync();
    window.addEventListener("rooklyn:prefs", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("rooklyn:prefs", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const theme = getActiveBoardColors(prefs) ?? { light: "#f0f0f0", dark: "#262626" };
  const chess = useMemo(() => new Chess(fen), [fen]);

  useEffect(() => {
    const placement = fen.split(" ")[0] ?? "";
    const count = (placement.match(/[pnbrqkPNBRQK]/g) ?? []).length;
    const prev = prevBoardRef.current;
    prevBoardRef.current = { placement, count };
    if (!prev || prev.placement === placement || !soundOn) return;
    if (chess.isGameOver() || timeoutWinner || gameResult) {
      playChessSound("end");
    } else if (chess.inCheck()) {
      playChessSound("check");
    } else if (count < prev.count) {
      playChessSound("capture");
    } else {
      playChessSound("move");
    }
  }, [chess, fen, soundOn, timeoutWinner, gameResult]);

  const outcome = useMemo(() => {
    if (gameResult) {
      if (gameResult.includes("1-0")) {
        return {
          kind: "checkmate" as const,
          label: "1-0",
          sub: gameResult.includes("Resign") ? "Resignation" : "Win",
          winner: "w" as const,
        };
      }
      if (gameResult.includes("0-1")) {
        return {
          kind: "checkmate" as const,
          label: "0-1",
          sub: gameResult.includes("Resign") ? "Resignation" : "Win",
          winner: "b" as const,
        };
      }
      return {
        kind: "draw" as const,
        label: "1/2-1/2",
        sub: "Draw",
        winner: null,
      };
    }
    if (timeoutWinner) {
      return {
        kind: "checkmate" as const,
        label: timeoutWinner === "w" ? "1-0" : "0-1",
        sub: "Time",
        winner: timeoutWinner,
  gameResult,
  moveBadge,
      };
    }
    if (chess.isCheckmate()) {
      const winner: "w" | "b" = chess.turn() === "w" ? "b" : "w";
      return {
        kind: "checkmate" as const,
        label: winner === "w" ? "1-0" : "0-1",
        sub: "Checkmate",
        winner,
      };
    }
    if (chess.isDraw()) {
      const sub = chess.isStalemate()
        ? "Stalemate"
        : chess.isThreefoldRepetition()
        ? "Repetition"
        : chess.isInsufficientMaterial()
        ? "Insufficient"
        : "50-move";
      return {
        kind: "draw" as const,
        label: "1/2-1/2",
        sub,
        winner: null,
      };
    }
    return null;
  }, [chess, timeoutWinner, gameResult]);

  const canMovePiece = (sq: Square) => {
    if (!interactive || !onMove || outcome) return false;
    const p = chess.get(sq);
    if (!p || p.color !== chess.turn()) return false;
    if (allowedTurn && p.color !== allowedTurn) return false;
    return true;
  };

  const isPromotionMove = (from: Square, to: Square) => {
    const p = chess.get(from);
    if (!p || p.type !== "p") return false;
    return (p.color === "w" && to[1] === "8") || (p.color === "b" && to[1] === "1");
  };

  const commitMove = (from: Square, to: Square, promo?: PromotionPiece) => {
    if (!onMove || outcome) return false;
    const legal = chess.moves({ square: from, verbose: true }).some((m) => m.to === to);
    if (!legal) return false;
    if (!promo && isPromotionMove(from, to)) {
      if (autoQueen) {
        const ok = onMove(from, to, "q");
        setSelected(null);
        return ok;
      }
      setPendingPromo({ from, to });
      setSelected(null);
      return false;
    }
    const ok = onMove(from, to, promo);
    setSelected(null);
    return ok;
  };

  const squareStyles = useMemo(() => {
    const styles: Record<string, React.CSSProperties> = {};

    if (lastMove) {
      styles[lastMove.from] = { backgroundColor: "rgba(246, 246, 105, 0.45)" };
      styles[lastMove.to] = { backgroundColor: "rgba(246, 246, 105, 0.45)" };
    }

    const board = chess.board();
    for (const row of board) {
      for (const cell of row) {
        if (!cell || cell.type !== "k") continue;
        if (outcome?.kind === "checkmate" && outcome.winner && cell.color !== outcome.winner) {
          styles[cell.square] = {
            background: "radial-gradient(circle, rgba(220,38,38,0.95) 0%, rgba(127,29,29,0.55) 75%)",
          };
        } else if (outcome?.kind === "draw") {
          styles[cell.square] = {
            background: "radial-gradient(circle, rgba(161,161,170,0.75) 0%, rgba(63,63,70,0.35) 75%)",
          };
        } else if (chess.inCheck() && cell.color === chess.turn()) {
          styles[cell.square] = {
            background: "radial-gradient(circle, rgba(239,68,68,0.85) 0%, rgba(239,68,68,0.2) 70%)",
          };
        }
      }
    }

    if (selected) {
      styles[selected] = { backgroundColor: "rgba(246, 246, 105, 0.6)" };
      const legalMoves = chess.moves({ square: selected, verbose: true });
      for (const m of legalMoves) {
        const isCapture = Boolean(m.captured || m.flags.includes("e"));
        styles[m.to] = isCapture
          ? {
              background:
                "radial-gradient(circle, transparent 56%, rgba(0, 0, 0, 0.28) 60%, rgba(0, 0, 0, 0.28) 72%, transparent 75%)",
            }
          : {
              background: "radial-gradient(circle, rgba(0, 0, 0, 0.24) 22%, transparent 25%)",
            };
      }
    }

    return styles;
  }, [chess, selected, lastMove, outcome]);

  return (
    <motion.div
      className="relative w-full max-w-[440px] select-none rounded-lg overflow-hidden border border-zinc-800 shadow-xl"
      animate={outcome?.kind === "checkmate" ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
      transition={{ duration: 0.45 }}
    >
      <div className="relative w-full" data-piece-set={pieceSet}>
      {moveBadge && moveBadge.square && moveBadge.symbol && (() => {
        const fileIdx = moveBadge.square.charCodeAt(0) - 97;
        const rankIdx = parseInt(moveBadge.square[1], 10) - 1;
        if (fileIdx < 0 || fileIdx > 7 || rankIdx < 0 || rankIdx > 7) return null;
        const col = orientation === "black" ? 7 - fileIdx : fileIdx;
        const row = orientation === "black" ? rankIdx : 7 - rankIdx;
        return (
          <div
            data-rooklyn-badge="true"
            title={moveBadge.label ?? ""}
            style={{
              position: "absolute",
              left: `${(col + 1) * 12.5}%`,
              top: `${row * 12.5}%`,
              transform: "translate(-68%, -20%)",
              backgroundColor: moveBadge.color ?? "#81b64c",
              zIndex: 30,
            }}
            className="pointer-events-none flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#09090b] text-[11px] font-bold leading-none text-white shadow-md"
          >
            {moveBadge.symbol}
          </div>
        );
      })()}
      <Chessboard
        customPieces={useMemo(() => buildCustomPieces(pieceSet), [pieceSet])}
        options={{
          position: fen,
          boardOrientation: orientation,
          showNotation: true,
          darkSquareNotationStyle: { color: theme?.light ?? '#f0f0f0', opacity: 0.9, fontWeight: 700, fontSize: '11px' },
          lightSquareNotationStyle: { color: theme?.dark ?? '#262626', opacity: 0.9, fontWeight: 700, fontSize: '11px' },
          allowDragging: interactive && Boolean(onMove) && !outcome,
          lightSquareStyle: { backgroundColor: theme?.light ?? "#f0f0f0" },
          darkSquareStyle: { backgroundColor: theme?.dark ?? "#262626" },
          squareStyles,
          arrows,
          onSquareClick: ({ square }) => {
            if (!interactive || !onMove || outcome) return;
            const sq = square as Square;
            if (selected) {
              if (selected === sq) {
                setSelected(null);
                return;
              }
              if (commitMove(selected, sq)) return;
            }
            setSelected(canMovePiece(sq) ? sq : null);
          },
          onPieceDrag: ({ square }) => {
            if (!square) return;
            const sq = square as Square;
            setSelected(canMovePiece(sq) ? sq : null);
          },
          onPieceDrop: ({ sourceSquare, targetSquare }) => {
            if (!sourceSquare || !targetSquare) {
              setSelected(null);
              return false;
            }
            return commitMove(sourceSquare as Square, targetSquare as Square);
          },
        }}
      />
      {moveBadge &&
        (() => {
          const pos = badgeCoords(moveBadge.square, orientation);
          const meta = BADGE_STYLE[moveBadge.label] ?? BADGE_STYLE.Good;
          if (!pos) return null;
          return (
            <span
              key={`${moveBadge.square}-${moveBadge.label}`}
              title={moveBadge.label}
              className="rk-move-badge pointer-events-none absolute z-20 flex h-6 w-6 -translate-x-[72%] -translate-y-[18%] items-center justify-center rounded-full text-[11px] font-extrabold shadow-md ring-2 ring-[#09090b]"
              style={{
                left: `${pos.leftPct}%`,
                top: `${pos.topPct}%`,
                backgroundColor: meta.bg,
                color: meta.fg,
              }}
            >
              {meta.glyph}
            </span>
          );
        })()}
    </div>

      <AnimatePresence>
        {outcome && (
          <motion.div
            key={outcome.sub}
            initial={{ opacity: 0, scale: 0.72, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ type: "spring", stiffness: 320, damping: 22 }}
            className="pointer-events-none absolute inset-0 flex items-center justify-center z-30"
          >
            <div
              className={`rounded-xl border px-6 py-4 text-center shadow-2xl backdrop-blur-sm ${
                outcome.kind === "checkmate"
                  ? "border-red-500/70 bg-zinc-950/90 text-white"
                  : "border-zinc-500/70 bg-zinc-900/90 text-zinc-100"
              }`}
            >
              <div className="text-2xl font-bold font-mono">{outcome.label}</div>
              <div className="text-xs uppercase tracking-widest text-zinc-300 mt-0.5">
                {outcome.sub}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {pendingPromo && (
        <div className="absolute inset-0 bg-black/55 flex items-center justify-center z-20">
          <div className="flex gap-2 rounded-lg border border-zinc-700 bg-zinc-900 p-2">
            {(
              [
                ["q", "Q"],
                ["r", "R"],
                ["b", "B"],
                ["n", "N"],
              ] as const
            ).map(([code, label]) => (
              <button
                key={code}
                onClick={() => {
                  const { from, to } = pendingPromo;
                  setPendingPromo(null);
                  commitMove(from, to, code);
                }}
                className="w-11 h-11 rounded bg-zinc-800 hover:bg-zinc-700 text-base font-semibold"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}