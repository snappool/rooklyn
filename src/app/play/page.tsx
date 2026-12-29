"use client";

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

export default function PlayPage() {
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
    if (!started || !isTimed || isOver || history.length === 0) return;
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
  }, [history.length, isOver, isTimed, started, turn]);

  // Cleanup WebSocket on unmount or mode switch
  useEffect(() => {
    if (mode !== "online" && wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
      setOnlineState("idle");
    }
  }, [mode]);

  function startNewGame(overrideBot?: BotProfile, overrideTc?: TimeControl, overrideMode?: PlayMode) {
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
          };
          if (msg.type === "joined" || msg.type === "start") {
            setOnlineState("connected");
            if (msg.color) {
              setPlayerColor(msg.color);
              setOrientation(msg.color === "w" ? "white" : "black");
            }
          } else if (msg.type === "move" && msg.uci) {
            setOnlineState("connected");
            setDrawIncoming(false);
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
      ? `${selectedBot.name} (${selectedBot.rating})`
      : mode === "online"
      ? `Room: ${roomCode}`
      : orientation === "white"
      ? "Black"
      : "White";

  const bottomLabel =
    mode === "bots"
      ? "You"
      : mode === "online"
      ? "You"
      : orientation === "white"
      ? "White"
      : "Black";

  const topClock = orientation === "white" ? blackTime : whiteTime;
  const bottomClock = orientation === "white" ? whiteTime : blackTime;

  return (
    <div className="mx-auto grid w-full max-w-[1100px] grid-cols-1 items-start gap-4 p-4 lg:grid-cols-12 lg:p-6">
      <div className="flex flex-col items-center lg:col-span-7">
                <BoardFrame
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
          onMove={handlePlayerMove}
        />
        </BoardFrame>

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
          {mode !== "bots" && (
            <Button
              variant="outline"
              size="sm"
              title="Offer / Claim Draw"
              aria-label="Draw"
              onClick={() => setGameResult("1/2-1/2 · Draw")}
              disabled={isOver || history.length === 0}
              className="h-9 w-11 p-0"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 15h16M4 9h16" />
              </svg>
            </Button>
          )}

          {/* Resign */}
          <Button
            variant="outline"
            size="sm"
            title="Resign"
            aria-label="Resign"
            onClick={() => setGameResult(turn === "w" ? "0-1 · Resign" : "1-0 · Resign")}
            disabled={isOver || history.length === 0}
            className="h-9 w-11 p-0"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
              <line x1="4" y1="22" x2="4" y2="15" />
            </svg>
          </Button>
        </div>

        {drawIncoming && !isOver && (
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-200">
            <span>Draw offered</span>
            <Button
              size="sm"
              onClick={() => {
                setDrawIncoming(false);
                setGameResult("1/2-1/2 · Draw");
                wsRef.current?.send(JSON.stringify({ type: "draw-accept", room: roomCode.trim() }));
              }}
            >
              Accept
            </Button>
            <Button size="sm" variant="outline" onClick={() => setDrawIncoming(false)}>
              Decline
            </Button>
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

      <div className="lg:col-span-5 rounded-lg border border-[#3a2620] bg-[#160f0d] p-4 flex flex-col gap-4">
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
                onClick={() => setMode(key)}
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

          <div className="space-y-2">
            <div className="text-xs text-zinc-400">Time</div>
            <div className="space-y-1.5">
              {CATEGORIES.map((cat) => {
                const items = TIME_CONTROLS.filter((t) => t.category === cat);
                return (
                  <div key={cat} className="flex items-center gap-1.5 flex-wrap text-xs">
                    <span className="w-16 text-[11px] text-zinc-500 shrink-0">{cat}</span>
                    {items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setTc(item);
                          setWhiteTime(item.baseSeconds);
                          setBlackTime(item.baseSeconds);
                        }}
                        className={`rounded px-2 py-1 font-mono ${
                          tc.id === item.id
                            ? "bg-zinc-200 text-zinc-950 font-semibold"
                            : "border border-zinc-800 text-zinc-300 hover:bg-zinc-800"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>

          {mode !== "local" && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">Side</span>
              <div className="flex gap-1">
                {(
                  [
                    ["w", "White"],
                    ["random", "Random"],
                    ["b", "Black"],
                  ] as const
                ).map(([s, label]) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSideChoice(s)}
                    className={`rounded px-2.5 py-1 ${
                      sideChoice === s
                        ? "bg-zinc-200 text-zinc-950 font-medium"
                        : "border border-zinc-800 text-zinc-400 hover:bg-zinc-800"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === "local" && (
            <label className="flex items-center justify-between text-xs text-zinc-300">
              <span>Auto-flip</span>
              <input
                type="checkbox"
                checked={autoFlip}
                onChange={(e) => setAutoFlip(e.target.checked)}
              />
            </label>
          )}

          {mode === "bots" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">Bot</span>
                <span className="font-mono text-zinc-300">
                  {selectedBot.name} · {selectedBot.rating}
                </span>
              </div>
              <div className="max-h-56 overflow-y-auto divide-y divide-zinc-800 rounded border border-zinc-800 bg-zinc-950 text-xs">
                {BOTS.map((bot) => {
                  const active = bot.id === selectedBot.id;
                  return (
                    <button
                      key={bot.id}
                      type="button"
                      onClick={() => startNewGame(bot, tc, "bots")}
                      className={`w-full px-3 py-2 flex items-center justify-between text-left ${
                        active ? "bg-zinc-800 text-white font-medium" : "hover:bg-zinc-900"
                      }`}
                    >
                      <span className="truncate">
                        {bot.name}{" "}
                        <span className="text-zinc-400 font-normal">· {bot.tier}</span>
                      </span>
                      <span className="font-mono text-zinc-300 shrink-0 ml-2">
                        {bot.rating}
                      </span>
                    </button>
                  );
                })}
              </div>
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
                <Button size="sm" onClick={connectOnline}>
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
                      row % 2 === 0 ? "bg-[#241815]/60" : "bg-transparent"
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