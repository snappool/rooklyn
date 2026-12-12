import type { ImportedGameRecord } from "./types";

const headers = () => ({
  "User-Agent": `Rooklyn/1.0 (contact: ${process.env.ROOKLYN_CONTACT_EMAIL ?? "admin@localhost"})`,
});

interface ChessComSide {
  username?: string;
  result?: string;
  "@id"?: string;
}

interface ChessComGame {
  url?: string;
  pgn?: string;
  rules?: string;
  time_control?: string;
  end_time?: number;
  white?: ChessComSide;
  black?: ChessComSide;
}

function isHumanPvP(g: ChessComGame): boolean {
  if (typeof g.pgn !== "string") return false;
  if (g.rules && g.rules !== "chess") return false;

  const whiteName = g.white?.username?.trim() ?? "";
  const blackName = g.black?.username?.trim() ?? "";
  if (!whiteName || !blackName) return false;
  if (!g.white?.["@id"] || !g.black?.["@id"]) return false;

  // Exclude coach / bot accounts and PGNs tagged as computer/coach games
  const botPattern = /(^|[-_])(bot|coach)([-_]|$)|-bot$|coach$/i;
  if (botPattern.test(whiteName) || botPattern.test(blackName)) return false;
  if (/^\[(Event|White|Black)\s+"[^"]*\b(Coach|Computer|Bot)\b[^"]*"\]/im.test(g.pgn)) {
    return false;
  }

  return true;
}

export async function fetchChessComPvPGames(
  username: string,
  max = 25
): Promise<ImportedGameRecord[]> {
  const userSlug = encodeURIComponent(username.trim().toLowerCase());
  const archivesRes = await fetch(
    `https://api.chess.com/pub/player/${userSlug}/games/archives`,
    { headers: headers(), next: { revalidate: 300 } }
  );
  if (!archivesRes.ok) throw new Error(`Chess.com API returned ${archivesRes.status}`);

  const archivesData = (await archivesRes.json()) as { archives?: string[] };
  const archiveUrls = [...(archivesData.archives ?? [])].reverse();

  const results: ImportedGameRecord[] = [];

  for (const archiveUrl of archiveUrls) {
    if (results.length >= max) break;
    const monthRes = await fetch(archiveUrl, { headers: headers(), next: { revalidate: 300 } });
    if (!monthRes.ok) continue;
    const monthData = (await monthRes.json()) as { games?: ChessComGame[] };
    const monthGames = [...(monthData.games ?? [])].reverse();

    for (const g of monthGames) {
      if (!isHumanPvP(g)) continue;
      const white = g.white ?? {};
      const black = g.black ?? {};
      const result =
        white.result === "win"
          ? "1-0"
          : black.result === "win"
          ? "0-1"
          : "1/2-1/2";

      results.push({
        platform: "CHESSCOM",
        externalId: String(g.url ?? ""),
        white: white.username ?? "White",
        black: black.username ?? "Black",
        result,
        timeControl: typeof g.time_control === "string" ? g.time_control : undefined,
        pgn: g.pgn as string,
        playedAt: typeof g.end_time === "number" ? new Date(g.end_time * 1000) : undefined,
      });

      if (results.length >= max) break;
    }
  }

  return results;
}