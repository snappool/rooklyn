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

type Pane = "board" | "sound" | "engine" | "account";

const PANES: Array<{ id: Pane; label: string }> = [
  { id: "board", label: "Board" },
  { id: "sound", label: "Sound" },
  { id: "engine", label: "Engine" },
  { id: "account", label: "Account" },
];

export default function SettingsPage() {
  const [pane, setPane] = useState<Pane>("board");
  const [prefs, setPrefs] = useState<RooklynPrefs>(DEFAULT_PREFS);
  const [status, setStatus] = useState("");

  useEffect(() => {
    setPrefs(readPrefs());
  }, []);

  function update(patch: Partial<RooklynPrefs>) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    writePrefs(next);
    setStatus("Saved");
  }

  function resetLocal() {
    window.localStorage.removeItem("rooklyn:puzzles-progress");
    window.localStorage.removeItem("rooklyn:lessons-done");
    window.localStorage.removeItem("rooklyn:handles");
    setPrefs(DEFAULT_PREFS);
    writePrefs(DEFAULT_PREFS);
    setStatus("Reset");
  }

  const activeTheme = BOARD_THEMES[prefs.theme];

  return (
    <div className="p-6 max-w-4xl">
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
        <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-zinc-800 p-3 space-y-1">
          <div className="px-2.5 py-2 text-sm font-semibold text-zinc-100">Settings</div>
          {PANES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPane(item.id)}
              className={`w-full text-left rounded-md px-2.5 py-2 text-xs transition-colors ${
                pane === item.id
                  ? "bg-zinc-800 text-[#e0b35a] font-medium border-l-2 border-[#d4a44b]"
                  : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
              }`}
            >
              {item.label}
            </button>
          ))}
        </aside>

        <section className="md:col-span-8 p-5 space-y-4 text-xs">
          {pane === "board" && (
            <>
              <div className="grid grid-cols-4 w-32 h-32 rounded-md overflow-hidden border border-zinc-800">
                {Array.from({ length: 16 }).map((_, i) => {
                  const isLight = (Math.floor(i / 4) + (i % 4)) % 2 === 0;
                  return (
                    <span
                      key={i}
                      style={{
                        backgroundColor: isLight ? activeTheme.light : activeTheme.dark,
                      }}
                    />
                  );
                })}
              </div>

              <div className="grid grid-cols-4 gap-2">
                {(Object.keys(BOARD_THEMES) as BoardThemeKey[]).map((key) => {
                  const t = BOARD_THEMES[key];
                  const active = prefs.theme === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => update({ theme: key })}
                      className={`rounded-md border p-2 text-center space-y-1.5 ${
                        active ? "border-[#d4a44b] bg-[#d4a44b]/12" : "border-zinc-800 hover:bg-zinc-900"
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

              <label className="flex justify-between items-center pt-2 border-t border-zinc-800">
                <span>Auto-queen</span>
                <input
                  type="checkbox"
                  checked={prefs.autoQueen}
                  onChange={(e) => update({ autoQueen: e.target.checked })}
                />
              </label>

              <label className="flex justify-between items-center">
                <span>Collapse sidebar</span>
                <input
                  type="checkbox"
                  checked={prefs.sidebarCollapsed}
                  onChange={(e) => update({ sidebarCollapsed: e.target.checked })}
                />
              </label>
            </>
          )}

          {pane === "sound" && (
            <label className="flex justify-between items-center">
              <span>Move, capture, check audio</span>
              <input
                type="checkbox"
                checked={prefs.sound}
                onChange={(e) => update({ sound: e.target.checked })}
              />
            </label>
          )}

          {pane === "engine" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span>Depth</span>
                <div className="flex items-center gap-2 font-mono">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => update({ depth: Math.max(8, prefs.depth - 1) })}
                  >
                    -
                  </Button>
                  <span className="w-16 text-center">Depth {prefs.depth}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => update({ depth: Math.min(26, prefs.depth + 1) })}
                  >
                    +
                  </Button>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <span>MultiPV</span>
                <div className="flex items-center gap-2 font-mono">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => update({ multiPv: Math.max(1, prefs.multiPv - 1) })}
                  >
                    -
                  </Button>
                  <span className="w-16 text-center">{prefs.multiPv}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => update({ multiPv: Math.min(5, prefs.multiPv + 1) })}
                  >
                    +
                  </Button>
                </div>
              </div>
            </div>
          )}

          {pane === "account" && (
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Clear local progress and linked handles</span>
              <Button size="sm" variant="outline" onClick={resetLocal}>
                Reset
              </Button>
            </div>
          )}

          {status && <div className="text-zinc-400 font-mono pt-2">{status}</div>}
        </section>
      </div>
    </div>
  );
}