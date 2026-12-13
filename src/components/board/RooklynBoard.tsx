"use client";

import { useEffect, useMemo, useState } from "react";
import { Chess, type Square } from "chess.js";
import { Chessboard } from "react-chessboard";
import { AnimatePresence, motion } from "framer-motion";
import {
  BOARD_THEMES,
  DEFAULT_PREFS,
  PREFS_EVENT,
  readPrefs,
  type BoardThemeKey,
} from "@/lib/prefs/store";

type Arrow = { startSquare: string; endSquare: string; color: string };
type PromotionPiece = "q" | "r" | "b" | "n";

export function RooklynBoard({
  fen,
  onMove,
  orientation = "white",
  arrows = [],
  lastMove,
  interactive = true,
  allowedTurn,
  timeoutWinner,
}: {
  fen: string;
  onMove?: (from: Square, to: Square, promotion?: PromotionPiece) => boolean;
  orientation?: "white" | "black";
  arrows?: Arrow[];
  lastMove?: { from: string; to: string } | null;
  interactive?: boolean;
  allowedTurn?: "w" | "b";
  timeoutWinner?: "w" | "b" | null;
}) {
  const [selected, setSelected] = useState<Square | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{ from: Square; to: Square } | null>(null);
  const [themeKey, setThemeKey] = useState<BoardThemeKey>(DEFAULT_PREFS.theme);
  const [autoQueen, setAutoQueen] = useState<boolean>(DEFAULT_PREFS.autoQueen);

  useEffect(() => {
    const sync = () => {
      const p = readPrefs();
      setThemeKey(p.theme);
      setAutoQueen(p.autoQueen);
    };
    sync();
    window.addEventListener(PREFS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PREFS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const theme = BOARD_THEMES[themeKey];
  const chess = useMemo(() => new Chess(fen), [fen]);

  const outcome = useMemo(() => {
    if (timeoutWinner) {
      return {
        kind: "checkmate" as const,
        label: timeoutWinner === "w" ? "1-0" : "0-1",
        sub: "Time",
        winner: timeoutWinner,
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
  }, [chess, timeoutWinner]);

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
      <Chessboard
        options={{
          position: fen,
          boardOrientation: orientation,
          allowDragging: interactive && Boolean(onMove) && !outcome,
          lightSquareStyle: { backgroundColor: theme.light },
          darkSquareStyle: { backgroundColor: theme.dark },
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