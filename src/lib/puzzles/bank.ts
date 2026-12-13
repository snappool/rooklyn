import { Chess, type Square } from "chess.js";

export interface PuzzleItem {
  level: number;
  rating: number;
  theme: string;
  fen: string;
  /** Alternating UCI moves: [playerMove1, opponentReply1, playerMove2, ...] */
  line: string[];
}

interface RawPuzzle {
  rating: number;
  theme: string;
  fen: string;
  line: string[];
}

const RAW_PUZZLES: RawPuzzle[] = [
  {
    rating: 650,
    theme: "Back-Rank",
    fen: "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1",
    line: ["d1d8"],
  },
  {
    rating: 700,
    theme: "Mate in 1",
    fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4",
    line: ["h5f7"],
  },
  {
    rating: 760,
    theme: "Hanging Piece",
    fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
    line: ["f1b5"],
  },
  {
    rating: 820,
    theme: "Royal Fork",
    fen: "4k3/8/8/3q4/8/4N3/8/4K3 w - - 0 1",
    line: ["e3d5"],
  },
  {
    rating: 880,
    theme: "Arabian Mate",
    fen: "7k/5N2/6R1/8/8/8/8/6K1 w - - 0 1",
    line: ["g6h6"],
  },
  {
    rating: 940,
    theme: "Skewer",
    fen: "4k3/8/8/8/8/8/4q3/R3K3 w - - 0 1",
    line: ["e1e2"],
  },
  {
    rating: 980,
    theme: "Smothered Mate",
    fen: "6rk/5Npp/8/8/8/8/8/6K1 w - - 0 1",
    line: ["f7h6"],
  },
  {
    rating: 1040,
    theme: "Pin Win",
    fen: "4k3/4r3/8/8/8/8/4R3/4K3 w - - 0 1",
    line: ["e2e7"],
  },
  {
    rating: 1100,
    theme: "Back-Rank (2 moves)",
    fen: "3r2k1/5ppp/8/8/8/8/5PPP/3RR1K1 w - - 0 1",
    line: ["d1d8", "d8d8"],
  },
  {
    rating: 1160,
    theme: "Deflection",
    fen: "r4rk1/5ppp/8/8/8/2B5/5PPP/3RR1K1 w - - 0 1",
    line: ["d1d8", "f8d8"],
  },
  {
    rating: 1220,
    theme: "Battery Mate",
    fen: "r1b2rk1/pp3ppp/2n5/3q4/3P4/3B4/PP3PPP/R2Q1RK1 w - - 0 1",
    line: ["d3h7", "g8h7"],
  },
  {
    rating: 1280,
    theme: "Family Fork",
    fen: "r3k2r/ppp2ppp/2n5/3q4/3P4/2N5/PPP2PPP/R2QK2R w KQkq - 0 1",
    line: ["c3d5"],
  },
  {
    rating: 1340,
    theme: "Greek Gift",
    fen: "rnbq1rk1/ppp2ppp/4pn2/3p4/1bPP4/2NBPN2/PP3PPP/R1BQK2R w KQ - 2 6",
    line: ["d3h7", "g8h7"],
  },
  {
    rating: 1400,
    theme: "Discovered Check",
    fen: "4k3/4r3/8/8/1B6/8/4R3/4K3 w - - 0 1",
    line: ["b4e7"],
  },
  {
    rating: 1460,
    theme: "Overloaded Rook",
    fen: "2r3k1/5ppp/8/8/8/8/1Q3PPP/3R2K1 w - - 0 1",
    line: ["d1d8", "c8d8"],
  },
  {
    rating: 1520,
    theme: "Promotion Check",
    fen: "3k4/4P3/3K4/8/8/8/8/8 w - - 0 1",
    line: ["e7e8q", "d8e8"],
  },
  {
    rating: 1600,
    theme: "Clearance",
    fen: "5rk1/5ppp/8/8/3Q4/8/5PPP/4R1K1 w - - 0 1",
    line: ["e1e8", "f8e8"],
  },
  {
    rating: 1680,
    theme: "Endgame Zugzwang",
    fen: "8/8/8/3k4/8/3K4/3P4/8 w - - 0 1",
    line: ["d3e3", "d5e5", "d2d4"],
  },
  {
    rating: 1760,
    theme: "Bridge Build",
    fen: "3K4/3P1k2/8/8/8/8/4r3/3R4 w - - 0 1",
    line: ["d1d4", "e2e1", "d8c7"],
  },
  {
    rating: 1840,
    theme: "Rook Cut-Off",
    fen: "8/4k3/8/4P3/4K3/8/8/2R5 w - - 0 1",
    line: ["c1c6", "e7d7", "e4d5"],
  },
];

function validateLine(fen: string, line: string[]): boolean {
  try {
    const c = new Chess(fen);
    if (c.isGameOver()) return false;
    for (const uci of line) {
      const m = c.move({
        from: uci.slice(0, 2) as Square,
        to: uci.slice(2, 4) as Square,
        promotion: (uci[4] as "q" | "r" | "b" | "n" | undefined) ?? undefined,
      });
      if (!m) return false;
    }
    return line.length > 0;
  } catch {
    return false;
  }
}

export const PUZZLE_BANK: PuzzleItem[] = RAW_PUZZLES.filter((p) =>
  validateLine(p.fen, p.line)
)
  .sort((a, b) => a.rating - b.rating)
  .map((p, idx) => ({
    level: idx + 1,
    rating: p.rating,
    theme: p.theme,
    fen: p.fen,
    line: p.line,
  }));