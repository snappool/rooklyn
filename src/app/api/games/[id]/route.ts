import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const game = await prisma.game.findUnique({
      where: { id },
      include: { analysis: true },
    });
    if (!game) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ game });
  } catch {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}