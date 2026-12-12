import { WebSocketServer, WebSocket } from "ws";
import { Chess } from "chess.js";

interface Room {
  chess: Chess;
  white?: WebSocket;
  black?: WebSocket;
  whiteMs: number;
  blackMs: number;
  incMs: number;
  lastTick: number;
}

const wss = new WebSocketServer({ port: 4001 });
const rooms = new Map<string, Room>();

wss.on("connection", (ws) => {
  ws.on("message", (raw) => {
    const msg = JSON.parse(String(raw)) as {
      type: "join" | "move" | "resign";
      roomId: string;
      color?: "w" | "b";
      uci?: string;
      baseMs?: number;
      incMs?: number;
    };
    let room = rooms.get(msg.roomId);
    if (!room) {
      room = {
        chess: new Chess(),
        whiteMs: msg.baseMs ?? 300_000,
        blackMs: msg.baseMs ?? 300_000,
        incMs: msg.incMs ?? 3_000,
        lastTick: Date.now(),
      };
      rooms.set(msg.roomId, room);
    }

    if (msg.type === "join") {
      if (msg.color === "w") room.white = ws;
      if (msg.color === "b") room.black = ws;
      ws.send(
        JSON.stringify({
          type: "state",
          fen: room.chess.fen(),
          whiteMs: room.whiteMs,
          blackMs: room.blackMs,
          gameOver: room.chess.isGameOver(),
        })
      );
      return;
    }

    if (msg.type === "resign") {
      const winner = ws === room.white ? "0-1" : "1-0";
      const payload = JSON.stringify({ type: "resigned", result: winner });
      room.white?.send(payload);
      room.black?.send(payload);
      return;
    }

    if (msg.type === "move" && msg.uci) {
      const turn = room.chess.turn();
      const senderOk = (turn === "w" && ws === room.white) || (turn === "b" && ws === room.black);
      if (!senderOk) return;

      const now = Date.now();
      const elapsed = now - room.lastTick;
      if (turn === "w") room.whiteMs = Math.max(0, room.whiteMs - elapsed + room.incMs);
      else room.blackMs = Math.max(0, room.blackMs - elapsed + room.incMs);
      room.lastTick = now;

      if (room.whiteMs === 0 || room.blackMs === 0) {
        const timeout = JSON.stringify({
          type: "timeout",
          result: room.whiteMs === 0 ? "0-1" : "1-0",
        });
        room.white?.send(timeout);
        room.black?.send(timeout);
        return;
      }

      const move = room.chess.move({
        from: msg.uci.slice(0, 2),
        to: msg.uci.slice(2, 4),
        promotion: msg.uci[4],
      });
      if (!move) return;

      const payload = JSON.stringify({
        type: "state",
        fen: room.chess.fen(),
        san: move.san,
        whiteMs: room.whiteMs,
        blackMs: room.blackMs,
        gameOver: room.chess.isGameOver(),
      });
      room.white?.send(payload);
      room.black?.send(payload);
    }
  });
});

console.log("Rooklyn WebSocket server listening on ws://localhost:4001");
