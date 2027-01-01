"use client";


import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Accessibility,
  Bell,
  Check,
  Copy,
  ExternalLink,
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
  | "accessibility"
  | "account";

const LIGHT_PALETTE = [
  "#f0d9b5", "#eeeed2", "#f5ebd6", "#e6f2ff", "#f5e1d8",
  "#dee3e6", "#eadce8", "#fff7e8", "#d9b99b", "#b8b8b8",
];

const DARK_PALETTE = [
  "#7b4335", "#5c2b24", "#769656", "#6f4e37", "#63727d",
  "#21295c", "#b55d4c", "#4a78a8", "#3b5e3c", "#3a3a3a",
];

// Update these with your real developer handles & links
const DEV_SOCIALS: Array<{
  id: string;
  platform: string;
  handle: string;
  url: string;
}> = [
  { id: "x", platform: "X", handle: "@Rinshad207", url: "https://x.com/Rinshad207" },
  { id: "instagram", platform: "Instagram", handle: "@auschwahlen", url: "https://www.instagram.com/auschwahlen/" },
  { id: "github", platform: "GitHub", handle: "@snappool", url: "https://github.com/snappool" },
  { id: "youtube", platform: "YouTube", handle: "@snappool", url: "https://www.youtube.com/@snappool" },
  { id: "discord", platform: "Discord", handle: "1023608636209123348", url: "https://discord.com/users/1023608636209123348" },
  { id: "email", platform: "Email", handle: "jserver207@gmail.com", url: "mailto:jserver207@gmail.com" },
];

const PANES: Array<{
  id: Pane;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  keywords: string;
}> = [
  
  { id: "profile", label: "Profile", icon: User, keywords: "username handle chess.com lichess" },
  { id: "board", label: "Board", icon: Grid, keywords: "theme colors wood sheesham custom palette coordinates arrows piece" },
  { id: "gameplay", label: "Gameplay", icon: Hand, keywords: "auto queen sound premove engine depth notation resign" },
  { id: "interface", label: "Interface", icon: Monitor, keywords: "sidebar compact animations clock eval zen" },
  { id: "social", label: "Social", icon: Users, keywords: "dev developer instagram x twitter github youtube discord email handle" },
  { id: "notifications", label: "Notifications", icon: Bell, keywords: "alerts reminders match draw sound time" },
  { id: "accessibility", label: "Accessibility", icon: Accessibility, keywords: "motion contrast focus text blind" },
  { id: "account", label: "Account", icon: Shield, keywords: "login register sign in export reset guest" },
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
        checked ? "bg-[#81b64c] border-[#81b64c]" : "bg-[var(--rk-surface-3)] border-[var(--rk-border)]"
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
  const { data: session } = useSession();
  const [linkSite, setLinkSite] = useState<"cc" | "li">("cc");
  const [linkUser, setLinkUser] = useState("");
  const [savedHandles, setSavedHandles] = useState<{ cc: string; li: string }>({ cc: "", li: "" });

  useEffect(() => {
    try {
      const raw = localStorage.getItem("rooklyn_handles");
      if (raw) {
        const parsed = JSON.parse(raw);
        setSavedHandles({ cc: (parsed.cc || "").trim(), li: (parsed.li || "").trim() });
      }
    } catch {}
  }, []);
  const [pane, setPane] = useState<PaneId>("profile");
  const [search, setSearch] = useState("");
  const [prefs, setPrefs] = useState<RooklynPrefs>(DEFAULT_PREFS);
  const [draftTheme, setDraftTheme] = useState<BoardThemeKey>(DEFAULT_PREFS.theme);
  const [draftLight, setDraftLight] = useState(DEFAULT_PREFS.customLight);
  const [draftDark, setDraftDark] = useState(DEFAULT_PREFS.customDark);
  const [status, setStatus] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [handles, setHandles] = useState({ userId: "", cc: "", li: "" });

  // Board
  const [showCoords, setShowCoords] = useState(true);
  const [highlightLastMove, setHighlightLastMove] = useState(true);
  const [showLegalDots, setShowLegalDots] = useState(true);
  const [pieceAnim, setPieceAnim] = useState(true);
  const [flipOnMove, setFlipOnMove] = useState(false);
  const [showCheckGlow, setShowCheckGlow] = useState(true);
  const [insideCoords, setInsideCoords] = useState(true);

  // Gameplay
  const [premove, setPremove] = useState(true);
  const [confirmResign, setConfirmResign] = useState(true);
  const [autoFlip, setAutoFlip] = useState(false);
  const [moveArrows, setMoveArrows] = useState(true);
  const [drawOfferConfirm, setDrawOfferConfirm] = useState(true);
  const [lowTimeAlert, setLowTimeAlert] = useState(true);
  const [autoSavePgn, setAutoSavePgn] = useState(false);
  const [alwaysShowHintOnBlunder, setAlwaysShowHintOnBlunder] = useState(false);
  const [playMoveSoundOnOpponent, setPlayMoveSoundOnOpponent] = useState(true);
  const [smartSnap, setSmartSnap] = useState(true);

  // Interface
  const [compactMode, setCompactMode] = useState(false);
  const [stickyClock, setStickyClock] = useState(true);
  const [showEvalBar, setShowEvalBar] = useState(true);
  const [showMoveList, setShowMoveList] = useState(true);
  const [showCaptured, setShowCaptured] = useState(true);
  const [zenMode, setZenMode] = useState(false);
  const [showRatings, setShowRatings] = useState(true);
  const [showMoveTimestamps, setShowMoveTimestamps] = useState(false);
  const [showBoardBorder, setShowBoardBorder] = useState(true);

  // Notifications
  const [matchAlerts, setMatchAlerts] = useState(true);
  const [drawAlerts, setDrawAlerts] = useState(true);
  const [soundAlerts, setSoundAlerts] = useState(true);
  const [inviteAlerts, setInviteAlerts] = useState(true);
  const [rematchAlerts, setRematchAlerts] = useState(true);
  const [desktopNotifs, setDesktopNotifs] = useState(false);
  const [turnReminder, setTurnReminder] = useState(true);

  // Accessibility
  const [highContrast, setHighContrast] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [keyboardNav, setKeyboardNav] = useState(true);
  const [largeText, setLargeText] = useState(false);
  const [focusRing, setFocusRing] = useState(true);
  const [colorBlindMode, setColorBlindMode] = useState(false);
  const [thickHighlights, setThickHighlights] = useState(false);
  const [screenReaderMoves, setScreenReaderMoves] = useState(false);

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
        if (typeof p.showCheckGlow === "boolean") setShowCheckGlow(p.showCheckGlow);
        if (typeof p.insideCoords === "boolean") setInsideCoords(p.insideCoords);
        if (typeof p.premove === "boolean") setPremove(p.premove);
        if (typeof p.confirmResign === "boolean") setConfirmResign(p.confirmResign);
        if (typeof p.autoFlip === "boolean") setAutoFlip(p.autoFlip);
        if (typeof p.moveArrows === "boolean") setMoveArrows(p.moveArrows);
        if (typeof p.drawOfferConfirm === "boolean") setDrawOfferConfirm(p.drawOfferConfirm);
        if (typeof p.lowTimeAlert === "boolean") setLowTimeAlert(p.lowTimeAlert);
        if (typeof p.autoSavePgn === "boolean") setAutoSavePgn(p.autoSavePgn);
        if (typeof p.alwaysShowHintOnBlunder === "boolean") setAlwaysShowHintOnBlunder(p.alwaysShowHintOnBlunder);
        if (typeof p.playMoveSoundOnOpponent === "boolean") setPlayMoveSoundOnOpponent(p.playMoveSoundOnOpponent);
        if (typeof p.smartSnap === "boolean") setSmartSnap(p.smartSnap);
        if (typeof p.compactMode === "boolean") setCompactMode(p.compactMode);
        if (typeof p.stickyClock === "boolean") setStickyClock(p.stickyClock);
        if (typeof p.showEvalBar === "boolean") setShowEvalBar(p.showEvalBar);
        if (typeof p.showMoveList === "boolean") setShowMoveList(p.showMoveList);
        if (typeof p.showCaptured === "boolean") setShowCaptured(p.showCaptured);
        if (typeof p.zenMode === "boolean") setZenMode(p.zenMode);
        if (typeof p.showRatings === "boolean") setShowRatings(p.showRatings);
        if (typeof p.showMoveTimestamps === "boolean") setShowMoveTimestamps(p.showMoveTimestamps);
        if (typeof p.showBoardBorder === "boolean") setShowBoardBorder(p.showBoardBorder);
        if (typeof p.matchAlerts === "boolean") setMatchAlerts(p.matchAlerts);
        if (typeof p.drawAlerts === "boolean") setDrawAlerts(p.drawAlerts);
        if (typeof p.soundAlerts === "boolean") setSoundAlerts(p.soundAlerts);
        if (typeof p.inviteAlerts === "boolean") setInviteAlerts(p.inviteAlerts);
        if (typeof p.rematchAlerts === "boolean") setRematchAlerts(p.rematchAlerts);
        if (typeof p.desktopNotifs === "boolean") setDesktopNotifs(p.desktopNotifs);
        if (typeof p.turnReminder === "boolean") setTurnReminder(p.turnReminder);
        if (typeof p.highContrast === "boolean") setHighContrast(p.highContrast);
        if (typeof p.reducedMotion === "boolean") setReducedMotion(p.reducedMotion);
        if (typeof p.keyboardNav === "boolean") setKeyboardNav(p.keyboardNav);
        if (typeof p.largeText === "boolean") setLargeText(p.largeText);
        if (typeof p.focusRing === "boolean") setFocusRing(p.focusRing);
        if (typeof p.colorBlindMode === "boolean") setColorBlindMode(p.colorBlindMode);
        if (typeof p.thickHighlights === "boolean") setThickHighlights(p.thickHighlights);
        if (typeof p.screenReaderMoves === "boolean") setScreenReaderMoves(p.screenReaderMoves);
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

  async function copySocial(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      flash("Copied");
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {}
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
  const fallbackTheme =
    BOARD_THEMES[draftTheme] ??
    BOARD_THEMES[DEFAULT_PREFS.theme] ??
    Object.values(BOARD_THEMES)[0] ?? { light: "#f0f0f0", dark: "#262626" };
  const previewColors =
    draftTheme === "custom"
      ? { light: draftLight, dark: draftDark }
      : { light: fallbackTheme.light, dark: fallbackTheme.dark };

  const activeMeta = PANES.find((p) => p.id === pane) ?? PANES[0];
  const rowCls =
    "flex items-center justify-between gap-3 rounded-lg border border-[var(--rk-border)] bg-[var(--rk-bg)] px-4 py-3 text-[var(--rk-text)]";

  return (
    <div className="p-6 max-w-5xl">
      <div className="panel-3d rounded-xl border border-[var(--rk-border)] bg-[#18181b] grid grid-cols-1 md:grid-cols-12 overflow-hidden min-h-[580px]">
        <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-[var(--rk-border)] bg-[var(--rk-surface)] p-3 space-y-2">
          <div className="relative px-1 pt-1">
            <Search className="pointer-events-none absolute left-3.5 top-3.5 h-3.5 w-3.5 text-[var(--rk-text-subtle)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Settings"
              className="w-full rounded-lg border border-[var(--rk-border)] bg-[var(--rk-bg)] py-2 pl-8 pr-3 text-xs text-[var(--rk-text)] placeholder:text-[#8c765c] focus:border-[#8a4434] focus:outline-none"
            />
          </div>
          <div className="space-y-1 pt-1">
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
                      ? "bg-[var(--rk-surface-3)] text-[var(--rk-text)] font-medium border-l-2 border-[#e5c99f]"
                      : "text-[var(--rk-text-muted)] hover:bg-[var(--rk-surface-2)] hover:text-[var(--rk-text)]"
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? "text-[var(--rk-text)]" : "text-[#8c765c]"}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="md:col-span-8 p-6 space-y-5 text-xs">
          <div className="flex items-center justify-between border-b border-[var(--rk-border)] pb-3">
            <h1 className="text-base font-semibold text-[var(--rk-text)]">{activeMeta.label}</h1>
            {status && <span className="font-mono text-[11px] text-[#81b64c]">{status}</span>}
          </div>

          {pane === "board" && (
            <div className="space-y-5">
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
                              ? "border-[#81b64c] bg-[var(--rk-surface-3)]"
                              : "border-[var(--rk-border)] bg-[var(--rk-bg)] hover:bg-[var(--rk-surface-2)]"
                          }`}
                        >
                          {selected && (
                            <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#81b64c] text-[#09090b]">
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </span>
                          )}
                          <div className="grid grid-cols-2 h-10 rounded overflow-hidden">
                            <span style={{ backgroundColor: t.light }} />
                            <span style={{ backgroundColor: t.dark }} />
                          </div>
                          <div className="text-[11px] text-[var(--rk-text)]">{t.label}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="md:col-span-5 flex flex-col items-center md:items-end gap-3">
                  <div className="grid grid-cols-4 grid-rows-4 w-48 h-48 rounded-lg overflow-hidden border border-[var(--rk-border)] shadow-lg">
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
                      className="rounded-lg border border-[var(--rk-border)] bg-[var(--rk-surface-3)] py-2 text-xs font-medium text-[var(--rk-text)] hover:bg-[#27272a]"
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
                      className="btn-3d-primary rounded-lg py-2 text-xs font-semibold"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>

              <div
                className={`rounded-xl border p-4 space-y-4 transition-colors ${
                  draftTheme === "custom"
                    ? "border-[#81b64c] bg-[var(--rk-surface-2)]"
                    : "border-[var(--rk-border)] bg-[var(--rk-bg)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[var(--rk-text)] font-medium">
                    <Palette className="h-4 w-4 text-[var(--rk-text)]" />
                    <span>Custom</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDraftTheme("custom")}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                      draftTheme === "custom"
                        ? "bg-[#81b64c] text-[#09090b]"
                        : "bg-[var(--rk-surface-3)] text-[var(--rk-text-muted)] hover:text-[var(--rk-text)]"
                    }`}
                  >
                    {draftTheme === "custom" ? "Active" : "Use Custom"}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[var(--rk-text-muted)]">
                      <span>Light Square</span>
                      <span className="font-mono text-[11px] text-[var(--rk-text)]">{draftLight}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={draftLight}
                        onChange={(e) => {
                          setDraftLight(e.target.value);
                          setDraftTheme("custom");
                        }}
                        className="h-8 w-10 cursor-pointer rounded border border-[var(--rk-border)] bg-transparent p-0.5"
                      />
                      <input
                        type="text"
                        value={draftLight}
                        onChange={(e) => {
                          setDraftLight(e.target.value);
                          setDraftTheme("custom");
                        }}
                        className="flex-1 rounded-lg border border-[var(--rk-border)] bg-[var(--rk-surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--rk-text)]"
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
                              : "border-[var(--rk-border)]"
                          }`}
                          title={hex}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[var(--rk-text-muted)]">
                      <span>Dark Square</span>
                      <span className="font-mono text-[11px] text-[var(--rk-text)]">{draftDark}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={draftDark}
                        onChange={(e) => {
                          setDraftDark(e.target.value);
                          setDraftTheme("custom");
                        }}
                        className="h-8 w-10 cursor-pointer rounded border border-[var(--rk-border)] bg-transparent p-0.5"
                      />
                      <input
                        type="text"
                        value={draftDark}
                        onChange={(e) => {
                          setDraftDark(e.target.value);
                          setDraftTheme("custom");
                        }}
                        className="flex-1 rounded-lg border border-[var(--rk-border)] bg-[var(--rk-surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--rk-text)]"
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
                              : "border-[var(--rk-border)]"
                          }`}
                          title={hex}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[var(--rk-border)]">
                <div className={rowCls}>
                  <span>Coordinates</span>
                  <Toggle checked={showCoords} onChange={(v) => { setShowCoords(v); saveExtra({ showCoords: v }); }} />
                </div>
                <div className={rowCls}>
                  <span>Coordinates Inside Squares</span>
                  <Toggle checked={insideCoords} onChange={(v) => { setInsideCoords(v); saveExtra({ insideCoords: v }); }} />
                </div>
                <div className={rowCls}>
                  <span>Last Move Highlight</span>
                  <Toggle checked={highlightLastMove} onChange={(v) => { setHighlightLastMove(v); saveExtra({ highlightLastMove: v }); }} />
                </div>
                <div className={rowCls}>
                  <span>Check Glow on King</span>
                  <Toggle checked={showCheckGlow} onChange={(v) => { setShowCheckGlow(v); saveExtra({ showCheckGlow: v }); }} />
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
                <span>Opponent Move Sound</span>
                <Toggle checked={playMoveSoundOnOpponent} onChange={(v) => { setPlayMoveSoundOnOpponent(v); saveExtra({ playMoveSoundOnOpponent: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Premove</span>
                <Toggle checked={premove} onChange={(v) => { setPremove(v); saveExtra({ premove: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Smart Piece Snap</span>
                <Toggle checked={smartSnap} onChange={(v) => { setSmartSnap(v); saveExtra({ smartSnap: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Confirm Resign</span>
                <Toggle checked={confirmResign} onChange={(v) => { setConfirmResign(v); saveExtra({ confirmResign: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Confirm Draw Offer</span>
                <Toggle checked={drawOfferConfirm} onChange={(v) => { setDrawOfferConfirm(v); saveExtra({ drawOfferConfirm: v }); }} />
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
                <span>Low Time Alert</span>
                <Toggle checked={lowTimeAlert} onChange={(v) => { setLowTimeAlert(v); saveExtra({ lowTimeAlert: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Auto-Save PGN</span>
                <Toggle checked={autoSavePgn} onChange={(v) => { setAutoSavePgn(v); saveExtra({ autoSavePgn: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Hint on Blunder</span>
                <Toggle checked={alwaysShowHintOnBlunder} onChange={(v) => { setAlwaysShowHintOnBlunder(v); saveExtra({ alwaysShowHintOnBlunder: v }); }} />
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
            
            !session?.user ? (
              <div className="rounded-xl border border-[var(--rk-border)] bg-[var(--rk-bg)] p-6 text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[var(--rk-border)] bg-[var(--rk-surface-2)] text-sm font-semibold text-[var(--rk-text-muted)]">
                  ?
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-[var(--rk-text)]">Log in to view your Profile</div>
                </div>
                <div className="pt-1">
                  <Link href="/login">
                    <Button size="sm" className="btn-3d-primary">
                      Log In
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {(() => {
                  const displayName = session.user.name || session.user.email || "Player";
                  const elo = (session.user as { elo?: number }).elo ?? 400;
                  const tier =
                    elo >= 1800 ? "Grandmaster" :
                    elo >= 1500 ? "Queen" :
                    elo >= 1200 ? "Rook" :
                    elo >= 900 ? "Bishop" :
                    elo >= 600 ? "Knight" : "Pawn";
                  return (
                    <div className="flex items-center justify-between rounded-xl border border-[var(--rk-border)] bg-[var(--rk-bg)] p-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#d4a44b]/50 bg-[#d4a44b]/15 text-base font-bold text-[#f5e6c8]">
                          {displayName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-[var(--rk-text)]">{displayName}</div>
                          <div className="text-[11px] font-mono text-[var(--rk-text-muted)]">
                            {tier} · {elo} Elo
                          </div>
                        </div>
                      </div>
                      <span className="rounded-full border border-[var(--rk-border)] bg-[var(--rk-surface-3)] px-2.5 py-0.5 text-[10px] font-mono text-[#e5c99f]">
                        {tier}
                      </span>
                    </div>
                  );
                })()}
                <div className="overflow-hidden rounded-xl border border-[var(--rk-border)] bg-[var(--rk-bg)] divide-y divide-[var(--rk-border)]">
                  {/* Chess.com row */}
                  <div className="flex items-center gap-3 px-4 py-3">
                    <div className="flex w-28 shrink-0 items-center gap-2 text-xs font-semibold text-[var(--rk-text)]">
                      <img
                        src="/icons/chess-com.png"
                        alt="Chess.com"
                        className="h-4 w-4 rounded-sm object-contain mix-blend-lighten"
                      />
                      <span>Chess.com</span>
                    </div>

                    {savedHandles.cc ? (
                      <>
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--rk-text)]">
                          {savedHandles.cc}
                        </span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const next = { ...handles, cc: "" };
                            setHandles(next);
                            setSavedHandles((prev) => ({ ...prev, cc: "" }));
                            try {
                              localStorage.setItem("rooklyn_handles", JSON.stringify(next));
                            } catch {}
                          }}
                        >
                          Remove
                        </Button>
                      </>
                    ) : (
                      <>
                        <input
                          value={handles.cc}
                          onChange={(e) => setHandles({ ...handles, cc: e.target.value })}
                          placeholder="Username"
                          className="min-w-0 flex-1 rounded-lg border border-[var(--rk-border)] bg-[var(--rk-surface-2)] px-3 py-1.5 text-xs text-[var(--rk-text)] placeholder:text-[var(--rk-text-muted)] focus:border-[var(--rk-text-muted)] focus:outline-none"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const val = handles.cc.trim();
                            if (!val) return;
                            const next = { ...handles, cc: val };
                            setHandles(next);
                            setSavedHandles((prev) => ({ ...prev, cc: val }));
                            try {
                              localStorage.setItem("rooklyn_handles", JSON.stringify(next));
                            } catch {}
                          }}
                        >
                          Save
                        </Button>
                      </>
                    )}
                  </div>

                  {/* Lichess row */}
                  <div className="flex items-center gap-3 px-4 py-3">
                    <div className="flex w-28 shrink-0 items-center gap-2 text-xs font-semibold text-[var(--rk-text)]">
                      <img
                        src="/icons/lichess.png"
                        alt="Lichess"
                        className="h-4 w-4 object-contain invert opacity-90"
                      />
                      <span>Lichess</span>
                    </div>

                    {savedHandles.li ? (
                      <>
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--rk-text)]">
                          {savedHandles.li}
                        </span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const next = { ...handles, li: "" };
                            setHandles(next);
                            setSavedHandles((prev) => ({ ...prev, li: "" }));
                            try {
                              localStorage.setItem("rooklyn_handles", JSON.stringify(next));
                            } catch {}
                          }}
                        >
                          Remove
                        </Button>
                      </>
                    ) : (
                      <>
                        <input
                          value={handles.li}
                          onChange={(e) => setHandles({ ...handles, li: e.target.value })}
                          placeholder="Username"
                          className="min-w-0 flex-1 rounded-lg border border-[var(--rk-border)] bg-[var(--rk-surface-2)] px-3 py-1.5 text-xs text-[var(--rk-text)] placeholder:text-[var(--rk-text-muted)] focus:border-[var(--rk-text-muted)] focus:outline-none"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const val = handles.li.trim();
                            if (!val) return;
                            const next = { ...handles, li: val };
                            setHandles(next);
                            setSavedHandles((prev) => ({ ...prev, li: val }));
                            try {
                              localStorage.setItem("rooklyn_handles", JSON.stringify(next));
                            } catch {}
                          }}
                        >
                          Save
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )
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
                <span>Move Timestamps</span>
                <Toggle checked={showMoveTimestamps} onChange={(v) => { setShowMoveTimestamps(v); saveExtra({ showMoveTimestamps: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Captured Pieces</span>
                <Toggle checked={showCaptured} onChange={(v) => { setShowCaptured(v); saveExtra({ showCaptured: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Show Board Border</span>
                <Toggle checked={showBoardBorder} onChange={(v) => { setShowBoardBorder(v); saveExtra({ showBoardBorder: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Zen Mode</span>
                <Toggle checked={zenMode} onChange={(v) => { setZenMode(v); saveExtra({ zenMode: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Show Player Ratings</span>
                <Toggle checked={showRatings} onChange={(v) => { setShowRatings(v); saveExtra({ showRatings: v }); }} />
              </div>
</div>
          )}

          {pane === "social" && (
            <div className="space-y-3">
              <div className="space-y-2.5">
                {DEV_SOCIALS.map((s) => (
                  <div key={s.id} className={rowCls}>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[var(--rk-text)]">{s.platform}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copySocial(s.id, s.handle || s.url || s.platform)}
                        title="Copy handle"
                      >
                        {copiedId === s.id ? <Check className="h-3.5 w-3.5 text-[#81b64c]" /> : <Copy className="h-3.5 w-3.5" />}
                      </Button>
                      <a
                        href={s.url || "#"}
                        target={s.url.startsWith("mailto:") ? undefined : "_blank"}
                        rel={s.url.startsWith("mailto:") ? undefined : "noreferrer"}
                        role="button"
                        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--rk-border)] bg-[var(--rk-surface-3)] px-3 text-[11px] font-medium text-[var(--rk-text)] hover:bg-[#27272a]"
                      >
                        <span>Open</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                ))}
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
              <div className={rowCls}>
                <span>Your Turn Reminder</span>
                <Toggle checked={turnReminder} onChange={(v) => { setTurnReminder(v); saveExtra({ turnReminder: v }); }} />
              </div>
              <div className={rowCls}>
                <span>Desktop Browser Notifications</span>
                <Toggle checked={desktopNotifs} onChange={(v) => { setDesktopNotifs(v); saveExtra({ desktopNotifs: v }); }} />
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
              <div className={rowCls}>
                <span>Screen Reader Move Announcements</span>
                <Toggle checked={screenReaderMoves} onChange={(v) => { setScreenReaderMoves(v); saveExtra({ screenReaderMoves: v }); }} />
              </div>
            </div>
          )}

          {pane === "account" && (
            <div className="space-y-3">
              {!session?.user ? (
                <div className="rounded-xl border border-[var(--rk-border)] bg-[var(--rk-bg)] p-6 text-center space-y-3">
                  <div className="text-sm font-semibold text-[var(--rk-text)]">Log in or create new Account</div>
                  <div className="flex justify-center gap-2">
                    <Link href="/login">
                      <Button size="sm" className="btn-3d-primary">Log In</Button>
                    </Link>
                    <Link href="/login">
                      <Button size="sm" variant="outline">Create Account</Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-[var(--rk-border)] bg-[var(--rk-bg)] divide-y divide-[var(--rk-border)]">
                  <div className="flex items-center justify-between gap-4 px-5 py-4">
                    <span className="text-sm font-medium text-[var(--rk-text)]">Email</span>
                    <span className="rounded-lg border border-[var(--rk-border)] bg-[var(--rk-surface-2)] px-3.5 py-1.5 text-xs text-[var(--rk-text)]">
                      {session.user.email}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-4 px-5 py-4">
                    <span className="text-sm font-medium text-[var(--rk-text)]">Member since</span>
                    <span className="rounded-lg border border-[var(--rk-border)] bg-[var(--rk-surface-2)] px-3.5 py-1.5 text-xs text-[var(--rk-text)]">
                      {new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-4 px-5 py-4">
                    <div>
                      <div className="text-sm font-medium text-[var(--rk-text)]">Password</div>
                      <div className="text-[11px] text-[var(--rk-text-muted)]">For email log-in</div>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => alert("Password change flow coming soon.")}>
                      Change password
                    </Button>
                  </div>

                  <div className="flex items-center justify-between gap-4 px-5 py-4">
                    <span className="text-sm font-medium text-[var(--rk-text)]">Session</span>
                    <Button size="sm" variant="outline" onClick={() => signOut({ callbackUrl: "/login" })}>
                      Log out
                    </Button>
                  </div>
                </div>
              )}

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
        </section>
      </div>
    </div>
  );
}