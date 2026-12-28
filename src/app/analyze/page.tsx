"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import {
  Area,
  AreaChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EvalBar } from "@/components/analyze/EvalBar";
import { RooklynBoard } from "@/components/board/RooklynBoard";
import { BoardFrame } from "@/components/board/BoardFrame";
import { EvalGraph } from "@/components/analyze/EvalGraph";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { classifyMove, cpLossToAccuracy } from "@/lib/analysis/classify";
import { detectTacticalFlags } from "@/lib/analysis/tactics";
import type { EngineLine } from "@/workers/stockfish.worker";

type AnalysisMode = "quick" | "full" | "deep";
type Platform = "ROOKLYN" | "CHESSCOM" | "LICHESS" | "PGN_UPLOAD";

const MODE_CONFIG: Record<AnalysisMode, { depth: number; multiPv: number; label: string }> = {
  quick: { depth: 10, multiPv: 2, label: "Quick" },
  full: { depth: 14, multiPv: 3, label: "Full" },
  deep: { depth: 20, multiPv: 5, label: "Deep" },
};

const CLASSES = [
  { key: "BRILLIANT", label: "Brilliant", symbol: "!!", color: "text-cyan-400" },
  { key: "GREAT", label: "Great", symbol: "!", color: "text-sky-400" },
  { key: "BEST", label: "Best", symbol: "\u2605", color: "text-emerald-400" },
  { key: "EXCELLENT", label: "Excellent", symbol: "\u2713", color: "text-emerald-300" },
  { key: "GOOD", label: "Good", symbol: "\u00B7", color: "text-lime-300" },
  { key: "BOOK", label: "Book", symbol: "B", color: "text-amber-300" },
  { key: "INACCURACY", label: "Inaccuracy", symbol: "?!", color: "text-yellow-400" },
  { key: "MISTAKE", label: "Mistake", symbol: "?", color: "text-orange-400" },
  { key: "MISS", label: "Miss", symbol: "\u2715", color: "text-rose-400" },
  { key: "BLUNDER", label: "Blunder", symbol: "??", color: "text-red-500" },
] as const;

const CLASS_META: Record<string, { label: string; symbol: string; color: string }> =
  Object.fromEntries(CLASSES.map((c) => [c.key, c]));

interface ImportedSummary {
  platform: Platform;
  white: string;
  black: string;
  result: string;
  pgn: string;
}

interface ReviewedPly {
  ply: number;
  san: string;
  uci: string;
  fenAfter: string;
  evalCp: number;
  mateIn: number | null;
  bestUci: string;
  classification: string;
  cpLoss: number;
}

interface CloudPv {
  moves: string;
  cp?: number;
  mate?: number;
}

function scoreToWhiteCp(evalCp: number | null, mateIn: number | null, turn: "w" | "b"): number {
  const sign = turn === "w" ? 1 : -1;
  if (mateIn !== null) return sign * (mateIn > 0 ? 1000 : -1000);
  return sign * (evalCp ?? 0);
}

export default function AnalyzePage() {
  const [importTab, setImportTab] = useState<"chesscom" | "lichess" | "pgn">("chesscom");
  const [pgnInput, setPgnInput] = useState("");
  const [fenInput, setFenInput] = useState("");
  const [ccUser, setCcUser] = useState("");
  const [liUser, setLiUser] = useState("");
  const [saveUserId, setSaveUserId] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      const raw = window.localStorage.getItem("rooklyn:handles");
      return raw ? (JSON.parse(raw) as { userId?: string }).userId ?? "" : "";
    } catch {
      return "";
    }
  });
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [fetching, setFetching] = useState(false);
  const [importedList, setImportedList] = useState<ImportedSummary[]>([]);
  const [importError, setImportError] = useState<string | null>(null);

  const [gameMeta, setGameMeta] = useState<ImportedSummary | null>(null);
  const [baseFen, setBaseFen] = useState<string | undefined>(undefined);
  const [moves, setMoves] = useState<Array<{ san: string; uci: string; fenAfter: string }>>([]);
  const [ply, setPly] = useState(0);
  const [mode, setMode] = useState<AnalysisMode>("quick");
  const [running, setRunning] = useState(false);
  const [reviewProgress, setReviewProgress] = useState<{ done: number; total: number } | null>(null);
  const [reviewed, setReviewed] = useState<Record<number, ReviewedPly>>({});
  const [lines, setLines] = useState<Record<number, EngineLine>>({});
  const [cloudPvs, setCloudPvs] = useState<CloudPv[]>([]);

  const workerRef = useRef<Worker | null>(null);
  const pendingResolve = useRef<
    ((res: { bestmove: string; top: EngineLine | null; second: EngineLine | null }) => void) | null
  >(null);
  const latestTop = useRef<EngineLine | null>(null);
  const latestSecond = useRef<EngineLine | null>(null);
  const cancelReview = useRef(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("rooklyn:handles");
      if (raw) {
        const parsed = JSON.parse(raw) as { cc?: string; li?: string; userId?: string };
        if (parsed.cc) setCcUser((prev) => prev || parsed.cc || "");
        if (parsed.li) setLiUser((prev) => prev || parsed.li || "");
        if (parsed.userId) setSaveUserId((prev) => prev || parsed.userId || "");
      }
    } catch {
      // ignore
    }

    const params = new URLSearchParams(window.location.search);
    const pgnParam = params.get("pgn");
    const gameId = params.get("gameId");
    if (pgnParam) {
      loadAndAutoReview(pgnParam);
      return;
    }
    if (gameId) {
      fetch(`/api/games/${encodeURIComponent(gameId)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          const g = d?.game;
          if (!g?.pgn) return;
          loadAndAutoReview(g.pgn, {
            platform: g.platform,
            white: g.white,
            black: g.black,
            result: g.result,
            pgn: g.pgn,
          });
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentFen = useMemo(() => {
    if (ply === 0) return new Chess(baseFen).fen();
    return moves[ply - 1]?.fenAfter ?? new Chess(baseFen).fen();
  }, [baseFen, moves, ply]);

  useEffect(() => {
    const worker = new Worker(new URL("../../workers/stockfish.worker.ts", import.meta.url));
    worker.onmessage = (e: MessageEvent<{ type: string; line?: EngineLine; bestmove?: string }>) => {
      if (e.data.type === "info" && e.data.line) {
        const l = e.data.line;
        if (l.multiPv === 1) latestTop.current = l;
        if (l.multiPv === 2) latestSecond.current = l;
        setLines((prev) => ({ ...prev, [l.multiPv]: l }));
      } else if (e.data.type === "bestmove") {
        setRunning(false);
        const resolve = pendingResolve.current;
        pendingResolve.current = null;
        resolve?.({
          bestmove: e.data.bestmove ?? "",
          top: latestTop.current,
          second: latestSecond.current,
        });
      }
    };
    workerRef.current = worker;
    return () => worker.terminate();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowLeft") setPly((p) => Math.max(0, p - 1));
      if (e.key === "ArrowRight") setPly((p) => Math.min(moves.length, p + 1));
      if (e.key === "Home") setPly(0);
      if (e.key === "End") setPly(moves.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moves.length]);

  const evalPositionOnce = useCallback((fen: string, depth: number, multiPv: number) => {
    return new Promise<{ bestmove: string; top: EngineLine | null; second: EngineLine | null }>(
      (resolve) => {
        const w = workerRef.current;
        if (!w) return resolve({ bestmove: "", top: null, second: null });
        latestTop.current = null;
        latestSecond.current = null;
        pendingResolve.current = resolve;
        w.postMessage({ cmd: `setoption name MultiPV value ${multiPv}` });
        w.postMessage({ cmd: `position fen ${fen}` });
        w.postMessage({ cmd: `go depth ${depth}` });
      }
    );
  }, []);

  const runFullReview = useCallback(
    async (
      startFen: string | undefined,
      moveList: Array<{ san: string; uci: string; fenAfter: string }>,
      selectedMode: AnalysisMode
    ) => {
      if (moveList.length === 0) return;
      cancelReview.current = false;
      setReviewed({});
      setSaveStatus(null);
      setRunning(true);
      const cfg = MODE_CONFIG[selectedMode];
      const fens = [new Chess(startFen).fen(), ...moveList.map((m) => m.fenAfter)];
      setReviewProgress({ done: 0, total: moveList.length });

      let prev = await evalPositionOnce(fens[0], cfg.depth, 2);

      for (let i = 0; i < moveList.length; i++) {
        if (cancelReview.current) break;
        const mover: "w" | "b" = fens[i].split(" ")[1] === "w" ? "w" : "b";
        const after = await evalPositionOnce(fens[i + 1], cfg.depth, 2);

        const beforeWhite = scoreToWhiteCp(prev.top?.evalCp ?? 0, prev.top?.mateIn ?? null, mover);
        const oppTurn: "w" | "b" = mover === "w" ? "b" : "w";
        const afterWhite = scoreToWhiteCp(after.top?.evalCp ?? 0, after.top?.mateIn ?? null, oppTurn);
        const moverBefore = mover === "w" ? beforeWhite : -beforeWhite;
        const moverAfter = mover === "w" ? afterWhite : -afterWhite;
        const cpLoss = Math.max(0, moverBefore - moverAfter);
        const isBest = prev.bestmove === moveList[i].uci;

        const secondWhite = prev.second
          ? scoreToWhiteCp(prev.second.evalCp, prev.second.mateIn, mover)
          : null;
        const secondMover =
          secondWhite === null ? null : mover === "w" ? secondWhite : -secondWhite;

        const flags = detectTacticalFlags({
          fenBefore: fens[i],
          uci: moveList[i].uci,
          bestCp: moverBefore,
          secondBestCp: secondMover,
          moverAfterCp: moverAfter,
        });

        const cls = classifyMove({
          isBook: i < 6 && cpLoss <= 15,
          isEngineBest: isBest,
          evalLossCp: cpLoss,
          wasWinningMissed: moverBefore >= 250 && moverAfter < 100,
          isOnlyGoodMove: flags.isOnlyGoodMove,
          isSoundSacrifice: flags.isSoundSacrifice,
        });

        setReviewed((old) => ({
          ...old,
          [i + 1]: {
            ply: i + 1,
            san: moveList[i].san,
            uci: moveList[i].uci,
            fenAfter: moveList[i].fenAfter,
            evalCp: afterWhite,
            mateIn: after.top?.mateIn ?? null,
            bestUci: prev.bestmove,
            classification: cls,
            cpLoss,
          },
        }));
        setReviewProgress({ done: i + 1, total: moveList.length });
        prev = after;
      }

      setRunning(false);
    },
    [evalPositionOnce]
  );

  function stopEngine() {
    cancelReview.current = true;
    workerRef.current?.postMessage({ cmd: "stop" });
    setRunning(false);
  }

  function handleExploreMove(from: Square, to: Square, promotion?: "q" | "r" | "b" | "n") {
    const next = new Chess(currentFen);
    const m = next.move({ from, to, promotion });
    if (!m) return false;
    stopEngine();
    setCloudPvs([]);
    const uci = `${m.from}${m.to}${m.promotion ?? ""}`;
    const trimmed = moves.slice(0, ply);
    const updated = [...trimmed, { san: m.san, uci, fenAfter: next.fen() }];
    setMoves(updated);
    setPly(updated.length);
    setRunning(true);
    void evalPositionOnce(next.fen(), MODE_CONFIG[mode].depth, MODE_CONFIG[mode].multiPv).then(() =>
      setRunning(false)
    );
    return true;
  }

  function loadAndAutoReview(pgn: string, meta?: ImportedSummary) {
    setImportError(null);
    setCloudPvs([]);
    stopEngine();
    try {
      const chess = new Chess();
      chess.loadPgn(pgn);
      const headers = chess.getHeaders();
      const verbose = chess.history({ verbose: true });
      const replay = new Chess(headers.FEN);
      const parsed = verbose.map((m) => {
        replay.move(m);
        return {
          san: m.san,
          uci: `${m.from}${m.to}${m.promotion ?? ""}`,
          fenAfter: replay.fen(),
        };
      });
      setGameMeta(
        meta ?? {
          platform: "PGN_UPLOAD",
          white: headers.White ?? "White",
          black: headers.Black ?? "Black",
          result: headers.Result ?? "*",
          pgn,
        }
      );
      setBaseFen(headers.FEN);
      setMoves(parsed);
      setPly(0);
      void runFullReview(headers.FEN, parsed, mode);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Invalid PGN");
    }
  }

  function loadFenPosition() {
    setImportError(null);
    setCloudPvs([]);
    stopEngine();
    try {
      const chess = new Chess(fenInput.trim());
      const fen = chess.fen();
      setBaseFen(fen);
      setMoves([]);
      setPly(0);
      setReviewed({});
      setRunning(true);
      void evalPositionOnce(fen, MODE_CONFIG[mode].depth, MODE_CONFIG[mode].multiPv).then(() =>
        setRunning(false)
      );
    } catch {
      setImportError("Invalid FEN");
    }
  }

  async function handlePgnFile(file?: File) {
    if (!file) return;
    setImportError(null);
    const raw = await file.text();
    const res = await fetch("/api/import/pgn", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pgn: raw }),
    });
    const data = await res.json();
    if (!res.ok) return setImportError("Invalid file");
    const parsedGames: ImportedSummary[] = data.games ?? [];
    if (parsedGames.length === 1) {
      loadAndAutoReview(parsedGames[0].pgn, parsedGames[0]);
    } else if (parsedGames.length > 1) {
      setImportedList(parsedGames);
    } else {
      setImportError(data.errors?.[0] ?? "No games");
    }
  }

  async function fetchCloud() {
    setCloudPvs([]);
    const res = await fetch(
      `/api/analysis/cloud?fen=${encodeURIComponent(currentFen)}&multiPv=3`
    );
    if (!res.ok) return;
    const data = await res.json();
    setCloudPvs(data.pvs ?? []);
  }

  async function saveAnalysis() {
    setSaveStatus(null);
    const sorted = Object.values(reviewed).sort((a, b) => a.ply - b.ply);
    if (!saveUserId.trim() || !gameMeta || sorted.length === 0) {
      setSaveStatus("Need User ID + review");
      return;
    }
    const res = await fetch("/api/analysis/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: saveUserId.trim(),
        platform: gameMeta.platform,
        white: gameMeta.white,
        black: gameMeta.black,
        result: gameMeta.result,
        pgn: gameMeta.pgn,
        source: "local-stockfish",
        depth: MODE_CONFIG[mode].depth,
        whiteAccuracy: whiteAcc ?? 0,
        blackAccuracy: blackAcc ?? 0,
        moves: sorted.map((r) => ({
          ply: r.ply,
          san: r.san,
          uci: r.uci,
          fenAfter: r.fenAfter,
          evalCp: r.evalCp,
          mateIn: r.mateIn,
          classification: r.classification,
          bestUci: r.bestUci || undefined,
          depth: MODE_CONFIG[mode].depth,
        })),
      }),
    });
    setSaveStatus(res.ok ? "Saved" : "Save failed");
  }

  async function fetchChessCom() {
    setImportError(null);
    setFetching(true);
    try {
      const res = await fetch(
        `/api/import/chesscom?username=${encodeURIComponent(ccUser.trim())}&max=25`
      );
      const data = await res.json();
      if (!res.ok) return setImportError(data.error ?? "Failed");
      setImportedList(data.games ?? []);
    } finally {
      setFetching(false);
    }
  }

  async function fetchLichess() {
    setImportError(null);
    setFetching(true);
    try {
      const res = await fetch(
        `/api/import/lichess?username=${encodeURIComponent(liUser.trim())}&max=25`
      );
      const data = await res.json();
      if (!res.ok) return setImportError(data.error ?? "Failed");
      setImportedList(data.games ?? []);
    } finally {
      setFetching(false);
    }
  }

  const activeReview = reviewed[ply];
  const topLine = lines[1];
  const evalCp = activeReview?.evalCp ?? topLine?.evalCp ?? null;
  const mateIn = activeReview?.mateIn ?? topLine?.mateIn ?? null;
  const bestArrowUci = activeReview?.bestUci || topLine?.pv?.[0] || "";
  const arrows =
    bestArrowUci.length >= 4
      ? [{ startSquare: bestArrowUci.slice(0, 2), endSquare: bestArrowUci.slice(2, 4), color: "#22c55e" }]
      : [];
  const lastMove =
    ply > 0 && moves[ply - 1]
      ? { from: moves[ply - 1].uci.slice(0, 2), to: moves[ply - 1].uci.slice(2, 4) }
      : null;

  const chartData = Object.values(reviewed)
    .sort((a, b) => a.ply - b.ply)
    .map((r) => ({ ply: r.ply, pawns: Math.max(-8, Math.min(8, r.evalCp / 100)) }));

  const allReviewed = Object.values(reviewed);
  const whiteLosses = allReviewed.filter((r) => r.ply % 2 === 1).map((r) => r.cpLoss);
  const blackLosses = allReviewed.filter((r) => r.ply % 2 === 0).map((r) => r.cpLoss);
  const whiteAcc = whiteLosses.length
    ? cpLossToAccuracy(whiteLosses.reduce((a, b) => a + b, 0) / whiteLosses.length)
    : null;
  const blackAcc = blackLosses.length
    ? cpLossToAccuracy(blackLosses.reduce((a, b) => a + b, 0) / blackLosses.length)
    : null;

  const classCounts = useMemo(() => {
    const counts: Record<string, { w: number; b: number }> = {};
    for (const c of CLASSES) counts[c.key] = { w: 0, b: 0 };
    for (const r of allReviewed) {
      if (!counts[r.classification]) continue;
      if (r.ply % 2 === 1) counts[r.classification].w += 1;
      else counts[r.classification].b += 1;
    }
    return counts;
  }, [allReviewed]);

  return (
    <div className="p-4 lg:p-6 grid grid-cols-1 xl:grid-cols-12 gap-6">
      <div className="xl:col-span-7 flex flex-col gap-4">
<div className="flex items-start gap-3 justify-center">
          <BoardFrame
            evalBar={<EvalBar evalCp={evalCp} mateIn={mateIn} />}
            white={{ name: (typeof pgn === "string" && pgn.match(/\[White\s+"([^"]+)"\]/)?.[1]) || "White", rating: typeof pgn === "string" ? pgn.match(/\[WhiteElo\s+"([^"]+)"\]/)?.[1] : undefined }}
            black={{ name: (typeof pgn === "string" && pgn.match(/\[Black\s+"([^"]+)"\]/)?.[1]) || "Black", rating: typeof pgn === "string" ? pgn.match(/\[BlackElo\s+"([^"]+)"\]/)?.[1] : undefined }}
          >
            <RooklynBoard
            fen={currentFen}
            lastMove={lastMove}
          moveBadge={(() => {
            if (ply <= 0 || !reviewed[ply] || !lastMove) return null;
            const r = reviewed[ply] as unknown as Record<string, unknown>;
            const key = String(r.classification ?? r.label ?? r.grade ?? r.tag ?? "GOOD").toUpperCase();
            const meta: Record<string, { symbol: string; color: string; label: string }> = {
              BRILLIANT:  { symbol: "!!", color: "#1baca6", label: "Brilliant" },
              GREAT:      { symbol: "!",  color: "#5c8bb0", label: "Great" },
              BEST:       { symbol: "\u2605", color: "#81b64c", label: "Best" },
              EXCELLENT:  { symbol: "\u2713", color: "#96bc4b", label: "Excellent" },
              GOOD:       { symbol: "\u00B7", color: "#8c9c7d", label: "Good" },
              BOOK:       { symbol: "B",  color: "#a88865", label: "Book" },
              INACCURACY: { symbol: "?!", color: "#f7c631", label: "Inaccuracy" },
              MISTAKE:    { symbol: "?",  color: "#e6912c", label: "Mistake" },
              MISS:       { symbol: "\u2715", color: "#ca3431", label: "Miss" },
              BLUNDER:    { symbol: "??", color: "#b33430", label: "Blunder" },
            };
            const m = meta[key] ?? meta.GOOD;
            return { square: lastMove.to, symbol: m.symbol, color: m.color, label: m.label };
          })()}
            arrows={arrows}
            onMove={handleExploreMove}
          />
          </BoardFrame>
        </div>
<div className="flex flex-wrap items-center justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setPly(0)}>
            |&lt;
          </Button>
          <Button variant="outline" size="sm" onClick={() => setPly((p) => Math.max(0, p - 1))}>
            &lt;
          </Button>
          <span className="text-xs font-mono text-zinc-400 px-2">
            {ply}/{moves.length}
          </span>
          <Button variant="outline" size="sm" onClick={() => setPly((p) => Math.min(moves.length, p + 1))}>
            &gt;
          </Button>
          <Button variant="outline" size="sm" onClick={() => setPly(moves.length)}>
            &gt;|
          </Button>
        </div>

        {chartData.length > 1 && (
          <div className="h-28 rounded-lg border border-zinc-800 bg-zinc-900/50 p-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} onClick={(e) => e?.activeLabel && setPly(Number(e.activeLabel))}>
                <XAxis dataKey="ply" hide />
                <YAxis domain={[-8, 8]} hide />
                <ReferenceLine y={0} stroke="#52525b" />
                <Tooltip />
                <Area type="monotone" dataKey="pawns" stroke="#e4e4e7" fill="#3f3f46" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

                {Object.keys(reviewed).length > 1 && (
          <EvalGraph
            points={moves.map((_, idx) => {
              const p = idx + 1;
              const r = reviewed[p] as unknown as Record<string, unknown> | undefined;
              const cp = Number(r?.evalAfter ?? r?.evalCp ?? r?.score ?? 0);
              const label = String(r?.classification ?? r?.label ?? r?.grade ?? r?.tag ?? "");
              return { ply: p, evalCp: Number.isFinite(cp) ? cp : 0, label };
            })}
            activePly={ply}
            onSelectPly={(p) => setPly(p)}
          />
        )}
        {moves.length > 0 && (
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-3 max-h-44 overflow-y-auto flex flex-wrap gap-1.5 text-xs font-mono">
            {moves.map((m, idx) => {
              const r = reviewed[idx + 1];
              const meta = r ? CLASS_META[r.classification] : null;
              return (
                <button
                  key={`${idx}-${m.san}`}
                  onClick={() => setPly(idx + 1)}
                  className={`px-1.5 py-0.5 rounded ${
                    ply === idx + 1 ? "bg-zinc-200 text-zinc-950 font-semibold" : "text-zinc-300 hover:bg-zinc-800"
                  }`}
                >
                  {idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ` : ""}
                  {m.san}
                  {meta?.symbol ? (
                    <span className={ply === idx + 1 ? "ml-1" : `ml-1 ${meta.color}`}>
                      {meta.symbol}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="xl:col-span-5 flex flex-col gap-4">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-sm font-semibold">Review</h2>
            <div className="flex items-center gap-1.5">
              {(Object.keys(MODE_CONFIG) as AnalysisMode[]).map((m) => (
                <Button key={m} size="sm" variant={mode === m ? "default" : "outline"} onClick={() => setMode(m)}>
                  {MODE_CONFIG[m].label}
                </Button>
              ))}
            </div>
          </div>

          {reviewProgress && (
            <p className="text-xs font-mono text-zinc-300">
              {reviewProgress.done}/{reviewProgress.total}
              {whiteAcc !== null && blackAcc !== null ? `  -  W ${whiteAcc}%  -  B ${blackAcc}%` : ""}
            </p>
          )}

          {allReviewed.length > 0 && (
            <div className="rounded border border-zinc-800 bg-zinc-950 divide-y divide-zinc-900 text-xs font-mono">
              <div className="grid grid-cols-4 px-2.5 py-1 text-zinc-500">
                <span className="col-span-2">Move</span>
                <span className="text-right">W</span>
                <span className="text-right">B</span>
              </div>
              {CLASSES.map((c) => {
                const cnt = classCounts[c.key];
                return (
                  <div key={c.key} className="grid grid-cols-4 px-2.5 py-1 items-center">
                    <span className="col-span-2 flex items-center gap-1.5">
                      <span className={`w-5 text-center font-bold ${c.color}`}>{c.symbol}</span>
                      <span className="text-zinc-200">{c.label}</span>
                    </span>
                    <span className="text-right text-zinc-300">{cnt.w}</span>
                    <span className="text-right text-zinc-300">{cnt.b}</span>
                  </div>
                );
              })}
            </div>
          )}

          {activeReview && (
            <div className="rounded border border-zinc-800 bg-zinc-950 p-2.5 text-xs font-mono space-y-1">
              <div>
                <span className="text-white font-semibold">{activeReview.san}</span>  - {" "}
                <span className={CLASS_META[activeReview.classification]?.color ?? "text-zinc-300"}>
                  {CLASS_META[activeReview.classification]?.label ?? activeReview.classification}
                </span>
              </div>
              <div className="text-zinc-400">Best: {activeReview.bestUci || "ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â"}</div>
            </div>
          )}

          {cloudPvs.length > 0 && (
            <div className="rounded border border-zinc-800 bg-zinc-950 p-2.5 text-xs font-mono space-y-1">
              <div className="text-zinc-500">Cloud</div>
              {cloudPvs.map((pv, i) => (
                <div key={i} className="truncate text-zinc-300">
                  {pv.mate !== undefined ? `M${pv.mate}` : `${((pv.cp ?? 0) / 100).toFixed(2)}`}  -  {pv.moves}
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => void runFullReview(baseFen, moves, mode)}
              disabled={running || moves.length === 0}
            >
              {running ? "Running..." : "Review"}
            </Button>
            {running && (
              <Button size="sm" variant="outline" onClick={stopEngine}>
                Stop
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={() => void fetchCloud()}>
              Cloud
            </Button>
          </div>

          {allReviewed.length > 0 && (
            <div className="flex items-center gap-2 pt-1">
              <Input
                value={saveUserId}
                onChange={(e) => setSaveUserId(e.target.value)}
                placeholder="User ID"
              />
              <Button size="sm" variant="outline" onClick={() => void saveAnalysis()}>
                Save
              </Button>
              {saveStatus && <span className="text-xs text-zinc-400 shrink-0">{saveStatus}</span>}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Import</h2>
            <div className="flex items-center gap-1 text-xs">
              <button
                type="button"
                onClick={() => setImportTab("chesscom")}
                className={`rounded px-2 py-1 ${
                  importTab === "chesscom" ? "bg-zinc-200 text-zinc-950 font-medium" : "text-zinc-400 hover:bg-zinc-800"
                }`}
              >
                Chess.com
              </button>
              <button
                type="button"
                onClick={() => setImportTab("lichess")}
                className={`rounded px-2 py-1 ${
                  importTab === "lichess" ? "bg-zinc-200 text-zinc-950 font-medium" : "text-zinc-400 hover:bg-zinc-800"
                }`}
              >
                Lichess
              </button>
              <button
                type="button"
                onClick={() => setImportTab("pgn")}
                className={`rounded px-2 py-1 ${
                  importTab === "pgn" ? "bg-zinc-200 text-zinc-950 font-medium" : "text-zinc-400 hover:bg-zinc-800"
                }`}
              >
                PGN / FEN
              </button>
            </div>
          </div>

          {importTab === "chesscom" && (
            <div className="flex gap-2">
              <Input
                value={ccUser}
                onChange={(e) => setCcUser(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && ccUser.trim() && void fetchChessCom()}
                placeholder="Username"
              />
              <Button size="sm" onClick={() => void fetchChessCom()} disabled={fetching || !ccUser.trim()}>
                {fetching ? "..." : "Fetch"}
              </Button>
            </div>
          )}

          {importTab === "lichess" && (
            <div className="flex gap-2">
              <Input
                value={liUser}
                onChange={(e) => setLiUser(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && liUser.trim() && void fetchLichess()}
                placeholder="Username"
              />
              <Button size="sm" onClick={() => void fetchLichess()} disabled={fetching || !liUser.trim()}>
                {fetching ? "..." : "Fetch"}
              </Button>
            </div>
          )}

          {importTab === "pgn" && (
            <div className="space-y-2">
              <textarea
                value={pgnInput}
                onChange={(e) => setPgnInput(e.target.value)}
                placeholder="Paste PGN or FEN"
                className="w-full h-24 rounded-md border border-zinc-800 bg-zinc-950 p-2.5 text-xs font-mono"
              />
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => {
                    const text = pgnInput.trim();
                    if (!text) return;
                    if (text.split("/").length === 8 && !text.includes("\n")) {
                      setFenInput(text);
                      try {
                        const c = new Chess(text);
                        const fen = c.fen();
                        setBaseFen(fen);
                        setMoves([]);
                        setPly(0);
                        setReviewed({});
                        setRunning(true);
                        void evalPositionOnce(fen, MODE_CONFIG[mode].depth, MODE_CONFIG[mode].multiPv).then(() =>
                          setRunning(false)
                        );
                      } catch {
                        setImportError("Invalid FEN");
                      }
                    } else {
                      loadAndAutoReview(text);
                    }
                  }}
                >
                  Load
                </Button>
                <label className="cursor-pointer rounded-md border border-zinc-700 px-3 py-1.5 text-xs hover:bg-zinc-800">
                  File
                  <input
                    type="file"
                    accept=".pgn,text/plain"
                    className="hidden"
                    onChange={(e) => void handlePgnFile(e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>
          )}

          {importError && <p className="text-xs text-red-400">{importError}</p>}

          {importedList.length > 0 && (
            <div className="max-h-48 overflow-y-auto divide-y divide-zinc-800 border border-zinc-800 rounded">
              {importedList.map((g, i) => (
                <button
                  key={`${g.white}-${g.black}-${i}`}
                  onClick={() => loadAndAutoReview(g.pgn, g)}
                  className="w-full text-left px-2.5 py-2 text-xs hover:bg-zinc-800/70 flex justify-between gap-2"
                >
                  <span className="truncate">
                    {g.white} vs {g.black}
                  </span>
                  <span className="text-zinc-400 shrink-0">{g.result}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}