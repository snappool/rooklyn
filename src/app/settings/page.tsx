"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  BOARD_THEMES,
  DEFAULT_PREFS,
  readPrefs,
  writePrefs,
  type BoardThemeKey,
  type RooklynPrefs,
} from "@/lib/prefs/store";

export default function SettingsPage() {
  const [prefs, setPrefs] = useState<RooklynPrefs>(DEFAULT_PREFS);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setPrefs(readPrefs());
  }, []);

  function update(patch: Partial<RooklynPrefs>) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    writePrefs(next);
    setSaved(true);
  }

  return (
    <div className="p-6 max-w-xl space-y-4">
      <h1 className="text-xl font-semibold">Settings</h1>
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 space-y-4 text-xs">
        <div className="space-y-2">
          <div className="text-zinc-400">Board</div>
          <div className="grid grid-cols-4 gap-2">
            {(Object.keys(BOARD_THEMES) as BoardThemeKey[]).map((key) => {
              const t = BOARD_THEMES[key];
              const active = prefs.theme === key;
              return (
                <button
                  key={key}
                  onClick={() => update({ theme: key })}
                  className={`rounded-md border p-2 text-center space-y-1.5 ${
                    active ? "border-zinc-200 bg-zinc-800" : "border-zinc-800 hover:bg-zinc-900"
                  }`}
                >
                  <div className="grid grid-cols-2 h-6 rounded overflow-hidden">
                    <span style={{ backgroundColor: t.light }} />
                    <span style={{ backgroundColor: t.dark }} />
                  </div>
                  <div className="text-zinc-200">{t.label}</div>
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex justify-between items-center">
          <span>Depth</span>
          <input
            type="number"
            min={8}
            max={26}
            value={prefs.depth}
            onChange={(e) => update({ depth: Number(e.target.value) })}
            className="w-20 rounded border border-zinc-700 bg-zinc-950 px-2 py-1"
          />
        </label>

        <label className="flex justify-between items-center">
          <span>MultiPV</span>
          <input
            type="number"
            min={1}
            max={5}
            value={prefs.multiPv}
            onChange={(e) => update({ multiPv: Number(e.target.value) })}
            className="w-20 rounded border border-zinc-700 bg-zinc-950 px-2 py-1"
          />
        </label>

        <label className="flex justify-between items-center">
          <span>Auto-queen</span>
          <input
            type="checkbox"
            checked={prefs.autoQueen}
            onChange={(e) => update({ autoQueen: e.target.checked })}
          />
        </label>

        <div className="flex items-center gap-3">
          <Button
            size="sm"
            onClick={() => {
              writePrefs(prefs);
              setSaved(true);
            }}
          >
            Save
          </Button>
          {saved && <span className="text-emerald-400">Saved</span>}
        </div>
      </div>
    </div>
  );
}