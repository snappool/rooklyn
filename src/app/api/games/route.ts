import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const CreateGameSchema = z.object({
  userId: z.string().min(1),
  platform: z.enum(["ROOKLYN", "CHESSCOM", "LICHESS", "PGN_UPLOAD"]),
  externalId: z.string().optional(),
  white: z.string().min(1),
  black: z.string().min(1),
  result: z.string().min(1),
  timeControl: z.string().optional(),
  eco: z.string().optional(),
  opening: z.string().optional(),
  pgn: z.string().min(1),
  initialFen: z.string().optional(),
  collectionId: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const userId = sp.get("userId");
  if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

  const platform = sp.get("platform") as "ROOKLYN" | "CHESSCOM" | "LICHESS" | "PGN_UPLOAD" | null;
  const opponent = sp.get("opponent")?.trim();
  const opening = sp.get("opening")?.trim();
  const result = sp.get("result")?.trim();
  const timeControl = sp.get("timeControl")?.trim();
  const collectionId = sp.get("collectionId")?.trim();

  const games = await prisma.game.findMany({
    where: {
      userId,
      ...(platform ? { platform } : {}),
      ...(result ? { result } : {}),
      ...(timeControl ? { timeControl } : {}),
      ...(collectionId ? { collectionId } : {}),
      ...(opening
        ? {
            OR: [
              { opening: { contains: opening, mode: "insensitive" } },
              { eco: { contains: opening, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(opponent
        ? {
            OR: [
              { white: { contains: opponent, mode: "insensitive" } },
              { black: { contains: opponent, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  if (sp.get("format") === "pgn") {
    const body = games.map((g) => g.pgn.trim()).join("\n\n");
    return new NextResponse(body, {
      headers: {
        "Content-Type": "application/x-chess-pgn; charset=utf-8",
        "Content-Disposition": 'attachment; filename="rooklyn-games.pgn"',
      },
    });
  }

  return NextResponse.json({ games });
}

export async function POST(req: NextRequest) {
  const parsed = CreateGameSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const game = await prisma.game.create({ data: parsed.data });
  return NextResponse.json({ game }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const parsed = z
    .object({ userId: z.string().min(1), ids: z.array(z.string().min(1)).min(1) })
    .safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const deleted = await prisma.game.deleteMany({
    where: { userId: parsed.data.userId, id: { in: parsed.data.ids } },
  });
  return NextResponse.json({ deletedCount: deleted.count });
}
