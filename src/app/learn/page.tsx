const TRACKS = [
  { title: "Opening Principles", summary: "Center control, rapid development, and early king safety." },
  { title: "Tactical Motifs", summary: "Forks, pins, skewers, discovered attacks, and deflection." },
  { title: "King & Pawn Endgames", summary: "Opposition, key squares, triangulation, and passed pawns." },
  { title: "Rook Endgames", summary: "Lucena, Philidor, active rooks, and cutting off the king." },
];

export default function LearnPage() {
  return (
    <div className="p-6 max-w-4xl space-y-4">
      <h1 className="text-xl font-semibold">Learning Center</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {TRACKS.map((t) => (
          <div key={t.title} className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 space-y-1">
            <h2 className="text-sm font-semibold">{t.title}</h2>
            <p className="text-xs text-zinc-400">{t.summary}</p>
          </div>
        ))}
      </div>
    </div>
  );
}