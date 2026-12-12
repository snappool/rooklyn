import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const MoveSchema = z.object({
  ply: z.number().int().min(1),
  san: z.string().min(1),
  uci: z.string().min(4),
  fenAfter: z.string().min(1),
  evalCp: z.number().int().nullable(),
  mateIn: z.number().int().nullable(),
  classification: z.enum([
    "BRILLIANT",
    "GREAT",
    "BEST",
    "EXCELLENT",
    "GOOD",
    "BOOK",
    "INACCURACY",
    "MISTAKE",
    "MISS",
    "BLUNDER",
  ]),
  bestUci: z.string().optional(),
  depth: z.number().int().min(1).default(10),
});

const BodySchema = z.object({
  userId: z.string().min(1),
  platform: z.enum(["ROOKLYN", "CHESSCOM", "LICHESS", "PGN_UPLOAD"]).default("PGN_UPLOAD"),
  white: z.string().min(1).default("White"),
  black: z.string().min(1).default("Black"),
  result: z.string().min(1).default("*"),
  pgn: z.string().min(1),
  source: z.enum(["local-stockfish", "cloud-lichess"]).default("local-stockfish"),
  depth: z.number().int().min(1),
  whiteAccuracy: z.number().min(0).max(100),
  blackAccuracy: z.number().min(0).max(100),
  moves: z.array(MoveSchema).min(1),
});

export async function POST(req: NextRequest) {
  const parsed = BodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const d = parsed.data;

  const game = await prisma.$transaction(async (tx) => {
    const created = await tx.game.create({
      data: {
        userId: d.userId,
        platform: d.platform,
        white: d.white,
        black: d.black,
        result: d.result,
        pgn: d.pgn,
        analysis: {
          create: {
            source: d.source,
            depth: d.depth,
            whiteAccuracy: d.whiteAccuracy,
            blackAccuracy: d.blackAccuracy,
          },
        },
      },
    });

    for (const m of d.moves) {
      await tx.gameMove.create({
        data: {
          gameId: created.id,
          ply: m.ply,
          san: m.san,
          uci: m.uci,
          fenAfter: m.fenAfter,
          evalCp: m.evalCp,
          mateIn: m.mateIn,
          classification: m.classification,
          ...(m.bestUci
            ? {
                variations: {
                  create: {
                    multiPv: 1,
                    depth: m.depth,
                    evalCp: m.evalCp,
                    mateIn: m.mateIn,
                    pvUci: m.bestUci,
                  },
                },
              }
            : {}),
        },
      });
    }

    return created;
  });

  return NextResponse.json({ gameId: game.id }, { status: 201 });
}