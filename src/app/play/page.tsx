"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { RooklynBoard } from "@/components/board/RooklynBoard";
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
    if (m === "bot" || m === "local" || m === "online") {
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
        const moved = next.move({ from, to, promotion });
        if (!moved) return currentFen;
        const nextFen = next.fen();

        setHistory((h) => [...h, { san: moved.san, fen: nextFen, from: moved.from, to: moved.to }]);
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
    setOnlineState("connecting");
    const url = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:3001";
    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;
      ws.onopen = () => {
        setOnlineState("waiting");
        ws.send(JSON.stringify({ type: "join", room: code }));
        startNewGame(undefined, undefined, "online");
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
    const dropCount = mode === "bots" && history.length >= 2 && turn === playerColor ? 2 : 1;
    const trimmed = history.slice(0, Math.max(0, history.length - dropCount));
    const last = trimmed[trimmed.length - 1];
    setHistory(trimmed);
    setFen(last ? last.fen : new Chess().fen());
    setLastMove(last ? { from: last.from, to: last.to } : null);
    setGameResult(null);
    setTimeoutWinner(null);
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
    <div className="p-4 lg:p-6 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-7 flex flex-col items-center gap-2.5">
        <div className="w-full max-w-[440px] flex items-center justify-between px-1 text-xs font-mono">
          <span className="text-zinc-300 truncate">
            {topLabel}
            {botThinking ? " · ..." : ""}
          </span>
          {isTimed && (
            <span className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-zinc-100">
              {formatClock(topClock)}
            </span>
          )}
        </div>

        <RooklynBoard
          fen={fen}
          orientation={orientation}
          lastMove={lastMove}
          allowedTurn={allowedTurn}
          timeoutWinner={timeoutWinner}
          onMove={handlePlayerMove}
        />

        <div className="w-full max-w-[440px] flex items-center justify-between px-1 text-xs font-mono">
          <span className="text-zinc-300">{bottomLabel}</span>
          {isTimed && (
            <span className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-zinc-100">
              {formatClock(bottomClock)}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setOrientation((o) => (o === "white" ? "black" : "white"))}
          >
            Flip
          </Button>
          {mode !== "online" && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleUndo}
              disabled={history.length === 0}
            >
              Undo
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setGameResult("1/2-1/2 · Draw")}
            disabled={isOver || history.length === 0}
          >
            Draw
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setGameResult(turn === "w" ? "0-1 · Resign" : "1-0 · Resign")}
            disabled={isOver || history.length === 0}
          >
            Resign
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

      <div className="xl:col-span-5 flex flex-col gap-4">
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

        {history.length > 0 && (
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-3 max-h-40 overflow-y-auto flex flex-wrap gap-1.5 text-xs font-mono">
            {history.map((m, i) => (
              <span key={`${i}-${m.san}`} className="px-1.5 py-0.5 text-zinc-300">
                {i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ` : ""}
                {m.san}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}