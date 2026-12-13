export interface BookCandidate {
  san: string;
  eco: string;
  name: string;
  white: number;
  draws: number;
  black: number;
}

export const OPENING_BOOK: Record<string, { eco: string; name: string; moves: BookCandidate[] }> = {
  "": {
    eco: "Start",
    name: "Starting Position",
    moves: [
      { san: "e4", eco: "B00", name: "King's Pawn", white: 38, draws: 30, black: 32 },
      { san: "d4", eco: "A40", name: "Queen's Pawn", white: 39, draws: 32, black: 29 },
      { san: "c4", eco: "A10", name: "English Opening", white: 39, draws: 33, black: 28 },
      { san: "Nf3", eco: "A04", name: "Reti Opening", white: 38, draws: 35, black: 27 },
    ],
  },
  e4: {
    eco: "B00",
    name: "King's Pawn Opening",
    moves: [
      { san: "c5", eco: "B20", name: "Sicilian Defense", white: 36, draws: 31, black: 33 },
      { san: "e5", eco: "C20", name: "Open Game", white: 38, draws: 32, black: 30 },
      { san: "e6", eco: "C00", name: "French Defense", white: 39, draws: 30, black: 31 },
      { san: "c6", eco: "B10", name: "Caro-Kann Defense", white: 38, draws: 32, black: 30 },
      { san: "d5", eco: "B01", name: "Scandinavian Defense", white: 44, draws: 25, black: 31 },
    ],
  },
  "e4 e5": {
    eco: "C20",
    name: "Open Game",
    moves: [
      { san: "Nf3", eco: "C40", name: "King's Knight Opening", white: 39, draws: 32, black: 29 },
      { san: "Nc3", eco: "C25", name: "Vienna Game", white: 40, draws: 28, black: 32 },
      { san: "Bc4", eco: "C23", name: "Bishop's Opening", white: 39, draws: 30, black: 31 },
    ],
  },
  "e4 e5 Nf3": {
    eco: "C40",
    name: "King's Knight Opening",
    moves: [
      { san: "Nc6", eco: "C44", name: "King's Knight Game", white: 39, draws: 33, black: 28 },
      { san: "Nf6", eco: "C42", name: "Petrov Defense", white: 36, draws: 41, black: 23 },
    ],
  },
  "e4 e5 Nf3 Nc6": {
    eco: "C44",
    name: "King's Knight Game",
    moves: [
      { san: "Bb5", eco: "C60", name: "Ruy Lopez", white: 40, draws: 34, black: 26 },
      { san: "Bc4", eco: "C50", name: "Italian Game", white: 39, draws: 31, black: 30 },
      { san: "d4", eco: "C44", name: "Scotch Game", white: 39, draws: 31, black: 30 },
    ],
  },
  "e4 c5": {
    eco: "B20",
    name: "Sicilian Defense",
    moves: [
      { san: "Nf3", eco: "B27", name: "Open Sicilian", white: 37, draws: 31, black: 32 },
      { san: "Nc3", eco: "B23", name: "Closed Sicilian", white: 38, draws: 29, black: 33 },
      { san: "c3", eco: "B22", name: "Alapin Sicilian", white: 39, draws: 30, black: 31 },
    ],
  },
  d4: {
    eco: "A40",
    name: "Queen's Pawn Opening",
    moves: [
      { san: "Nf6", eco: "A45", name: "Indian Defense", white: 38, draws: 33, black: 29 },
      { san: "d5", eco: "D00", name: "Closed Game", white: 39, draws: 33, black: 28 },
    ],
  },
  "d4 d5": {
    eco: "D00",
    name: "Closed Game",
    moves: [
      { san: "c4", eco: "D06", name: "Queen's Gambit", white: 40, draws: 34, black: 26 },
      { san: "Bf4", eco: "D02", name: "London System", white: 39, draws: 31, black: 30 },
    ],
  },
};