/// <reference lib="webworker" />

export interface EngineLine {
  multiPv: number;
  depth: number;
  nodes: number;
  evalCp: number | null;
  mateIn: number | null;
  pv: string[];
}

const engine = new Worker("/engine/stockfish.js");
engine.postMessage("uci");

engine.onmessage = (event: MessageEvent<string>) => {
  const line = String(event.data);
  if (line.startsWith("info ") && line.includes(" pv ")) {
    const depth = Number(line.match(/\bdepth (\d+)/)?.[1] ?? 0);
    const nodes = Number(line.match(/\bnodes (\d+)/)?.[1] ?? 0);
    const multiPv = Number(line.match(/\bmultipv (\d+)/)?.[1] ?? 1);
    const cpMatch = line.match(/\bscore cp (-?\d+)/);
    const mateMatch = line.match(/\bscore mate (-?\d+)/);
    const pv = (line.split(" pv ")[1] ?? "").trim().split(/\s+/);
    const parsed: EngineLine = {
      multiPv,
      depth,
      nodes,
      evalCp: cpMatch ? Number(cpMatch[1]) : null,
      mateIn: mateMatch ? Number(mateMatch[1]) : null,
      pv,
    };
    self.postMessage({ type: "info", line: parsed });
  } else if (line.startsWith("bestmove ")) {
    self.postMessage({ type: "bestmove", bestmove: line.split(/\s+/)[1] });
  }
};

self.onmessage = (event: MessageEvent<{ cmd: string }>) => {
  engine.postMessage(event.data.cmd);
};
