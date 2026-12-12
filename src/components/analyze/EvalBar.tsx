"use client";

export function EvalBar({
  evalCp,
  mateIn,
}: {
  evalCp: number | null;
  mateIn: number | null;
}) {
  let whitePct = 50;
  let label = "0.0";

  if (mateIn !== null) {
    whitePct = mateIn > 0 ? 100 : 0;
    label = `M${Math.abs(mateIn)}`;
  } else if (evalCp !== null) {
    const pawns = evalCp / 100;
    whitePct = Math.max(4, Math.min(96, 50 + 50 * Math.tanh(pawns / 4)));
    label = pawns > 0 ? `+${pawns.toFixed(1)}` : pawns.toFixed(1);
  }

  return (
    <div className="relative w-7 h-[320px] sm:h-[420px] rounded overflow-hidden bg-zinc-800 border border-zinc-700 shrink-0 select-none">
      <div
        className="absolute bottom-0 inset-x-0 bg-zinc-100 transition-all duration-300"
        style={{ height: `${whitePct}%` }}
      />
      <span
        className={`absolute inset-x-0 text-[10px] font-mono font-semibold text-center ${
          whitePct >= 50 ? "bottom-1 text-zinc-900" : "top-1 text-zinc-100"
        }`}
      >
        {label}
      </span>
    </div>
  );
}
