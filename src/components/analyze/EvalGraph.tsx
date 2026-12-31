"use client";

import React from "react";

type EvalInput =
  | number
  | null
  | undefined
  | { cp?: number | null; score?: number | null; eval?: number | null };

export interface EvalGraphProps {
  evals?: EvalInput[];
  points?: EvalInput[];
  currentPly?: number;
  ply?: number;
  onSelectPly?: (ply: number) => void;
  onSelect?: (ply: number) => void;
  height?: number;
}

function toCp(v: EvalInput): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (v && typeof v === "object") {
    const n = v.cp ?? v.score ?? v.eval;
    if (typeof n === "number" && Number.isFinite(n)) return n;
  }
  return 0;
}

export function EvalGraph({
  evals,
  points,
  currentPly,
  ply,
  onSelectPly,
  onSelect,
  height = 88,
}: EvalGraphProps) {
  const raw = Array.isArray(evals) && evals.length > 0 ? evals : Array.isArray(points) ? points : [];
  const activePly = currentPly ?? ply ?? 0;
  const handleSelect = onSelectPly ?? onSelect;

  const width = 400;
  const mid = height / 2;
  const count = Math.max(raw.length, 1);

  const clampCp = (cp: number) => Math.max(-600, Math.min(600, cp));
  const toY = (cp: number) => mid - (clampCp(cp) / 600) * (mid - 4);
  const toX = (i: number) => (count <= 1 ? width / 2 : (i / (count - 1)) * width);

  const pts = raw.map((v, i) => {
    const cp = toCp(v);
    return { i, x: toX(i), y: toY(cp), cp };
  });

  const linePath = pts
    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    pts.length > 0
      ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${mid} L ${pts[0].x.toFixed(1)} ${mid} Z`
      : "";

  const activePoint = pts[Math.max(0, Math.min(pts.length - 1, activePly))] ?? null;

  return (
    <div className="w-full rounded-lg border border-[#27272a] bg-[#09090b] p-1.5 select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full cursor-pointer overflow-hidden rounded"
        style={{ height }}
        onClick={(e) => {
          if (!handleSelect || pts.length === 0) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          handleSelect(Math.round(ratio * (pts.length - 1)));
        }}
      >
        <defs>
          <clipPath id="rooklyn-eval-white">
            <rect x="0" y="0" width={width} height={mid} />
          </clipPath>
          <clipPath id="rooklyn-eval-black">
            <rect x="0" y={mid} width={width} height={mid} />
          </clipPath>
        </defs>

        <rect x="0" y="0" width={width} height={mid} fill="#1c1c20" />
        <rect x="0" y={mid} width={width} height={mid} fill="#140e0c" />

        {areaPath && (
          <>
            <path d={areaPath} fill="#f3f3f3" fillOpacity="0.9" clipPath="url(#rooklyn-eval-white)" />
            <path d={areaPath} fill="#4a4a4a" fillOpacity="0.95" clipPath="url(#rooklyn-eval-black)" />
          </>
        )}

        <line x1="0" y1={mid} x2={width} y2={mid} stroke="#6b5344" strokeWidth="1" strokeDasharray="3 3" />

        {linePath && <path d={linePath} fill="none" stroke="#c8b8a2" strokeWidth="1.25" />}

        {activePoint && (
          <g>
            <line
              x1={activePoint.x}
              y1="0"
              x2={activePoint.x}
              y2={height}
              stroke="#81b64c"
              strokeWidth="1.5"
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="3.5"
              fill={activePoint.cp >= 0 ? "#ffffff" : "#262626"}
              stroke="#81b64c"
              strokeWidth="1.75"
            />
          </g>
        )}
      </svg>
    </div>
  );
}

export default EvalGraph;