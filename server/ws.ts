import { WebSocketServer, WebSocket } from "ws";

interface RoomClient {
  ws: WebSocket;
  color: "w" | "b";
}

const port = Number(process.env.WS_PORT || 3001);
const wss = new WebSocketServer({ port });
const rooms = new Map<string, RoomClient[]>();

function broadcast(room: string, payload: Record<string, unknown>, exclude?: WebSocket) {
  const clients = rooms.get(room) ?? [];
  const raw = JSON.stringify(payload);
  for (const c of clients) {
    if (c.ws !== exclude && c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(raw);
    }
  }
}

wss.on("connection", (ws) => {
  let joinedRoom: string | null = null;

  ws.on("message", (data) => {
    try {
      const msg = JSON.parse(String(data)) as {
        type?: string;
        room?: string;
        uci?: string;
        fen?: string;
        result?: string;
      };
      const room = (msg.room || joinedRoom || "").trim();
      if (!room) return;

      if (msg.type === "join") {
        joinedRoom = room;
        const current = (rooms.get(room) ?? []).filter((c) => c.ws.readyState === WebSocket.OPEN);
        const existing = current.find((c) => c.ws === ws);
        if (!existing) {
          const usedColors = new Set(current.map((c) => c.color));
          const color: "w" | "b" = !usedColors.has("w") ? "w" : "b";
          current.push({ ws, color });
          rooms.set(room, current);
          ws.send(JSON.stringify({ type: current.length >= 2 ? "start" : "joined", room, color }));
          if (current.length >= 2) {
            broadcast(room, { type: "start", room }, ws);
          }
        }
        return;
      }

      if (
        msg.type === "move" ||
        msg.type === "resign" ||
        msg.type === "draw-offer" ||
        msg.type === "draw-accept" ||
        msg.type === "draw-decline" ||
        msg.type === "rematch"
      ) {
        broadcast(room, { ...msg, room }, ws);
      }
    } catch {
      // ignore malformed messages
    }
  });

  ws.on("close", () => {
    if (!joinedRoom) return;
    const remaining = (rooms.get(joinedRoom) ?? []).filter((c) => c.ws !== ws);
    if (remaining.length === 0) rooms.delete(joinedRoom);
    else rooms.set(joinedRoom, remaining);
  });
});

console.log(`Rooklyn WS listening on ws://localhost:${port}`);