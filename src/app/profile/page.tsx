export default function ProfilePage() {
  const platforms = [
    { name: "Rooklyn", note: "Internal platform rating (tracked separately)" },
    { name: "Chess.com", note: "Connect username in Settings to sync separately" },
    { name: "Lichess", note: "Connect username in Settings to sync separately" },
  ];
  return (
    <div className="p-6 max-w-4xl space-y-4">
      <h1 className="text-xl font-semibold">Player Profile</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {platforms.map((p) => (
          <div key={p.name} className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 space-y-1">
            <h2 className="text-sm font-semibold">{p.name}</h2>
            <p className="text-xs text-zinc-400">{p.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}