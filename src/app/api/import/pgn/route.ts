import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { parsePgnBatch } from "@/lib/importers/pgn";

const BodySchema = z.object({ pgn: z.string().min(1) });

export async function POST(req: NextRequest) {
  const parsed = BodySchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  return NextResponse.json(parsePgnBatch(parsed.data.pgn));
}
