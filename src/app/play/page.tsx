"use client";


import { useSession } from "next-auth/react";
import { ChevronDown, Clock, Flame, Infinity as InfinityIcon, Zap, Flag } from "lucide-react";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { RooklynBoard } from "@/components/board/RooklynBoard";
import { BoardFrame } from "@/components/board/BoardFrame";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BOTS, TIME_CONTROLS, type BotProfile, type TimeControl } from "@/lib/play/bots";
import type { EngineLine } from "@/workers/stockfish.worker";

type PlayMode = "bots" | "local" | "online";
type SideChoice = "w" | "b" | "random";
type OnlineState = "idle" | "connecting" | "waiting" | "connected" | "offline";

const CATEGORIES: TimeControl["category"][] = [
  "Bullet",
  "Blitz",
  "Rapid",
  "Classical",
  "Unlimited",
];

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function CategoryIcon({ category, className = "h-4 w-4" }: { category: string; className?: string }) {
  switch (category) {
    case "Bullet":
      return <Flame className={`${className} text-[#f59e0b]`} />;
    case "Blitz":
      return <Zap className={`${className} text-[#facc15]`} />;
    case "Rapid":
      return <Clock className={`${className} text-[#81b64c]`} />;
    case "Classical":
      return (
        <svg viewBox="0 0 24 24" className={`${className} text-[#e5c99f]`} fill="currentColor" aria-hidden="true">
          <path d="M5 3h3v2h2.5V3h3v2H16V3h3v5l-2 2v8l2 2v1H5v-1l2-2v-8L5 8V3zm3.5 7v8h7v-8h-7z" />
        </svg>
      );
    case "Unlimited":
      return <InfinityIcon className={`${className} text-[#c2ae92]`} />;
    default:
      return <Clock className={`${className} text-[#81b64c]`} />;
  }
}
export default function PlayPage() {
  const { data: session } = useSession();
  const [mode, setMode] = useState<PlayMode>("bots");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const m = params.get("mode");
    if (m === "bots" || m === "local" || m === "online") {
      setMode(m);
    }
  }, []);
  const [selectedBot, setSelectedBot] = useState<BotProfile>(BOTS[4]);
  const [tc, setTc] = useState<TimeControl>(TIME_CONTROLS[6]); // 10+0 Rapid
  const [sideChoice, setSideChoice] = useState<SideChoice>("w");
  const [timeMenuOpen, setTimeMenuOpen] = useState(false);
  const [clockStarted, setClockStarted] = useState(false);
  const [whitePlayerName, setWhitePlayerName] = useState("White");
  const [blackPlayerName, setBlackPlayerName] = useState("Black");
  const [rotateBlackPieces, setRotateBlackPieces] = useState(false);
  const [allowTakeback, setAllowTakeback] = useState(true);
  const [playerColor, setPlayerColor] = useState<"w" | "b">("w");
  const [orientation, setOrientation] = useState<"white" | "black">("white");
  const [autoFlip, setAutoFlip] = useState(false);

  const [fen, setFen] = useState(() => new Chess().fen());
  const [history, setHistory] = useState<Array<{ san: string; fen: string; from: string; to: string }>>([]);
  const [redoStack, setRedoStack] = useState<Array<{ san: string; fen: string; from: string; to: string }>>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [started, setStarted] = useState(false);
  const [gameResult, setGameResult] = useState<string | null>(null);
  const [timeoutWinner, setTimeoutWinner] = useState<"w" | "b" | null>(null);

  const [whiteTime, setWhiteTime] = useState(tc.baseSeconds);
  const [blackTime, setBlackTime] = useState(tc.baseSeconds);
  const [botThinking, setBotThinking] = useState(false);

  const [roomCode, setRoomCode] = useState("rooklyn-1");
  const [onlineState, setOnlineState] = useState<OnlineState>("idle");
  const [drawIncoming, setDrawIncoming] = useState(false);
  const [confirmResign, setConfirmResign] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const activeBotRef = useRef<BotProfile>(selectedBot);
  activeBotRef.current = selectedBot;

  const chess = useMemo(() => new Chess(fen), [fen]);
  const turn = chess.turn();
  const isTimed = tc.baseSeconds > 0;
  const isOver = Boolean(gameResult || timeoutWinner || chess.isGameOver());

  const applyUciMove = useCallback(
    (uci: string, fromRemote = false) => {
      if (uci.length < 4) return false;
      const from = uci.slice(0, 2) as Square;
      const to = uci.slice(2, 4) as Square;
      const promotion = (uci[4] as "q" | "r" | "b" | "n" | undefined) ?? undefined;

      setFen((currentFen) => {
        const next = new Chess(currentFen);
        if (next.isGameOver()) return currentFen;
        const mover = next.turn();
        let moved;
        try {
          moved = next.move({ from, to, promotion });
        } catch {
          return currentFen;
        }
        if (!moved) return currentFen;
        const nextFen = next.fen();

        setHistory((h) => [...h, { san: moved.san, fen: nextFen, from: moved.from, to: moved.to }]);
        setRedoStack([]);
        setLastMove({ from: moved.from, to: moved.to });

        if (tc.incrementSeconds > 0) {
          if (mover === "w") setWhiteTime((t) => t + tc.incrementSeconds);
          else setBlackTime((t) => t + tc.incrementSeconds);
        }

        if (mode === "local" && autoFlip) {
          setOrientation(next.turn() === "w" ? "white" : "black");
        }

        if (!fromRemote && mode === "online" && wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({
              type: "move",
              room: roomCode.trim(),
              whiteTime,
              blackTime,
              uci: `${moved.from}${moved.to}${moved.promotion ?? ""}`,
              fen: nextFen,
            })
          );
        }
        return nextFen;
      });
      return true;
    },
    [autoFlip, mode, roomCode, tc.incrementSeconds]
  );

  // Stockfish worker for Bots mode
  useEffect(() => {
    const worker = new Worker(new URL("../../workers/stockfish.worker.ts", import.meta.url));
    worker.onmessage = (e: MessageEvent<{ type: string; line?: EngineLine; bestmove?: string }>) => {
      if (e.data.type === "bestmove") {
        setBotThinking(false);
        const bm = e.data.bestmove;
        if (bm && bm !== "(none)") {
          applyUciMove(bm, true);
        }
      }
    };
    workerRef.current = worker;
    return () => worker.terminate();
  }, [applyUciMove]);

  // Trigger bot turn automatically
  useEffect(() => {
    if (!started || mode !== "bots" || isOver) return;
    if (turn === playerColor) return;
    const w = workerRef.current;
    if (!w) return;
    setBotThinking(true);
    const bot = activeBotRef.current;
    w.postMessage({ cmd: "stop" });
    w.postMessage({ cmd: `setoption name Skill Level value ${bot.skillLevel}` });
    w.postMessage({ cmd: "setoption name MultiPV value 1" });
    w.postMessage({ cmd: `position fen ${fen}` });
    w.postMessage({ cmd: `go depth ${bot.depth} movetime ${bot.moveTimeMs}` });
  }, [fen, isOver, mode, playerColor, started, turn]);

  // Countdown clock
  useEffect(() => {
    if (!started || !isTimed || isOver) return;
    const id = window.setInterval(() => {
      if (turn === "w") {
        setWhiteTime((prev) => {
          if (prev <= 1) {
            setTimeoutWinner("b");
            return 0;
          }
          return prev - 1;
        });
      } else {
        setBlackTime((prev) => {
          if (prev <= 1) {
            setTimeoutWinner("w");
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOver, isTimed, started, turn]);

  // Cleanup WebSocket on unmount or mode switch
  useEffect(() => {
    if (mode !== "online" && wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
      setOnlineState("idle");
    }
  }, [mode]);

  function startNewGame(overrideBot?: BotProfile, overrideTc?: TimeControl, overrideMode?: PlayMode) {
    setClockStarted(true);
    workerRef.current?.postMessage({ cmd: "stop" });
    const nextMode = overrideMode ?? mode;
    const nextTc = overrideTc ?? tc;
    if (overrideBot) setSelectedBot(overrideBot);
    if (overrideTc) setTc(overrideTc);
    if (overrideMode) setMode(overrideMode);

    const resolvedSide: "w" | "b" =
      sideChoice === "random" ? (Math.random() < 0.5 ? "w" : "b") : sideChoice;

    setPlayerColor(nextMode === "local" ? "w" : resolvedSide);
    setOrientation(
      nextMode === "local" ? "white" : resolvedSide === "w" ? "white" : "black"
    );
    setFen(new Chess().fen());
    setHistory([]);
    setRedoStack([]);
    setLastMove(null);
    setGameResult(null);
    setTimeoutWinner(null);
    setBotThinking(false);
    setWhiteTime(nextTc.baseSeconds);
    setBlackTime(nextTc.baseSeconds);
    setStarted(true);
  }

  function connectOnline() {
    const code = roomCode.trim() || "rooklyn-1";
    wsRef.current?.close();
    // Reset board BEFORE connecting so server-assigned color/orientation isn't overwritten
    startNewGame(undefined, undefined, "online");
    setOnlineState("connecting");
    const url = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:3001";
    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;
      ws.onopen = () => {
        setOnlineState("waiting");
        ws.send(JSON.stringify({ type: "join", room: code }));
      };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as {
            type?: string;
            color?: "w" | "b";
            uci?: string;
            result?: string;
            tcId?: string;
            baseSeconds?: number;
            incrementSeconds?: number;
            whiteTime?: number;
            blackTime?: number;
          };
          if (msg.type === "joined" || msg.type === "start") {
            setOnlineState("connected");
            setStarted(true);
            if (msg.color) {
              setPlayerColor(msg.color);
              setOrientation(msg.color === "w" ? "white" : "black");
            }
            // Host broadcasts its selected time control so the guest's clock matches
            if (msg.color === "w" && ws.readyState === WebSocket.OPEN) {
              ws.send(
                JSON.stringify({
                  type: "clock-sync",
                  room: code,
                  tcId: tc.id,
                  baseSeconds: tc.baseSeconds,
                  incrementSeconds: tc.incrementSeconds,
                  whiteTime: tc.baseSeconds,
                  blackTime: tc.baseSeconds,
                })
              );
            }
          } else if (msg.type === "clock-sync") {
            setOnlineState("connected");
            setStarted(true);
            if (typeof msg.tcId === "string") {
              const matched = TIME_CONTROLS.find((t) => t.id === msg.tcId);
              if (matched) setTc(matched);
            }
            if (typeof msg.whiteTime === "number") setWhiteTime(msg.whiteTime);
            if (typeof msg.blackTime === "number") setBlackTime(msg.blackTime);
          } else if (msg.type === "move" && msg.uci) {
            setOnlineState("connected");
            setStarted(true);
            setDrawIncoming(false);
            if (typeof msg.whiteTime === "number") setWhiteTime(msg.whiteTime);
            if (typeof msg.blackTime === "number") setBlackTime(msg.blackTime);
            applyUciMove(msg.uci, true);
          } else if (msg.type === "resign") {
            setGameResult(msg.result ?? "Resign");
          } else if (msg.type === "draw-offer") {
            setDrawIncoming(true);
          } else if (msg.type === "draw-accept") {
            setDrawIncoming(false);
            setGameResult("1/2-1/2 · Draw");
          } else if (msg.type === "rematch") {
            setDrawIncoming(false);
            startNewGame(undefined, undefined, "online");
          }
        } catch {
          // ignore malformed frames
        }
      };
      ws.onerror = () => setOnlineState("offline");
      ws.onclose = () =>
        setOnlineState((prev) => (prev === "offline" ? "offline" : "idle"));
    } catch {
      setOnlineState("offline");
    }
  }

  function handlePlayerMove(from: Square, to: Square, promotion?: "q" | "r" | "b" | "n") {
    if ((mode === "online" || mode === "bots") && turn !== playerColor) return false;
    if (isOver) return false;
    if (!started) setStarted(true);
    const probe = new Chess(fen);
    const legal = probe.move({ from, to, promotion });
    if (!legal) return false;
    return applyUciMove(`${legal.from}${legal.to}${legal.promotion ?? ""}`, false);
  }

  function handleUndo() {
    if (mode === "online" || history.length === 0) return;
    workerRef.current?.postMessage({ cmd: "stop" });
    setBotThinking(false);
    // Step back 1 ply at a time (or 2 plies against bots if it's currently your turn? Use 1 ply so multi-undo is always exact!)
    const dropCount = 1;
    const removed = history.slice(history.length - dropCount);
    const trimmed = history.slice(0, Math.max(0, history.length - dropCount));
    const last = trimmed[trimmed.length - 1];
    setRedoStack((r) => [...removed, ...r]);
    setHistory(trimmed);
    setFen(last ? last.fen : new Chess().fen());
    setLastMove(last ? { from: last.from, to: last.to } : null);
    setGameResult(null);
  }

  function handleRedo() {
    if (mode === "online" || redoStack.length === 0) return;
    workerRef.current?.postMessage({ cmd: "stop" });
    setBotThinking(false);
    const nextMove = redoStack[0];
    setRedoStack((r) => r.slice(1));
    setHistory((h) => [...h, nextMove]);
    setFen(nextMove.fen);
    setLastMove({ from: nextMove.from, to: nextMove.to });
    setGameResult(null);
  }

  function buildPlayPgn(): string {
    const c = new Chess();
    for (const h of history) {
      c.move(h.san);
    }
    return c.pgn();
  }

  const allowedTurn =
    mode === "local" ? undefined : playerColor;

  const topLabel =
    mode === "bots"
      ? selectedBot.name
      : mode === "online"
      ? `Room: ${roomCode}`
      : orientation === "white"
      ? "Black"
      : "White";

  const bottomLabel =
    mode === "bots"
      ? session?.user
        ? `${session.user.name || "You"} (${(session.user as { elo?: number }).elo ?? 400})`
        : "You"
      : mode === "online"
      ? session?.user
        ? `${session.user.name || "You"} (${(session.user as { elo?: number }).elo ?? 400})`
        : "You"
      : orientation === "white"
      ? "White"
      : "Black";

  const topClock = orientation === "white" ? blackTime : whiteTime;
  const bottomClock = orientation === "white" ? whiteTime : blackTime;

  return (
    <div className="mx-auto grid w-full max-w-[1100px] grid-cols-1 items-start gap-4 p-4 lg:grid-cols-12 lg:p-6">
      <div className="flex flex-col items-center lg:col-span-7">
                <div className="board-3d rounded-xl"><BoardFrame
          white={{
            name: orientation === "white" ? bottomLabel : topLabel + (botThinking ? " · ..." : ""),
            rating:
              orientation === "black" && mode === "bots"
                ? selectedBot.rating
                : undefined,
            avatar:
              orientation === "black" && mode === "bots"
                ? (selectedBot as unknown as { avatar?: string }).avatar
                : undefined,
            online: mode === "online" || (orientation === "white"),
            clock: isTimed ? formatClock(whiteTime) : undefined,
            isTurn: allowedTurn === "w",
          }}
          black={{
            name: orientation === "white" ? topLabel + (botThinking ? " · ..." : "") : bottomLabel,
            rating:
              orientation === "white" && mode === "bots"
                ? selectedBot.rating
                : undefined,
            avatar:
              orientation === "white" && mode === "bots"
                ? (selectedBot as unknown as { avatar?: string }).avatar
                : undefined,
            online: mode === "online" || (orientation === "black"),
            clock: isTimed ? formatClock(blackTime) : undefined,
            isTurn: allowedTurn === "b",
          }}
          orientation={orientation}
        >
          <RooklynBoard
          fen={fen}
          orientation={orientation}
          lastMove={lastMove}
          allowedTurn={allowedTurn}
          timeoutWinner={timeoutWinner}
          gameResult={gameResult}
          onMove={handlePlayerMove}
        />
        </BoardFrame></div>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          {/* Flip Board */}
          <Button
            variant="outline"
            size="sm"
            title="Flip board"
            aria-label="Flip board"
            onClick={() => setOrientation((o) => (o === "white" ? "black" : "white"))}
            className="h-9 w-11 p-0"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 16V4m0 0L3 8m4-4 4 4" />
              <path d="M17 8v12m0 0 4-4m-4 4-4-4" />
            </svg>
          </Button>

          {/* Undo (multi-move) */}
          {mode !== "online" && (
            <Button
              variant="outline"
              size="sm"
              title="Undo move"
              aria-label="Undo move"
              onClick={handleUndo}
              disabled={history.length === 0}
              className="h-9 w-11 p-0"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 14 4 9l5-5" />
                <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11" />
              </svg>
            </Button>
          )}

          {/* Redo (multi-move) */}
          {mode !== "online" && (
            <Button
              variant="outline"
              size="sm"
              title="Redo move"
              aria-label="Redo move"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className="h-9 w-11 p-0"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m15 14 5-5-5-5" />
                <path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5 5.5 5.5 0 0 0 9.5 20H13" />
              </svg>
            </Button>
          )}

          {/* Draw (hidden against bots only) */}
          {mode === "online" && (
            <Button
              variant="outline"
              size="sm"
              title="Offer / Claim Draw"
              aria-label="Draw"
              onClick={() => { if (mode === "online" && wsRef.current?.readyState === WebSocket.OPEN) { wsRef.current.send(JSON.stringify({ type: "draw-offer", room: roomCode.trim() })); } else { setGameResult("1/2-1/2 · Draw"); } }}
              disabled={isOver || history.length === 0}
              className="h-9 w-11 p-0"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 15h16M4 9h16" />
              </svg>
            </Button>
          )}

          {/* Resign */}
          {mode !== "local" && (
            <Button
              variant="outline"
              size="sm"
              title="Resign"
              aria-label="Resign"
              onClick={() => setConfirmResign(true)}
              disabled={isOver || history.length === 0}
              className="h-9 w-11 p-0"
            >
              <Flag className="h-4 w-4" />
            </Button>
          )}
        </div>

        {confirmResign && !isOver && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-xs rounded-xl border border-[#3f3f46] bg-[#121215] p-5 shadow-2xl space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[#f4f4f5]">Resign game?</h3>
                <p className="text-xs text-[#a1a1aa]">
                  Are you sure you want to resign? This will end the current game.
                </p>
              </div>
              <div className="flex items-center justify-end gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setConfirmResign(false)}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  className="bg-[#b33430] text-white hover:bg-[#992926]"
                  onClick={() => {
                    const result = turn === "w" ? "0-1 · Resign" : "1-0 · Resign";
                    setConfirmResign(false);
                    setGameResult(result);
                    if (mode === "online" && wsRef.current?.readyState === WebSocket.OPEN) {
                      wsRef.current.send(JSON.stringify({ type: "resign", room: roomCode.trim(), result }));
                    }
                  }}
                >
                  Resign
                </Button>
              </div>
            </div>
          </div>
        )}

        {drawIncoming && !isOver && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-xs rounded-xl border border-[#3f3f46] bg-[#121215] p-5 shadow-2xl space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[#f4f4f5]">Draw offer</h3>
                <p className="text-xs text-[#a1a1aa]">
                  Your opponent offered a draw. Do you want to accept?
                </p>
              </div>
              <div className="flex items-center justify-end gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setDrawIncoming(false)}
                >
                  Decline ✕
                </Button>
                <Button
                  size="sm"
                  className="bg-[#81b64c] text-[#09090b] hover:bg-[#6fa03f] font-semibold"
                  onClick={() => {
                    setDrawIncoming(false);
                    setGameResult("1/2-1/2 · Draw");
                    wsRef.current?.send(JSON.stringify({ type: "draw-accept", room: roomCode.trim() }));
                  }}
                >
                  Accept draw ✓
                </Button>
              </div>
            </div>
          </div>
        )}
        {gameResult && (
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-300">
            <span>{gameResult}</span>
            {mode === "online" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  wsRef.current?.send(JSON.stringify({ type: "rematch", room: roomCode.trim() }));
                  startNewGame(undefined, undefined, "online");
                }}
              >
                Rematch
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="lg:col-span-5 rounded-lg border border-[#27272a] bg-[#09090b] p-4 flex flex-col gap-4">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 space-y-4">
          <div className="grid grid-cols-3 gap-1.5 text-xs">
            {(
              [
                ["bots", "Bots"],
                ["local", "2 Player"],
                ["online", "Online"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setMode(key);
                  if (key === "bots") {
                    const unlimited = TIME_CONTROLS.find((t) => t.id === "unlimited");
                    if (unlimited) setTc(unlimited);
                  } else if (tc.id === "unlimited") {
                    const rapid = TIME_CONTROLS.find((t) => t.id === "10+0") ?? TIME_CONTROLS[6];
                    setTc(rapid);
                  }
                }}
                className={`rounded-md py-1.5 font-medium transition-colors ${
                  mode === key
                    ? "bg-zinc-200 text-zinc-950"
                    : "border border-zinc-800 text-zinc-400 hover:bg-zinc-800/70"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === "bots" && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#9c876c] font-medium">Bot</span>
                <span className="font-mono text-[#e5c99f] font-semibold">
                  {selectedBot.title && <span className="mr-1 rounded bg-[#b33430] px-1 py-0.5 text-[9px] font-bold text-white align-middle">{selectedBot.title}</span>}{selectedBot.name} <img src={`/flags/${selectedBot.countryCode}.svg`} alt={selectedBot.country} className="inline-block h-3 w-4 rounded-[1px] object-cover align-middle mx-1" /> · {selectedBot.rating}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1 text-xs">
                {BOTS.map((bot) => {
                  const active = bot.id === selectedBot.id;
                  const initials = bot.name
                    .split(" ")
                    .map((w) => w[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <button
                      key={bot.id}
                      type="button"
                      onClick={() => startNewGame(bot, tc, "bots")}
                      className={`rounded-xl border p-2 flex flex-col items-center text-center gap-1 transition-all ${
                        active
                          ? "border-[#81b64c] bg-[#27272a] text-[#f3e3c9] shadow-md"
                          : "border-[#27272a] bg-[#09090b] text-[#c2ae92] hover:bg-[#1c1c20] hover:text-[#f3e3c9]"
                      }`}
                    >
                      <span className="relative h-11 w-11 shrink-0">
                        <img
                          src={bot.avatar}
                          alt={bot.name}
                          className={`h-11 w-11 rounded-lg object-cover border ${
                            active ? "border-[#81b64c]" : "border-[#3f3f46]"
                          }`}
                        />
                        {bot.title && (
                          <span className="absolute -top-1 -right-1.5 rounded bg-[#b33430] px-1 py-[1px] text-[8px] font-extrabold leading-none text-white shadow">
                            {bot.title}
                          </span>
                        )}
                      </span>
                      <span className="w-full truncate text-[11px] font-medium leading-tight">
                        {bot.name.split(" ")[0]} <img src={`/flags/${bot.countryCode}.svg`} alt={bot.country} className="inline-block h-2.5 w-3.5 rounded-[1px] object-cover align-middle ml-0.5" />
                      </span>
                      <span className="font-mono text-[10px] text-[#9c876c]">
                        {bot.rating}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Time selector: dropdown for Bots, inline grid for 2 Player & Online */}
          {mode === "bots" ? (
          <div className="relative space-y-2 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTimeMenuOpen((v) => !v)}
                className="flex-1 flex items-center justify-between rounded-xl border border-[#3f3f46] bg-[#09090b] px-3 py-2.5 text-xs text-[#f3e3c9] hover:bg-[#1c1c20]"
              >
                <span className="flex items-center gap-2 font-medium">
                  <CategoryIcon category={tc.category} className="h-4 w-4" />
                  <span className="font-mono">{tc.label}</span>
                  <span className="text-[11px] text-[#9c876c] hidden sm:inline">{tc.category}</span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-[#9c876c] transition-transform ${
                    timeMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                {(
                  [
                    ["w", "White", "♔"],
                    ["random", "Random", "?"],
                    ["b", "Black", "♚"],
                  ] as const
                ).map(([s, label, glyph]) => {
                  const active = sideChoice === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      title={label}
                      aria-label={label}
                      onClick={() => setSideChoice(s)}
                      className={`flex h-9 w-9 items-center justify-center rounded-lg border-2 text-base font-bold transition-all ${
                        active
                          ? "border-[#81b64c] scale-105 shadow-md"
                          : "border-[#3f3f46] opacity-80 hover:opacity-100"
                      } ${
                        s === "w"
                          ? "bg-[#f5f1e8] text-[#09090b]"
                          : s === "b"
                          ? "bg-[#1a1615] text-[#f5f1e8]"
                          : "bg-gradient-to-r from-[#f5f1e8] from-50% to-[#1a1615] to-50% text-[#d97706]"
                      }`}
                    >
                      <span className={s === "random" ? "drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" : ""}>
                        {s === "b" ? "♚" : s === "w" ? "♔" : "?"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {timeMenuOpen && (
              <div className="panel-3d rounded-xl border border-[#3f3f46] bg-[#121215] p-3 space-y-2.5 shadow-2xl">
                {CATEGORIES.map((cat) => {
                  const items = TIME_CONTROLS.filter((t) => t.category === cat);
                  if (items.length === 0) return null;
                  return (
                    <div key={cat} className="space-y-1.5">
                      <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-[#9c876c]">
                        <CategoryIcon category={cat} className="h-3.5 w-3.5" />
                        <span>{cat}</span>
                      </span>
                      <div className="grid grid-cols-3 gap-1.5 text-xs">
                        {items.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setTc(item);
                              setWhiteTime(item.baseSeconds);
                              setBlackTime(item.baseSeconds);
                              setTimeMenuOpen(false);
                            }}
                            className={`rounded-lg py-1.5 font-mono text-center border transition-colors ${
                              tc.id === item.id
                                ? "border-[#81b64c] bg-[#e5c99f] text-[#09090b] font-semibold"
                                : "border-[#27272a] bg-[#09090b] text-[#f3e3c9] hover:bg-[#1c1c20]"
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          ) : (
          <div className="space-y-2.5 pt-1">
            <div className="space-y-2 rounded-xl border border-[#27272a] bg-[#09090b]/70 p-3">
              {CATEGORIES.filter((c) => mode === "bots" || c !== "Unlimited").map((cat) => {
                const items = (
                  mode !== "bots"
                    ? TIME_CONTROLS.filter((t) => t.category !== "Unlimited")
                    : TIME_CONTROLS
                ).filter((t) => t.category === cat);
                if (items.length === 0) return null;
                return (
                  <div key={cat} className="space-y-1.5">
                    <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-[#9c876c]">
                      <CategoryIcon category={cat} className="h-3.5 w-3.5" />
                      <span>{cat}</span>
                    </span>
                    <div className="grid grid-cols-3 gap-1.5 text-xs">
                      {items.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setTc(item);
                            setWhiteTime(item.baseSeconds);
                            setBlackTime(item.baseSeconds);
                          }}
                          className={`rounded-lg py-1.5 font-mono text-center border transition-colors ${
                            tc.id === item.id
                              ? "border-[#81b64c] bg-[#e5c99f] text-[#09090b] font-semibold"
                              : "border-[#27272a] bg-[#121215] text-[#f3e3c9] hover:bg-[#1c1c20]"
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {mode === "online" && (
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-[#9c876c] font-medium">Side</span>
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      ["w", "White", "♔"],
                      ["random", "Random", "?"],
                      ["b", "Black", "♚"],
                    ] as const
                  ).map(([s, label, glyph]) => {
                    const active = sideChoice === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        title={label}
                        aria-label={label}
                        onClick={() => setSideChoice(s)}
                        className={`flex h-9 w-9 items-center justify-center rounded-lg border-2 text-base font-bold transition-all ${
                          active
                            ? "border-[#81b64c] scale-105 shadow-md"
                            : "border-[#3f3f46] opacity-80 hover:opacity-100"
                        } ${
                          s === "w"
                            ? "bg-[#f5f1e8] text-[#09090b]"
                            : s === "b"
                            ? "bg-[#1a1615] text-[#f5f1e8]"
                            : "bg-gradient-to-r from-[#f5f1e8] from-50% to-[#1a1615] to-50% text-[#d97706]"
                        }`}
                      >
                        <span className={s === "random" ? "drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" : ""}>
                          {s === "b" ? "♚" : s === "w" ? "♔" : "?"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          )}

          {mode === "local" && (
            <div className="space-y-2.5 rounded-xl border border-[#27272a] bg-[#09090b]/70 p-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={whitePlayerName}
                  onChange={(e) => setWhitePlayerName(e.target.value)}
                  placeholder="White name"
                  className="rounded-lg border border-[#27272a] bg-[#121215] px-2.5 py-1.5 text-xs text-[#f3e3c9] placeholder:text-[#7c6952]"
                />
                <input
                  type="text"
                  value={blackPlayerName}
                  onChange={(e) => setBlackPlayerName(e.target.value)}
                  placeholder="Black name"
                  className="rounded-lg border border-[#27272a] bg-[#121215] px-2.5 py-1.5 text-xs text-[#f3e3c9] placeholder:text-[#7c6952]"
                />
              </div>
              <label className="flex items-center justify-between text-[#f3e3c9]">
                <span>Auto-flip board</span>
                <input type="checkbox" checked={autoFlip} onChange={(e) => setAutoFlip(e.target.checked)} />
              </label>
              <label className="flex items-center justify-between text-[#f3e3c9]">
                <span>Rotate Black pieces</span>
                <input type="checkbox" checked={rotateBlackPieces} onChange={(e) => setRotateBlackPieces(e.target.checked)} />
              </label>
              <label className="flex items-center justify-between text-[#f3e3c9]">
                <span>Allow takeback / undo</span>
                <input type="checkbox" checked={allowTakeback} onChange={(e) => setAllowTakeback(e.target.checked)} />
              </label>
            </div>
          )}

          {mode === "online" && (
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value)}
                  placeholder="Room code"
                />
                <Button size="sm" className="btn-3d-primary" onClick={connectOnline}>
                  Join
                </Button>
              </div>
              {onlineState !== "idle" && (
                <p className="text-xs font-mono text-zinc-400">
                  {onlineState === "offline"
                    ? "Run: npx tsx server/ws.ts"
                    : onlineState}
                </p>
              )}
            </div>
          )}

          {mode !== "online" && (
            <Button size="sm" className="w-full" onClick={() => startNewGame()}>
              Play
            </Button>
          )}
        </div>

        <div className="rounded-lg border border-[#2a1d19] bg-[#1d1411] p-2.5 max-h-56 min-h-[120px] overflow-y-auto text-xs font-mono">
          {history.length === 0 ? (
            <div className="flex h-24 items-center justify-center text-[#8c7b6b]">
              Starting Position
            </div>
          ) : (
            <div className="flex flex-col gap-0.5">
              {Array.from({ length: Math.ceil(history.length / 2) }, (_, row) => {
                const wIdx = row * 2;
                const bIdx = wIdx + 1;
                const wMove = history[wIdx];
                const bMove = history[bIdx];
                const isWLast = wIdx === history.length - 1;
                const isBLast = bIdx === history.length - 1;
                return (
                  <div
                    key={row}
                    className={`grid grid-cols-[2.25rem_1fr_1fr] items-center rounded px-1.5 py-1 ${
                      row % 2 === 0 ? "bg-[#1c1c20]/60" : "bg-transparent"
                    }`}
                  >
                    <span className="text-[#8c7b6b]">{row + 1}.</span>
                    <span
                      className={`rounded px-1.5 py-0.5 ${
                        isWLast ? "bg-[#81b64c]/25 font-semibold text-[#f3ece4]" : "text-[#e8dfd5]"
                      }`}
                    >
                      {wMove.san}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 ${
                        isBLast ? "bg-[#81b64c]/25 font-semibold text-[#f3ece4]" : "text-[#c8b8a2]"
                      }`}
                    >
                      {bMove ? bMove.san : ""}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}