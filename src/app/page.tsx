import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div className="p-6 lg:p-10 max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Rooklyn</h1>
      <p className="text-sm text-zinc-400">
        Play anywhere. Import everywhere. Analyze deeply. Learn continuously.
      </p>
      <div className="flex flex-wrap gap-3 pt-2">
        <Link href="/analyze">
          <Button>Open Universal Analyzer</Button>
        </Link>
        <Link href="/play">
          <Button variant="outline">Play Chess</Button>
        </Link>
      </div>
    </div>
  );
}
