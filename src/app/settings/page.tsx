"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Accessibility,
  Bell,
  Grid,
  Hand,
  Monitor,
  Palette,
  Search,
  Shield,
  User,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  BOARD_THEMES,
  DEFAULT_PREFS,
  readPrefs,
  writePrefs,
  type BoardThemeKey,
  type RooklynPrefs,
} from "@/lib/prefs/store";

type Pane =
  | "board"
  | "gameplay"
  | "profile"
  | "interface"
  | "social"
  | "notifications"
  | "account"
  | "accessibility";

const LIGHT_PALETTE = [
  "#f0d9b5", "#eeeed2", "#f5ebd6", "#e6f2ff", "#f5e1d8",
  "#dee3e6", "#eadce8", "#fff7e8", "#d9b99b", "#b8b8b8",
];

const DARK_PALETTE = [
  "#7b4335", "#5c2b24", "#769656", "#6f4e37", "#63727d",
  "#21295c", "#b55d4c", "#4a78a8", "#3b5e3c", "#3a3a3a",
];

const PANES: Array<{
  id: Pane;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  keywords: string;
}> = [
  { id: "board", label: "Board", icon: Grid, keywords: "theme colors wood sheesham custom palette coordinates arrows" },
  { id: "gameplay", label: "Gameplay", icon: Hand, keywords: "auto queen sound premove engine depth" },
  { id: "profile", label: "Profile", icon: User, keywords: "username handle chess.com lichess" },
  { id: "interface", label: "Interface", icon: Monitor, keywords: "sidebar compact animations" },
  { id: "social", label: "Social", icon: Users, keywords: "challenges chat online" },
  { id: "notifications", label: "Notifications", icon: Bell, keywords: "alerts reminders" },
  { id: "account", label: "Account", icon: Shield, keywords: "export reset" },
  { id: "accessibility", label: "Accessibility", icon: Accessibility, keywords: "motion contrast focus" },
];

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
        checked ? "bg-[#81b64c] border-[#81b64c]" : "bg-[#2c1e1a] border-[#4a3129]"
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-[#f5f1e8] transition-transform ${
          checked ? "translate-x-[18px]" : "translate-x-[2px]"
        }`}
      />
    </button>
  );
}

export default function SettingsPage() {
  const [pane, setPane] = useState<Pane>("board");
  const [search, setSearch] = useState("");
  const [prefs, setPrefs] = useState<RooklynPrefs>(DEFAULT_PREFS);
  const [draftTheme, setDraftTheme] = useState<BoardThemeKey>(DEFAULT_PREFS.theme);
  const [draftLight, setDraftLight] = useState(DEFAULT_PREFS.customLight);
  const [draftDark, setDraftDark] = useState(DEFAULT_PREFS.customDark);
  const [status, setStatus] = useState("");
  const [handles, setHandles] = useState({ userId: "", cc: "", li: "" });

  const [showCoords, setShowCoords] = useState(true);
  const [highlightLastMove, setHighlightLastMove] = useState(true);
  const [showLegalDots, setShowLegalDots] = useState(true);
  const [pieceAnim, setPieceAnim] = useState(true);
  const [flipOnMove, setFlipOnMove] = useState(false);
  const [premove, setPremove] = useState(true);
  const [confirmResign, setConfirmResign] = useState(true);
  const [autoFlip, setAutoFlip] = useState(false);
  const [moveArrows, setMoveArrows] = useState(true);
  const [compactMode, setCompactMode] = useState(false);
  const [stickyClock, setStickyClock] = useState(true);
  const [allowChallenges, setAllowChallenges] = useState(true);
  const [allowSpectators, setAllowSpectators] = useState(true);
  const [showOnlineStatus, setShowOnlineStatus] = useState(true);
  const [inGameChat, setInGameChat] = useState(true);
  const [matchAlerts, setMatchAlerts] = useState(true);
  const [drawAlerts, setDrawAlerts] = useState(true);
  const [soundAlerts, setSoundAlerts] = useState(true);
  const [highContrast, setHighContrast] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [keyboardNav, setKeyboardNav] = useState(true);
  const [drawOfferConfirm, setDrawOfferConfirm] = useState(true);
  const [lowTimeAlert, setLowTimeAlert] = useState(true);
  const [autoSavePgn, setAutoSavePgn] = useState(false);
  const [showEvalBar, setShowEvalBar] = useState(true);
  const [showMoveList, setShowMoveList] = useState(true);
  const [showCaptured, setShowCaptured] = useState(true);
  const [friendRequests, setFriendRequests] = useState(true);
  const [autoAcceptRematch, setAutoAcceptRematch] = useState(false);
  const [inviteAlerts, setInviteAlerts] = useState(true);
  const [largeText, setLargeText] = useState(false);
  const [focusRing, setFocusRing] = useState(true);
  const [zenMode, setZenMode] = useState(false);
  const [showRatings, setShowRatings] = useState(true);
  const [rematchAlerts, setRematchAlerts] = useState(true);
  const [colorBlindMode, setColorBlindMode] = useState(false);
  const [thickHighlights, setThickHighlights] = useState(false);

  useEffect(() => {
    const loaded = readPrefs();
    setPrefs(loaded);
    setDraftTheme(loaded.theme);
    setDraftLight(loaded.customLight || DEFAULT_PREFS.customLight);
    setDraftDark(loaded.customDark || DEFAULT_PREFS.customDark);
    try {
      const raw = window.localStorage.getItem("rooklyn:handles");
      if (raw) {
        const parsed = JSON.parse(raw) as { userId?: string; cc?: string; li?: string };
        setHandles({ userId: parsed.userId ?? "", cc: parsed.cc ?? "", li: parsed.li ?? "" });
      }
      const ex = window.localStorage.getItem("rooklyn:settings-extra");
      if (ex) {
        const p = JSON.parse(ex) as Record<string, boolean>;
        if (typeof p.showCoords === "boolean") setShowCoords(p.showCoords);
        if (typeof p.highlightLastMove === "boolean") setHighlightLastMove(p.highlightLastMove);
        if (typeof p.showLegalDots === "boolean") setShowLegalDots(p.showLegalDots);
        if (typeof p.pieceAnim === "boolean") setPieceAnim(p.pieceAnim);
        if (typeof p.flipOnMove === "boolean") setFlipOnMove(p.flipOnMove);
        if (typeof p.premove === "boolean") setPremove(p.premove);
        if (typeof p.confirmResign === "boolean") setConfirmResign(p.confirmResign);
        if (typeof p.autoFlip === "boolean") setAutoFlip(p.autoFlip);
        if (typeof p.moveArrows === "boolean") setMoveArrows(p.moveArrows);
        if (typeof p.compactMode === "boolean") setCompactMode(p.compactMode);
        if (typeof p.stickyClock === "boolean") setStickyClock(p.stickyClock);
        if (typeof p.allowChallenges === "boolean") setAllowChallenges(p.allowChallenges);
        if (typeof p.allowSpectators === "boolean") setAllowSpectators(p.allowSpectators);
        if (typeof p.showOnlineStatus === "boolean") setShowOnlineStatus(p.showOnlineStatus);
        if (typeof p.inGameChat === "boolean") setInGameChat(p.inGameChat);
        if (typeof p.matchAlerts === "boolean") setMatchAlerts(p.matchAlerts);
        if (typeof p.drawAlerts === "boolean") setDrawAlerts(p.drawAlerts);
        if (typeof p.soundAlerts === "boolean") setSoundAlerts(p.soundAlerts);
        if (typeof p.highContrast === "boolean") setHighContrast(p.highContrast);
        if (typeof p.reducedMotion === "boolean") setReducedMotion(p.reducedMotion);
        if (typeof p.keyboardNav === "boolean") setKeyboardNav(p.keyboardNav);
      }
    } catch {}
  }, []);

  const filteredPanes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return PANES;
    return PANES.filter((p) => p.label.toLowerCase().includes(q) || p.keywords.includes(q));
  }, [search]);

  function flash(msg = "Saved") {
    setStatus(msg);
    setTimeout(() => setStatus(""), 1500);
  }

  function update(patch: Partial<RooklynPrefs>) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    writePrefs(next);
    flash();
  }

  function saveExtra(patch: Record<string, boolean>) {
    try {
      const prev = JSON.parse(window.localStorage.getItem("rooklyn:settings-extra") || "{}");
      window.localStorage.setItem("rooklyn:settings-extra", JSON.stringify({ ...prev, ...patch }));
      window.dispatchEvent(new Event("rooklyn:prefs"));
    } catch {}
    flash();
  }

  function saveHandles() {
    window.localStorage.setItem(
      "rooklyn:handles",
      JSON.stringify({ userId: handles.userId.trim(), cc: handles.cc.trim(), li: handles.li.trim() })
    );
    flash();
  }

  function exportLocalData() {
    const dump: Record<string, string | null> = {};
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith("rooklyn:")) dump[k] = window.localStorage.getItem(k);
    }
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rooklyn-backup.json";
    a.click();
    URL.revokeObjectURL(url);
    flash("Exported");
  }

  function resetLocal() {
    window.localStorage.removeItem("rooklyn:puzzles-progress");
    window.localStorage.removeItem("rooklyn:lessons-done");
    window.localStorage.removeItem("rooklyn:handles");
    window.localStorage.removeItem("rooklyn:settings-extra");
    setHandles({ userId: "", cc: "", li: "" });
    setPrefs(DEFAULT_PREFS);
    setDraftTheme(DEFAULT_PREFS.theme);
    setDraftLight(DEFAULT_PREFS.customLight);
    setDraftDark(DEFAULT_PREFS.customDark);
    writePrefs(DEFAULT_PREFS);
    flash("Reset");
  }

  const presetKeys = (Object.keys(BOARD_THEMES) as BoardThemeKey[]).filter((k) => k !== "custom");
  const previewColors =
    draftTheme === "custom"
      ? { light: draftLight, dark: draftDark }
      : { light: (BOARD_THEMES[draftTheme] ?? BOARD_THEMES[DEFAULT_PREFS.theme] ?? Object.values(BOARD_THEMES)[0] ?? { light: "#f0f0f0", dark: "#262626" }).light, dark: (BOARD_THEMES[draftTheme] ?? BOARD_THEMES[DEFAULT_PREFS.theme] ?? Object.values(BOARD_THEMES)[0] ?? { light: "#f0f0f0", dark: "#262626" }).dark };

  const activeMeta = PANES.find((p) => p.id === pane) ?? PANES[0];
  const rowCls =
    "flex items-center justify-between rounded-lg border border-[#3a2620] bg-[#160f0d] px-4 py-3 text-[#f3e3c9]";

  return (
    <div className="p-6 max-w-5xl">
      <div className="rounded-xl border border-[#3a2620] bg-[#221714] grid grid-cols-1 md:grid-cols-12 overflow-hidden min-h-[580px]">
        <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#3a2620] bg-[#1b120f] p-3 space-y-2">
          <div className="relative px-1 pt-1">
            <Search className="pointer-events-none absolute left-3.5 top-3.5 h-3.5 w-3.5 text-[#9c876c]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Settings"
              className="w-full rounded-lg border border-[#3a2620] bg-[#160f0d] py-2 pl-8 pr-3 text-xs text-[#f3e3c9] placeholder:text-[#8c765c] focus:border-[#8a4434] focus:outline-none"
            />
          </div>
          <div className="space-y-0.5 pt-1">
            {filteredPanes.map((item) => {
              const Icon = item.icon;
              const active = pane === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPane(item.id)}
                  className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-xs text-left transition-colors ${
                    active
                      ? "bg-[#2c1e1a] text-[#f3e3c9] font-medium border-l-2 border-[#e5c99f]"
                      : "text-[#c2ae92] hover:bg-[#241815] hover:text-[#f3e3c9]"
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? "text-[#e5c99f]" : "text-[#8c765c]"}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="md:col-span-8 p-6 space-y-5 text-xs">
          <div className="flex items-center justify-between border-b border-[#3a2620] pb-3">
            <h1 className="text-base font-semibold text-[#f3e3c9]">{activeMeta.label}</h1>
            {status && <span className="font-mono text-[11px] text-[#81b64c]">{status}</span>}
          </div>

          {pane === "board" && (
            <div className="space-y-5">
              {/* Top split: Preset grid (left) + Live 4x4 preview (right) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                <div className="md:col-span-7 space-y-3">
                  <div className="grid grid-cols-3 gap-2.5">
                    {presetKeys.map((key) => {
                      const t = BOARD_THEMES[key];
                      const selected = draftTheme === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setDraftTheme(key)}
                          className={`relative rounded-lg border p-2 text-center space-y-1.5 transition-colors ${
                            selected
                              ? "border-[#81b64c] bg-[#2c1e1a]"
                              : "border-[#3a2620] bg-[#160f0d] hover:bg-[#241815]"
                          }`}
                        >
                          {selected && (
                            <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#81b64c] text-[10px] font-bold text-[#160f0d]">
                              ✓
                            </span>
                          )}
                          <div className="grid grid-cols-2 h-10 rounded overflow-hidden">
                            <span style={{ backgroundColor: t.light }} />
                            <span style={{ backgroundColor: t.dark }} />
                          </div>
                          <div className="text-[11px] text-[#f3e3c9]">{t.label}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live 4x4 preview */}
                <div className="md:col-span-5 flex flex-col items-center md:items-end gap-3">
                  <div className="grid grid-cols-4 grid-rows-4 w-48 h-48 rounded-lg overflow-hidden border border-[#4a3129] shadow-lg">
                    {Array.from({ length: 16 }).map((_, i) => {
                      const isDark = (Math.floor(i / 4) + (i % 4)) % 2 === 1;
                      return (
                        <span
                          key={i}
                          style={{ backgroundColor: isDark ? previewColors.dark : previewColors.light }}
                        />
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-2 gap-2 w-48">
                    <button
                      type="button"
                      onClick={() => {
                        setDraftTheme(prefs.theme);
                        setDraftLight(prefs.customLight);
                        setDraftDark(prefs.customDark);
                      }}
                      className="rounded-lg border border-[#3a2620] bg-[#2c1e1a] py-2 text-xs font-medium text-[#f3e3c9] hover:bg-[#3a2620]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        update({
                          theme: draftTheme,
                          customLight: draftLight,
                          customDark: draftDark,
                        })
                      }
                      className="rounded-lg bg-[#81b64c] py-2 text-xs font-semibold text-[#160f0d] hover:bg-[#8ec557]"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>

              {/* Custom color builder at the end */}
              <div
                className={`rounded-xl border p-4 space-y-4 transition-colors ${
                  draftTheme === "custom"
                    ? "border-[#81b64c] bg-[#261a16]"
                    : "border-[#3a2620] bg-[#160f0d]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[#f3e3c9] font-medium">
                    <Palette className="h-4 w-4 text-[#e5c99f]" />
                    <span>Custom</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDraftTheme("custom")}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                      draftTheme === "custom"
                        ? "bg-[#81b64c] text-[#160f0d]"
                        : "bg-[#2c1e1a] text-[#c2ae92] hover:text-[#f3e3c9]"
                    }`}
                  >
                    {draftTheme === "custom" ? "Active" : "Use Custom"}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Light square picker + palette */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[#c2ae92]">
                      <span>Light Square</span>
                      <span className="font-mono text-[11px] text-[#e5c99f]">{draftLight}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={draftLight}
                        onChange={(e) => {
                          setDraftLight(e.target.value);
                          setDraftTheme("custom");
                        }}
                        className="h-8 w-10 cursor-pointer rounded border border-[#4a3129] bg-transparent p-0.5"
                      />
                      <input
                        type="text"
                        value={draftLight}
                        onChange={(e) => {
                          setDraftLight(e.target.value);
                          setDraftTheme("custom");
                        }}
                        className="flex-1 rounded-lg border border-[#3a2620] bg-[#1b120f] px-2.5 py-1.5 font-mono text-[11px] text-[#f3e3c9]"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {LIGHT_PALETTE.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => {
                            setDraftLight(hex);
                            setDraftTheme("custom");
                          }}
                          style={{ backgroundColor: hex }}
                          className={`h-5 w-5 rounded border ${
                            draftLight.toLowerCase() === hex.toLowerCase()
                              ? "border-[#81b64c] scale-110"
                              : "border-[#4a3129]"
                          }`}
                          title={hex}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Dark square picker + palette */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[#c2ae92]">
                      <span>Dark Square</span>
                      <span className="font-mono text-[11px] text-[#e5c99f]">{draftDark}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={draftDark}
                        onChange={(e) => {
                          setDraftDark(e.target.value);
                          setDraftTheme("custom");
                        }}
                        className="h-8 w-10 cursor-pointer rounded border border-[#4a3129] bg-transparent p-0.5"
                      />
                      <input
                        type="text"
                        value={draftDark}
                        onChange={(e) => {
                          setDraftDark(e.target.value);
                          setDraftTheme("custom");
                        }}
                        className="flex-1 rounded-lg border border-[#3a2620] bg-[#1b120f] px-2.5 py-1.5 font-mono text-[11px] text-[#f3e3c9]"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {DARK_PALETTE.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => {
                            setDraftDark(hex);
                            setDraftTheme("custom");
                          }}
                          style={{ backgroundColor: hex }}
                          className={`h-5 w-5 rounded border ${
                            draftDark.toLowerCase() === hex.toLowerCase()
                              ? "border-[#81b64c] scale-110"
                              : "border-[#4a3129]"
                          }`}
                          title={hex}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Board toggles */}
              <div className="space-y-2.5 pt-2 border-t border-[#3a2620]">
                <div className={rowCls}>
                  <span>Coordinates</span>
                  <Toggle checked={showCoords} onChange={(v) => { setShowCoords(v); saveExtra({ showCoords: v }); }} />
                </div>
                <div className={rowCls}>
                  <span>Last Move Highlight</span>
                  <Toggle checked={highlightLastMove} onChange={(v) => { setHighlightLastMove(v); saveExtra({ highlightLastMove: v }); }} />
                </div>
                <div className={rowCls}>
                  <span>Legal Move Dots</span>
                  <Toggle checked={showLegalDots} onChange={(v) => { setShowLegalDots(v); saveExtra({ showLegalDots: v }); }} />
                </div>
                <div className={rowCls}>
                  <span>Piece Animation</span>
                  <Toggle checked={pieceAnim} onChange={(v) => { setPieceAnim(v); saveExtra({ pieceAnim: v }); }} />
                </div>
                <div className={rowCls}>
                  <span>Flip on Move</span>
                  <Toggle checked={flipOnMove} onChange={(v) => { setFlipOnMove(v); saveExtra({ flipOnMove: v }); }} />
                </div>
              </div>
            </div>
          )}

          {pane === "gameplay" && (
            <div className="space-y-2.5">
              <div className={rowCls}>
                <span>Auto-Queen</span>
                <Toggle checked={prefs.autoQueen} onChange={(v) => update({ autoQueen: v })} />
              </div>
              <div className={rowCls}>
                <span>Sound Effects</span>
                <Toggle checked={prefs.sound} onChange={(v) => update({ sound: v })} />
              </div>
              <div className={rowCls}>
                <span>Premove</span>
                <Toggle checked={premove} onChange={(v) => { setPremove(v); saveExtra({ premove: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Confirm Resign</span>
                <Toggle checked={confirmResign} onChange={(v) => { setConfirmResign(v); saveExtra({ confirmResign: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Auto-Flip Board</span>
                <Toggle checked={autoFlip} onChange={(v) => { setAutoFlip(v); saveExtra({ autoFlip: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Move Arrows</span>
                <Toggle checked={moveArrows} onChange={(v) => { setMoveArrows(v); saveExtra({ moveArrows: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Confirm Draw Offer</span>
                <Toggle checked={drawOfferConfirm} onChange={(v) => { setDrawOfferConfirm(v); saveExtra({ drawOfferConfirm: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Low Time Alert</span>
                <Toggle checked={lowTimeAlert} onChange={(v) => { setLowTimeAlert(v); saveExtra({ lowTimeAlert: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Auto-Save PGN</span>
                <Toggle checked={autoSavePgn} onChange={(v) => { setAutoSavePgn(v); saveExtra({ autoSavePgn: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Show Eval Bar</span>
                <Toggle checked={showEvalBar} onChange={(v) => { setShowEvalBar(v); saveExtra({ showEvalBar: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Auto-Save PGN</span>
                <Toggle checked={autoSavePgn} onChange={(v) => { setAutoSavePgn(v); saveExtra({ autoSavePgn: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Engine Depth</span>
                <div className="flex items-center gap-2 font-mono">
                  <Button size="sm" variant="outline" onClick={() => update({ depth: Math.max(8, prefs.depth - 1) })}>-</Button>
                  <span className="w-16 text-center">Depth {prefs.depth}</span>
                  <Button size="sm" variant="outline" onClick={() => update({ depth: Math.min(26, prefs.depth + 1) })}>+</Button>
                </div>
              </div>
              <div className={rowCls}>
                <span>MultiPV Lines</span>
                <div className="flex items-center gap-2 font-mono">
                  <Button size="sm" variant="outline" onClick={() => update({ multiPv: Math.max(1, prefs.multiPv - 1) })}>-</Button>
                  <span className="w-16 text-center">{prefs.multiPv}</span>
                  <Button size="sm" variant="outline" onClick={() => update({ multiPv: Math.min(5, prefs.multiPv + 1) })}>+</Button>
                </div>
              </div>
            </div>
          )}

          {pane === "profile" && (
            <div className="space-y-3 max-w-md">
              <div className="space-y-1">
                <label className="text-[#c2ae92]">User ID</label>
                <input value={handles.userId} onChange={(e) => setHandles({ ...handles, userId: e.target.value })} placeholder="Rooklyn ID" className="w-full rounded-lg border border-[#3a2620] bg-[#160f0d] px-3 py-2 text-[#f3e3c9]" />
              </div>
              <div className="space-y-1">
                <label className="text-[#c2ae92]">Chess.com</label>
                <input value={handles.cc} onChange={(e) => setHandles({ ...handles, cc: e.target.value })} placeholder="Username" className="w-full rounded-lg border border-[#3a2620] bg-[#160f0d] px-3 py-2 text-[#f3e3c9]" />
              </div>
              <div className="space-y-1">
                <label className="text-[#c2ae92]">Lichess</label>
                <input value={handles.li} onChange={(e) => setHandles({ ...handles, li: e.target.value })} placeholder="Username" className="w-full rounded-lg border border-[#3a2620] bg-[#160f0d] px-3 py-2 text-[#f3e3c9]" />
              </div>
              <Button size="sm" onClick={saveHandles}>Save</Button>
            </div>
          )}

          {pane === "interface" && (
            <div className="space-y-2.5">
              <div className={rowCls}>
                <span>Collapse Sidebar</span>
                <Toggle checked={prefs.sidebarCollapsed} onChange={(v) => update({ sidebarCollapsed: v })} />
              </div>
              <div className={rowCls}>
                <span>Compact Mode</span>
                <Toggle checked={compactMode} onChange={(v) => { setCompactMode(v); saveExtra({ compactMode: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Sticky Clock</span>
                <Toggle checked={stickyClock} onChange={(v) => { setStickyClock(v); saveExtra({ stickyClock: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Show Eval Bar</span>
                <Toggle checked={showEvalBar} onChange={(v) => { setShowEvalBar(v); saveExtra({ showEvalBar: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Show Move List</span>
                <Toggle checked={showMoveList} onChange={(v) => { setShowMoveList(v); saveExtra({ showMoveList: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Captured Pieces</span>
                <Toggle checked={showCaptured} onChange={(v) => { setShowCaptured(v); saveExtra({ showCaptured: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Zen Mode</span>
                <Toggle checked={zenMode} onChange={(v) => { setZenMode(v); saveExtra({ zenMode: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Show Player Ratings</span>
                <Toggle checked={showRatings} onChange={(v) => { setShowRatings(v); saveExtra({ showRatings: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Theme</span>
                <span className="font-mono text-[#e5c99f]">Maple &amp; Rosewood</span>
              </div>
            </div>
          )}

          {pane === "social" && (
            <div className="space-y-2.5">
              <div className={rowCls}>
                <span>Allow Challenges</span>
                <Toggle checked={allowChallenges} onChange={(v) => { setAllowChallenges(v); saveExtra({ allowChallenges: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Allow Spectators</span>
                <Toggle checked={allowSpectators} onChange={(v) => { setAllowSpectators(v); saveExtra({ allowSpectators: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Online Status</span>
                <Toggle checked={showOnlineStatus} onChange={(v) => { setShowOnlineStatus(v); saveExtra({ showOnlineStatus: v }); }} />
              </div>
              <div className={rowCls}>
                <span>In-Game Chat</span>
                <Toggle checked={inGameChat} onChange={(v) => { setInGameChat(v); saveExtra({ inGameChat: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Friend Requests</span>
                <Toggle checked={friendRequests} onChange={(v) => { setFriendRequests(v); saveExtra({ friendRequests: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Auto-Accept Rematch</span>
                <Toggle checked={autoAcceptRematch} onChange={(v) => { setAutoAcceptRematch(v); saveExtra({ autoAcceptRematch: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Friend Requests</span>
                <Toggle checked={friendRequests} onChange={(v) => { setFriendRequests(v); saveExtra({ friendRequests: v }); }} />
              </div>
            </div>
          )}

          {pane === "notifications" && (
            <div className="space-y-2.5">
              <div className={rowCls}>
                <span>Match Alerts</span>
                <Toggle checked={matchAlerts} onChange={(v) => { setMatchAlerts(v); saveExtra({ matchAlerts: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Draw Offers</span>
                <Toggle checked={drawAlerts} onChange={(v) => { setDrawAlerts(v); saveExtra({ drawAlerts: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Sound Alerts</span>
                <Toggle checked={soundAlerts} onChange={(v) => { setSoundAlerts(v); saveExtra({ soundAlerts: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Game Invite Alerts</span>
                <Toggle checked={inviteAlerts} onChange={(v) => { setInviteAlerts(v); saveExtra({ inviteAlerts: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Rematch Offers</span>
                <Toggle checked={rematchAlerts} onChange={(v) => { setRematchAlerts(v); saveExtra({ rematchAlerts: v }); }} />
              </div>
            </div>
          )}

          {pane === "account" && (
            <div className="space-y-2.5">
              <div className={rowCls}>
                <span>Export Data (JSON)</span>
                <Button size="sm" variant="outline" onClick={exportLocalData}>Export</Button>
              </div>
              <div className={rowCls}>
                <span>Reset Local Data</span>
                <Button size="sm" variant="outline" onClick={resetLocal}>Reset</Button>
              </div>
            </div>
          )}

          {pane === "accessibility" && (
            <div className="space-y-2.5">
              <div className={rowCls}>
                <span>Reduced Motion</span>
                <Toggle checked={reducedMotion} onChange={(v) => { setReducedMotion(v); saveExtra({ reducedMotion: v }); }} />
              </div>
              <div className={rowCls}>
                <span>High Contrast</span>
                <Toggle checked={highContrast} onChange={(v) => { setHighContrast(v); saveExtra({ highContrast: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Keyboard Navigation</span>
                <Toggle checked={keyboardNav} onChange={(v) => { setKeyboardNav(v); saveExtra({ keyboardNav: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Large Text</span>
                <Toggle checked={largeText} onChange={(v) => { setLargeText(v); saveExtra({ largeText: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Focus Rings</span>
                <Toggle checked={focusRing} onChange={(v) => { setFocusRing(v); saveExtra({ focusRing: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Color-Blind Friendly Badges</span>
                <Toggle checked={colorBlindMode} onChange={(v) => { setColorBlindMode(v); saveExtra({ colorBlindMode: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Thick Move Highlights</span>
                <Toggle checked={thickHighlights} onChange={(v) => { setThickHighlights(v); saveExtra({ thickHighlights: v }); }} />
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
