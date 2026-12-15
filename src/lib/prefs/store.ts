export type BoardThemeKey = "green" | "wood" | "slate" | "midnight";

export interface RooklynPrefs {
  theme: BoardThemeKey;
  depth: number;
  multiPv: number;
  autoQueen: boolean;
  sound: boolean;
  sidebarCollapsed: boolean;
}

export const BOARD_THEMES: Record<
  BoardThemeKey,
  { label: string; light: string; dark: string }
> = {
  green: { label: "Green", light: "#eeeed2", dark: "#769656" },
  wood: { label: "Sheesham", light: "#f0dcc0", dark: "#7a3b2e" },
  slate: { label: "Slate", light: "#dee3e6", dark: "#8ca2ad" },
  midnight: { label: "Midnight", light: "#c9d1d9", dark: "#48556a" },
};

export const DEFAULT_PREFS: RooklynPrefs = {
  theme: "wood",
  depth: 14,
  multiPv: 3,
  autoQueen: true,
  sound: true,
  sidebarCollapsed: false,
};

export const PREFS_KEY = "rooklyn:prefs";
export const PREFS_EVENT = "rooklyn:prefs-updated";

export function readPrefs(): RooklynPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<RooklynPrefs>;
    const theme: BoardThemeKey =
      parsed.theme && parsed.theme in BOARD_THEMES ? parsed.theme : DEFAULT_PREFS.theme;
    return {
      theme,
      depth: typeof parsed.depth === "number" ? parsed.depth : DEFAULT_PREFS.depth,
      multiPv: typeof parsed.multiPv === "number" ? parsed.multiPv : DEFAULT_PREFS.multiPv,
      autoQueen:
        typeof parsed.autoQueen === "boolean" ? parsed.autoQueen : DEFAULT_PREFS.autoQueen,
      sound: typeof parsed.sound === "boolean" ? parsed.sound : DEFAULT_PREFS.sound,
      sidebarCollapsed:
        typeof parsed.sidebarCollapsed === "boolean"
          ? parsed.sidebarCollapsed
          : DEFAULT_PREFS.sidebarCollapsed,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function writePrefs(next: RooklynPrefs) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(PREFS_EVENT));
}