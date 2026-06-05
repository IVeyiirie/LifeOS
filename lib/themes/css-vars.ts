import type { ThemeColors, ThemeColorKey } from "./types";

const CSS_VAR_MAP: Record<ThemeColorKey, string> = {
  background: "--background",
  foreground: "--foreground",
  card: "--card",
  cardForeground: "--card-foreground",
  primary: "--primary",
  primaryForeground: "--primary-foreground",
  secondary: "--secondary",
  secondaryForeground: "--secondary-foreground",
  muted: "--muted",
  mutedForeground: "--muted-foreground",
  accent: "--accent",
  accentForeground: "--accent-foreground",
  border: "--border",
  ring: "--ring",
  glassBg: "--glass-bg",
  glassBorder: "--glass-border",
  glassBlur: "--glass-blur",
  sidebar: "--sidebar",
  sidebarForeground: "--sidebar-foreground",
  sidebarAccent: "--sidebar-accent",
  success: "--success",
  warning: "--warning",
  info: "--info",
};

export function themeColorsToCssVars(colors: ThemeColors): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [key, cssVar] of Object.entries(CSS_VAR_MAP)) {
    vars[cssVar] = colors[key as ThemeColorKey];
  }
  return vars;
}

export function applyThemeToDocument(
  mode: "dark" | "light",
  colors: ThemeColors,
  wallpaper?: string,
): void {
  const root = document.documentElement;
  root.classList.remove("dark", "light");
  root.classList.add(mode);

  const vars = themeColorsToCssVars(colors);
  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value);
  }

  if (wallpaper) {
    root.style.setProperty("--theme-wallpaper", `url("${wallpaper}")`);
  } else {
    root.style.removeProperty("--theme-wallpaper");
  }
}
