import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  readdirSync,
  copyFileSync,
  rmSync,
  unlinkSync,
} from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { ThemeDefinition } from "./types";
import { BUILTIN_THEMES, getBuiltinTheme } from "./presets";

const THEMES_DIR = path.join(process.cwd(), ".rpiv", "themes");
const UPLOADS_DIR = path.join(process.cwd(), "data", "uploads");

function ensureThemesDir() {
  if (!existsSync(THEMES_DIR)) mkdirSync(THEMES_DIR, { recursive: true });
}

function resolveWallpaperUrl(id: string): string | undefined {
  const dir = path.join(THEMES_DIR, id);
  for (const file of ["wallpaper.png", "wallpaper.jpg", "wallpaper.webp"]) {
    if (existsSync(path.join(dir, file))) {
      return `/api/themes/${id}/wallpaper`;
    }
  }
  return undefined;
}

export function isBuiltinThemeId(id: string): boolean {
  return Boolean(getBuiltinTheme(id));
}

export function isCustomThemeOnDisk(id: string): boolean {
  if (isBuiltinThemeId(id)) return false;
  return existsSync(path.join(THEMES_DIR, id, "theme.json"));
}

export function listThemes(): ThemeDefinition[] {
  const custom = listCustomThemes();
  return [...BUILTIN_THEMES, ...custom];
}

export function listCustomThemes(): ThemeDefinition[] {
  ensureThemesDir();
  const dirs = readdirSync(THEMES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);

  const themes: ThemeDefinition[] = [];
  for (const id of dirs) {
    const theme = getTheme(id);
    if (theme) themes.push(theme);
  }
  return themes;
}

export function getTheme(id: string): ThemeDefinition | undefined {
  const builtin = getBuiltinTheme(id);
  if (builtin) return { ...builtin };

  ensureThemesDir();
  const themePath = path.join(THEMES_DIR, id, "theme.json");
  if (!existsSync(themePath)) return undefined;

  try {
    const theme = JSON.parse(readFileSync(themePath, "utf-8")) as ThemeDefinition;
    theme.id = id;
    theme.type = "custom";
    theme.wallpaper = resolveWallpaperUrl(id);
    return theme;
  } catch {
    return undefined;
  }
}

export function saveCustomTheme(theme: ThemeDefinition): ThemeDefinition {
  ensureThemesDir();
  const dir = path.join(THEMES_DIR, theme.id);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

  const { wallpaper: _wallpaper, ...rest } = theme;
  const toSave = { ...rest, type: "custom" as const };
  writeFileSync(path.join(dir, "theme.json"), JSON.stringify(toSave, null, 2), "utf-8");
  return getTheme(theme.id)!;
}

export function deleteCustomTheme(id: string): boolean {
  if (isBuiltinThemeId(id)) return false;
  const dir = path.join(THEMES_DIR, id);
  if (!existsSync(dir)) return false;
  rmSync(dir, { recursive: true, force: true });
  return !existsSync(dir);
}

export function createCustomTheme(
  name: string,
  mode: "dark" | "light",
  baseThemeId = mode === "dark" ? "dark-neutral" : "light-soft",
): ThemeDefinition {
  const base = getBuiltinTheme(baseThemeId) ?? BUILTIN_THEMES[0]!;
  const theme: ThemeDefinition = {
    ...base,
    id: `custom-${crypto.randomUUID()}`,
    name,
    type: "custom",
    mode,
    colors: { ...base.colors },
  };
  return saveCustomTheme(theme);
}

export function getThemeWallpaperPath(id: string): string | null {
  const dir = path.join(THEMES_DIR, id);
  for (const file of ["wallpaper.png", "wallpaper.jpg", "wallpaper.webp"]) {
    const p = path.join(dir, file);
    if (existsSync(p)) return p;
  }
  return null;
}

export function saveThemeWallpaper(id: string, sourcePath: string): void {
  ensureThemesDir();
  const dir = path.join(THEMES_DIR, id);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  removeThemeWallpaperFiles(id);
  const ext = path.extname(sourcePath) || ".png";
  copyFileSync(sourcePath, path.join(dir, `wallpaper${ext}`));
}

function removeThemeWallpaperFiles(id: string): void {
  const dir = path.join(THEMES_DIR, id);
  for (const file of ["wallpaper.png", "wallpaper.jpg", "wallpaper.webp"]) {
    const p = path.join(dir, file);
    if (existsSync(p)) unlinkSync(p);
  }
}

export function removeThemeWallpaper(id: string): boolean {
  if (isBuiltinThemeId(id)) return false;
  const dir = path.join(THEMES_DIR, id);
  if (!existsSync(dir)) return false;
  removeThemeWallpaperFiles(id);
  return true;
}

export function getAvatarPath(): string | null {
  if (!existsSync(UPLOADS_DIR)) return null;
  for (const file of ["avatar.png", "avatar.jpg", "avatar.webp"]) {
    const p = path.join(UPLOADS_DIR, file);
    if (existsSync(p)) return p;
  }
  return null;
}

export function getAvatarUrl(): string | null {
  return getAvatarPath() ? "/api/profile/avatar" : null;
}
