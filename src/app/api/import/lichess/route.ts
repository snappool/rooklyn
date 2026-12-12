import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { fetchLichessGames } from "@/lib/importers/lichess";

const QuerySchema = z.object({
  username: z.string().min(1).max(60),
  max: z.coerce.number().int().min(1).max(100).default(25),
});

export async function GET(req: NextRequest) {
  const parsed = QuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const games = await fetchLichessGames(parsed.data.username, parsed.data.max);
  return NextResponse.json({ games });
}
