export interface ThemeColors {
  background: string;
  foreground: string;
  card: string;
  cardForeground: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  border: string;
  ring: string;
  glassBg: string;
  glassBorder: string;
  glassBlur: string;
  sidebar: string;
  sidebarForeground: string;
  sidebarAccent: string;
  success: string;
  warning: string;
  info: string;
}

export interface ThemeDefinition {
  id: string;
  name: string;
  type: "builtin" | "custom";
  mode: "dark" | "light";
  colors: ThemeColors;
  wallpaper?: string;
}

export type ThemeColorKey = keyof ThemeColors;
