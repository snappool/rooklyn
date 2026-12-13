import Link from "next/link";

const CARDS = [
  { href: "/play", title: "Play" },
  { href: "/analyze", title: "Analyze" },
  { href: "/games", title: "Games" },
  { href: "/puzzles", title: "Puzzles" },
  { href: "/openings", title: "Openings" },
  { href: "/learn", title: "Learn" },
];

export default function HomePage() {
  return (
    <div className="p-6 max-w-4xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Rooklyn</h1>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {CARDS.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-5 text-sm font-medium hover:bg-zinc-800/70 transition-colors"
          >
            {c.title}
          </Link>
        ))}
      </div>
    </div>
  );
}