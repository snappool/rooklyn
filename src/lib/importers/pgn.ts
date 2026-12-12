import { Chess } from "chess.js";
import type { ImportedGameRecord } from "./types";

export function parsePgnBatch(raw: string): {
  games: ImportedGameRecord[];
  errors: string[];
} {
  const chunks = raw
    .replace(/\r\n/g, "\n")
    .split(/\n(?=\[Event\s)/)
    .map((c) => c.trim())
    .filter(Boolean);

  const games: ImportedGameRecord[] = [];
  const errors: string[] = [];

  chunks.forEach((pgn, idx) => {
    try {
      const chess = new Chess();
      chess.loadPgn(pgn);
      const h = chess.getHeaders();
      games.push({
        platform: "PGN_UPLOAD",
        white: h.White ?? "White",
        black: h.Black ?? "Black",
        result: h.Result ?? "*",
        timeControl: h.TimeControl,
        eco: h.ECO,
        opening: h.Opening,
        initialFen: h.FEN,
        pgn,
      });
    } catch (err) {
      errors.push(`Game ${idx + 1}: ${err instanceof Error ? err.message : "Invalid PGN"}`);
    }
  });

  return { games, errors };
}
