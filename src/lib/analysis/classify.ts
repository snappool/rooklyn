import type { MoveClass } from "@prisma/client";

export function classifyMove(params: {
  isBook: boolean;
  isEngineBest: boolean;
  evalLossCp: number;
  wasWinningMissed: boolean;
  isOnlyGoodMove: boolean;
  isSoundSacrifice: boolean;
}): MoveClass {
  if (params.isBook) return "BOOK";
  if (params.isEngineBest && params.isSoundSacrifice && params.evalLossCp <= 15) return "BRILLIANT";
  if (params.isEngineBest && params.isOnlyGoodMove) return "GREAT";
  if (params.isEngineBest || params.evalLossCp <= 10) return "BEST";
  if (params.evalLossCp <= 25) return "EXCELLENT";
  if (params.evalLossCp <= 50) return "GOOD";
  if (params.wasWinningMissed && params.evalLossCp >= 150) return "MISS";
  if (params.evalLossCp <= 100) return "INACCURACY";
  if (params.evalLossCp <= 220) return "MISTAKE";
  return "BLUNDER";
}

export function cpLossToAccuracy(meanCpLoss: number): number {
  const raw = 103.1668 * Math.exp(-0.04354 * Math.max(0, meanCpLoss)) - 3.1669;
  return Math.round(Math.min(100, Math.max(0, raw)) * 10) / 10;
}
