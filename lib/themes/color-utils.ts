import type { ThemeColorKey, ThemeColors } from "./types";
import { getBuiltinTheme } from "./presets";

export const THEME_COLOR_LABELS: Record<ThemeColorKey, string> = {
  background: "Background",
  foreground: "Foreground",
  card: "Card",
  cardForeground: "Card text",
  primary: "Primary",
  primaryForeground: "Primary text",
  secondary: "Secondary",
  secondaryForeground: "Secondary text",
  muted: "Muted",
  mutedForeground: "Muted text",
  accent: "Accent",
  accentForeground: "Accent text",
  border: "Border",
  ring: "Focus ring",
  glassBg: "Glass background",
  glassBorder: "Glass border",
  glassBlur: "Glass blur",
  sidebar: "Sidebar",
  sidebarForeground: "Sidebar text",
  sidebarAccent: "Sidebar accent",
  success: "Success",
  warning: "Warning",
  info: "Info",
};

export const THEME_COLOR_GROUPS: { title: string; keys: ThemeColorKey[] }[] = [
  {
    title: "Surface",
    keys: [
      "background",
      "foreground",
      "card",
      "cardForeground",
      "muted",
      "mutedForeground",
      "border",
    ],
  },
  {
    title: "Brand",
    keys: [
      "primary",
      "primaryForeground",
      "secondary",
      "secondaryForeground",
      "accent",
      "accentForeground",
      "ring",
    ],
  },
  {
    title: "Glass",
    keys: ["glassBg", "glassBorder", "glassBlur"],
  },
  {
    title: "Sidebar",
    keys: ["sidebar", "sidebarForeground", "sidebarAccent"],
  },
  {
    title: "Status",
    keys: ["success", "warning", "info"],
  },
];

const CSS_COLOR_PATTERN =
  /^(#[0-9a-f]{3,8}|rgb\(|rgba\(|hsl\(|hsla\(|oklch\(|oklab\(|[a-z]+)$/i;

/** True for user themes stored on disk (not built-in presets). */
export function isCustomTheme(theme: { id: string; type?: string }): boolean {
  if (getBuiltinTheme(theme.id)) return false;
  return theme.type !== "builtin";
}

export function isValidCssColor(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.endsWith("px") || trimmed.endsWith("rem")) return true;
  if (typeof document === "undefined") return CSS_COLOR_PATTERN.test(trimmed);
  const probe = document.createElement("span");
  probe.style.color = "";
  probe.style.color = trimmed;
  return probe.style.color !== "";
}

export function normalizeColorInput(value: string): string {
  return value.trim();
}

/** Best-effort hex for native color picker (browser only). */
export function cssColorToHex(value: string): string | null {
  if (typeof document === "undefined") return null;
  const trimmed = value.trim();
  if (!trimmed || !isValidCssColor(trimmed)) return null;

  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
    const [, r, g, b] = trimmed.match(/^#(.)(.)(.)$/i)!;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = trimmed;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  if (a === 0 || r === undefined || g === undefined || b === undefined) return null;
  const hex = `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
  return hex;
}

export function hexToRgbString(hex: string): string {
  const normalized = hex.replace("#", "");
  const full =
    normalized.length === 3
      ? normalized
          .split("")
          .map((c) => c + c)
          .join("")
      : normalized.slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgb(${r}, ${g}, ${b})`;
}

export function sanitizeThemeColors(colors: ThemeColors): ThemeColors {
  const next = { ...colors };
  for (const key of Object.keys(next) as ThemeColorKey[]) {
    const value = next[key]?.trim?.() ?? next[key];
    if (key === "glassBlur") {
      next[key] = value || "16px";
      continue;
    }
    if (value && isValidCssColor(value)) {
      next[key] = value;
    }
  }
  return next;
}
