"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export default function SettingsPage() {
  const [depth, setDepth] = useState(14);
  const [multiPv, setMultiPv] = useState(3);
  const [autoQueen, setAutoQueen] = useState(true);
  const [saved, setSaved] = useState(false);

  return (
    <div className="p-6 max-w-xl space-y-4">
      <h1 className="text-xl font-semibold">Customization Center</h1>
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 space-y-3 text-xs">
        <label className="flex justify-between items-center">
          <span>Default engine depth</span>
          <input
            type="number"
            min={8}
            max={26}
            value={depth}
            onChange={(e) => setDepth(Number(e.target.value))}
            className="w-20 rounded border border-zinc-700 bg-zinc-950 px-2 py-1"
          />
        </label>
        <label className="flex justify-between items-center">
          <span>MultiPV variations</span>
          <input
            type="number"
            min={1}
            max={5}
            value={multiPv}
            onChange={(e) => setMultiPv(Number(e.target.value))}
            className="w-20 rounded border border-zinc-700 bg-zinc-950 px-2 py-1"
          />
        </label>
        <label className="flex justify-between items-center">
          <span>Auto-promote to Queen</span>
          <input type="checkbox" checked={autoQueen} onChange={(e) => setAutoQueen(e.target.checked)} />
        </label>
        <Button
          size="sm"
          onClick={() => {
            localStorage.setItem("rooklyn:prefs", JSON.stringify({ depth, multiPv, autoQueen }));
            setSaved(true);
          }}
        >
          Save preferences
        </Button>
        {saved && <p className="text-emerald-400">Saved locally.</p>}
      </div>
    </div>
  );
}