"use client";

interface GraphPoint {
  ply: number;
  evalCp: number;
  label?: string;
}

interface EvalGraphProps {
  points: GraphPoint[];
  activePly: number;
  onSelectPly: (ply: number) => void;
}

const DOT_COLOR: Record<string, string> = {
  Brilliant: "#1bada6",
  Great: "#5c8bb0",
  Blunder: "#ca3431",
  Mistake: "#e58f2a",
  Inaccuracy: "#f0c15c",
};

function clampCp(cp: number): number {
  return Math.max(-600, Math.min(600, cp));
}

export function EvalGraph({ points, activePly, onSelectPly }: EvalGraphProps) {
  if (points.length < 2) return null;

  const w = 420;
  const h = 92;
  const mid = h / 2;
  const maxIdx = Math.max(1, points.length - 1);

  const coords = points.map((p, i) => {
    const x = (i / maxIdx) * w;
    const norm = clampCp(p.evalCp) / 600; // -1..1
    const y = mid - norm * (mid - 8);
    return { ...p, x, y };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L${w},${mid} L0,${mid} Z`;

  return (
    <div className="rounded-lg border border-[#3a2620] bg-[#160f0d] p-2">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-[92px] cursor-pointer select-none"
        role="img"
        aria-label="Evaluation graph"
      >
        {/* Center equality line */}
        <line x1={0} y1={mid} x2={w} y2={mid} stroke="#4a3129" strokeWidth={1} strokeDasharray="3 3" />

        {/* Maple fill for advantage graph */}
        <path d={areaPath} fill="#e5c99f" fillOpacity={0.18} />
        <path d={linePath} fill="none" stroke="#e5c99f" strokeWidth={1.8} />

        {/* Active ply marker */}
        {coords
          .filter((c) => c.ply === activePly)
          .map((c) => (
            <line
              key={`active-${c.ply}`}
              x1={c.x}
              y1={0}
              x2={c.x}
              y2={h}
              stroke="#d4a44b"
              strokeWidth={1.5}
              strokeOpacity={0.85}
            />
          ))}

        {/* Notable move dots */}
        {coords.map((c) => {
          const fill = c.label ? DOT_COLOR[c.label] : undefined;
          return (
            <g key={c.ply} onClick={() => onSelectPly(c.ply)}>
              <rect
                x={Math.max(0, c.x - 4)}
                y={0}
                width={8}
                height={h}
                fill="transparent"
              />
              {fill && (
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={c.ply === activePly ? 4.2 : 3}
                  fill={fill}
                  stroke="#160f0d"
                  strokeWidth={1}
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}