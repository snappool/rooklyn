import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { fetchChessComPvPGames } from "@/lib/importers/chesscom";

const QuerySchema = z.object({
  username: z.string().trim().min(1).max(60),
  max: z.coerce.number().int().min(1).max(100).default(25),
});

export async function GET(req: NextRequest) {
  const parsed = QuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid Chess.com username." }, { status: 400 });
  }
  try {
    const games = await fetchChessComPvPGames(parsed.data.username, parsed.data.max);
    return NextResponse.json({ games });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Chess.com import failed" },
      { status: 502 }
    );
  }
}