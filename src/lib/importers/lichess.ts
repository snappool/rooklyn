import type { ImportedGameRecord } from "./types";

interface LichessPlayer {
  aiLevel?: number;
  user?: {
    name?: string;
    title?: string;
  };
}

interface LichessGame {
  id?: string;
  variant?: string;
  pgn?: string;
  winner?: "white" | "black";
  speed?: string;
  createdAt?: number;
  opening?: { eco?: string; name?: string };
  players?: {
    white?: LichessPlayer;
    black?: LichessPlayer;
  };
}

function isHumanPvP(g: LichessGame): boolean {
  if (typeof g.pgn !== "string") return false;
  if (g.variant && g.variant !== "standard") return false;

  const white = g.players?.white;
  const black = g.players?.black;
  if (!white || !black) return false;
  if (typeof white.aiLevel === "number" || typeof black.aiLevel === "number") return false;
  if (white.user?.title === "BOT" || black.user?.title === "BOT") return false;
  if (!white.user?.name || !black.user?.name) return false;

  return true;
}

export async function fetchLichessGames(
  username: string,
  max = 25,
  token?: string
): Promise<ImportedGameRecord[]> {
  // Over-fetch slightly so filtering out AI/BOT games still returns up to `max` PvP games
  const fetchCount = Math.min(100, Math.max(max * 2, 40));
  const url = `https://lichess.org/api/games/user/${encodeURIComponent(
    username.trim()
  )}?max=${fetchCount}&pgnInJson=true&opening=true&perfType=ultraBullet,bullet,blitz,rapid,classical,correspondence`;

  const res = await fetch(url, {
    headers: {
      Accept: "application/x-ndjson",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) throw new Error(`Lichess API returned ${res.status}`);

  const text = await res.text();
  return text
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as LichessGame)
    .filter(isHumanPvP)
    .slice(0, max)
    .map((g) => ({
      platform: "LICHESS",
      externalId: g.id,
      white: g.players?.white?.user?.name ?? "White",
      black: g.players?.black?.user?.name ?? "Black",
      result: g.winner === "white" ? "1-0" : g.winner === "black" ? "0-1" : "1/2-1/2",
      timeControl: g.speed,
      eco: g.opening?.eco,
      opening: g.opening?.name,
      pgn: g.pgn as string,
      playedAt: typeof g.createdAt === "number" ? new Date(g.createdAt) : undefined,
    }));
}