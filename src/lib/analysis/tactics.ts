import { Chess, type Square } from "chess.js";

const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function materialDiff(chess: Chess, color: "w" | "b"): number {
  let score = 0;
  for (const row of chess.board()) {
    for (const sq of row) {
      if (!sq) continue;
      const v = VALUE[sq.type] ?? 0;
      score += sq.color === color ? v : -v;
    }
  }
  return score;
}

function isRealSacrifice(after: Chess, mover: "w" | "b", movedTo: Square, movedType: string): boolean {
  const movedValue = VALUE[movedType] ?? 0;
  // Pawns alone aren't flagged as piece sacrifices here
  if (movedValue < 3) return false;

  const opp = mover === "w" ? "b" : "w";
  const oppMoves = after.moves({ verbose: true });
  const capturesOnTarget = oppMoves.filter((m) => m.to === movedTo);

  if (capturesOnTarget.length === 0) return false;

  // Check if opponent has a cheaper attacker OR if the square is completely undefended
  const hasCheaperAttacker = capturesOnTarget.some((m) => (VALUE[m.piece] ?? 0) < movedValue);
  if (hasCheaperAttacker) return true;

  // Test if opponent captures it and we have no legal recapture on the same square
  const test = new Chess(after.fen());
  const cap = test.move(capturesOnTarget[0]);
  if (!cap) return false;

  const canRecapture = test.moves({ verbose: true }).some((m) => m.to === movedTo);
  return !canRecapture;
}

export function detectTacticalFlags(params: {
  fenBefore: string;
  uci: string;
  bestCp: number;
  secondBestCp: number | null;
  moverAfterCp: number;
}): { isOnlyGoodMove: boolean; isSoundSacrifice: boolean } {
  const isOnlyGoodMove =
    params.secondBestCp !== null && params.bestCp - params.secondBestCp >= 150;

  const before = new Chess(params.fenBefore);
  const mover = before.turn();
  const matBefore = materialDiff(before, mover);

  const moved = before.move({
    from: params.uci.slice(0, 2),
    to: params.uci.slice(2, 4),
    promotion: params.uci[4],
  });

  if (!moved) {
    return { isOnlyGoodMove, isSoundSacrifice: false };
  }

  const matAfter = materialDiff(before, mover);

  const soundEval = params.moverAfterCp >= 100;
  const sacrificed =
    matAfter <= matBefore - 2 ||
    isRealSacrifice(before, mover, moved.to, moved.piece);

  return {
    isOnlyGoodMove,
    isSoundSacrifice: soundEval && sacrificed,
  };
}