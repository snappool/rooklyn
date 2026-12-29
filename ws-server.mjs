import { WebSocketServer } from "ws";

const port = Number(process.env.PORT || 3001);
const wss = new WebSocketServer({ port });
const rooms = new Map(); // roomCode -> Set<ws>

wss.on("connection", (ws) => {
  let currentRoom = null;

  ws.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    const room = (msg.room || "rooklyn-1").trim();
    if (!rooms.has(room)) rooms.set(room, new Set());

    if (currentRoom !== room) {
      if (currentRoom && rooms.has(currentRoom)) {
        rooms.get(currentRoom).delete(ws);
      }
      currentRoom = room;
      rooms.get(room).add(ws);
    }

    // Relay to everyone else in the same room
    for (const client of rooms.get(room)) {
      if (client !== ws && client.readyState === 1) {
        client.send(JSON.stringify(msg));
      }
    }
  });

  ws.on("close", () => {
    if (currentRoom && rooms.has(currentRoom)) {
      rooms.get(currentRoom).delete(ws);
      if (rooms.get(currentRoom).size === 0) rooms.delete(currentRoom);
    }
  });
});

console.log(`Rooklyn WS relay running on ws://localhost:${port}`);