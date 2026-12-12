import { Chess } from "chess.js";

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
  const matAfter = moved ? materialDiff(before, mover) : matBefore;

  const isSoundSacrifice =
    Boolean(moved) &&
    matAfter <= matBefore &&
    params.moverAfterCp >= 100 &&
    !moved?.captured;

  return { isOnlyGoodMove, isSoundSacrifice };
}