import { NextRequest, NextResponse } from "next/server";
import { OPENING_BOOK } from "@/lib/openings/book";

export async function GET(req: NextRequest) {
  const line = (req.nextUrl.searchParams.get("line") ?? "").trim();
  const fen = (req.nextUrl.searchParams.get("fen") ?? "").trim();

  const local = OPENING_BOOK[line];
  if (local) {
    return NextResponse.json(local);
  }

  if (fen) {
    try {
      const res = await fetch(
        `https://explorer.lichess.ovh/masters?fen=${encodeURIComponent(fen)}`,
        { next: { revalidate: 3600 } }
      );
      if (res.ok) {
        const d = await res.json();
        const moves = (d.moves ?? []).slice(0, 8).map(
          (m: { san: string; white: number; draws: number; black: number }) => {
            const tot = Math.max(1, m.white + m.draws + m.black);
            return {
              san: m.san,
              eco: d.opening?.eco ?? "",
              name: d.opening?.name ?? "",
              white: Math.round((m.white / tot) * 100),
              draws: Math.round((m.draws / tot) * 100),
              black: Math.round((m.black / tot) * 100),
            };
          }
        );
        return NextResponse.json({
          eco: d.opening?.eco ?? "Book",
          name: d.opening?.name ?? "Transposition",
          moves,
        });
      }
    } catch {
      // fall through to empty book reply
    }
  }

  return NextResponse.json({ eco: "Out", name: "Out of book", moves: [] });
}