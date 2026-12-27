export type BoardThemeKey =
  | "classic"
  | "bw"
  | "sheesham"
  | "rosewood"
  | "green"
  | "walnut"
  | "slate"
  | "midnight"
  | "coral"
  | "ice"
  | "sand"
  | "forest"
  | "plum"
  | "charcoal"
  | "custom";

export interface BoardTheme {
  label: string;
  light: string;
  dark: string;
}

export const BOARD_THEMES: Record<BoardThemeKey, BoardTheme> = {
  classic:  { label: "Classic",  light: "#f0f0f0", dark: "#262626" },
  bw:       { label: "Classic B&W", light: "#f2f2f2", dark: "#262626" },
  sheesham: { label: "Sheesham", light: "#f0d9b5", dark: "#7b4335" },
  rosewood: { label: "Rosewood", light: "#e5c99f", dark: "#5c2b24" },
  green:    { label: "Green",    light: "#eeeed2", dark: "#769656" },
  walnut:   { label: "Walnut",   light: "#d9b99b", dark: "#6f4e37" },
  slate:    { label: "Slate",    light: "#dee3e6", dark: "#63727d" },
  midnight: { label: "Midnight", light: "#9eb3c2", dark: "#21295c" },
  coral:    { label: "Coral",    light: "#f5e1d8", dark: "#b55d4c" },
  ice:      { label: "Ice",      light: "#e6f2ff", dark: "#4a78a8" },
  sand:     { label: "Sand",     light: "#f5ebd6", dark: "#a68a64" },
  forest:   { label: "Forest",   light: "#e0e7d7", dark: "#3b5e3c" },
  plum:     { label: "Plum",     light: "#eadce8", dark: "#5e3c58" },
  charcoal: { label: "Charcoal", light: "#b8b8b8", dark: "#3a3a3a" },
  custom:   { label: "Custom",   light: "#f0d9b5", dark: "#7b4335" },
};

export interface RooklynPrefs {
  theme: BoardThemeKey;
  customLight: string;
  customDark: string;
  sound: boolean;
  autoQueen: boolean;
  depth: number;
  multiPv: number;
  sidebarCollapsed: boolean;
}

export const DEFAULT_PREFS: RooklynPrefs = {
  theme: "bw",
  customLight: "#f2f2f2",
  customDark: "#262626",
  sound: true,
  autoQueen: true,
  depth: 16,
  multiPv: 3,
  sidebarCollapsed: false,
};

export const PREFS_KEY = "rooklyn:prefs";
export const PREFS_EVENT = "rooklyn:prefs";

export function readPrefs(): RooklynPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<RooklynPrefs>;
    return {
      ...DEFAULT_PREFS,
      ...parsed,
      theme: parsed.theme && parsed.theme in BOARD_THEMES ? parsed.theme : DEFAULT_PREFS.theme,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function writePrefs(next: RooklynPrefs): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(PREFS_EVENT));
  } catch {}
}

export function getActiveBoardColors(prefs: RooklynPrefs): { light: string; dark: string } {
  if (prefs.theme === "custom") {
    return {
      light: prefs.customLight || DEFAULT_PREFS.customLight,
      dark: prefs.customDark || DEFAULT_PREFS.customDark,
    };
  }
  const t = BOARD_THEMES[prefs.theme] ?? BOARD_THEMES.sheesham;
  return { light: t.light, dark: t.dark };
}