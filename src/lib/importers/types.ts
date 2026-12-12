export interface ImportedGameRecord {
  platform: "CHESSCOM" | "LICHESS" | "PGN_UPLOAD";
  externalId?: string;
  white: string;
  black: string;
  result: string;
  timeControl?: string;
  eco?: string;
  opening?: string;
  pgn: string;
  initialFen?: string;
  playedAt?: Date;
}
