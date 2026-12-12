import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const fen = req.nextUrl.searchParams.get("fen")?.trim();
  const multiPv = req.nextUrl.searchParams.get("multiPv") ?? "3";
  if (!fen) return NextResponse.json({ error: "fen required" }, { status: 400 });

  const url = `https://lichess.org/api/cloud-eval?fen=${encodeURIComponent(fen)}&multiPv=${encodeURIComponent(multiPv)}`;
  const res = await fetch(url, { next: { revalidate: 3600 } });
  if (res.status === 404) {
    return NextResponse.json({ source: "cloud-lichess", pvs: [] });
  }
  if (!res.ok) {
    return NextResponse.json({ error: `Lichess cloud ${res.status}` }, { status: 502 });
  }
  const data = await res.json();
  return NextResponse.json({ source: "cloud-lichess", ...data });
}