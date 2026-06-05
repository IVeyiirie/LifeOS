"use client";

import { useEffect, useState, useRef } from "react";
import {
  Upload,
  Download,
  Plus,
  Trash2,
  Palette,
  ImageIcon,
  User,
  X,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { applyActiveTheme, reloadTheme } from "@/components/theme/theme-provider";
import { ThemeColorField } from "@/components/settings/theme-color-field";
import {
  isCustomTheme,
  sanitizeThemeColors,
  THEME_COLOR_GROUPS,
  THEME_COLOR_LABELS,
} from "@/lib/themes/color-utils";
import type { ThemeDefinition, ThemeColors } from "@/lib/themes/types";

interface ThemeSettingsProps {
  embedded?: boolean;
}

function themeApiPath(id: string) {
  return `/api/themes/${encodeURIComponent(id)}`;
}

function themeDeletePath(id: string) {
  return `/api/themes/${encodeURIComponent(id)}/delete`;
}

export default function ThemeSettings({ embedded = false }: ThemeSettingsProps) {
  const [themes, setThemes] = useState<ThemeDefinition[]>([]);
  const [activeId, setActiveId] = useState("dark-neutral");
  const [editing, setEditing] = useState<ThemeDefinition | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [themeError, setThemeError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [newThemeName, setNewThemeName] = useState("");
  const [newThemeMode, setNewThemeMode] = useState<"dark" | "light">("dark");
  const wallpaperRef = useRef<HTMLInputElement>(null);
  const avatarRef = useRef<HTMLInputElement>(null);
  const [displayName, setDisplayName] = useState("You");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const [themesRes, activeRes, settingsRes] = await Promise.all([
      fetch("/api/themes"),
      fetch("/api/themes/active"),
      fetch("/api/settings"),
    ]);
    const themesData = await themesRes.json();
    const activeData = await activeRes.json();
    const settingsData = await settingsRes.json();
    setThemes(themesData.themes ?? []);
    setActiveId(activeData.activeThemeId ?? "dark-neutral");
    setDisplayName(settingsData.displayName ?? activeData.displayName ?? "You");
    setAvatarUrl(activeData.avatarUrl ?? null);

    setEditing((current) => {
      if (!current) return current;
      const fresh = (themesData.themes as ThemeDefinition[] | undefined)?.find(
        (t) => t.id === current.id,
      );
      return fresh ?? current;
    });
  }

  function exitPreview() {
    setPreviewing(false);
    reloadTheme();
  }

  function closeEditor() {
    if (previewing) exitPreview();
    setEditing(null);
  }

  async function selectTheme(id: string) {
    if (previewing) exitPreview();
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activeThemeId: id }),
    });
    setActiveId(id);
    reloadTheme();
  }

  async function createTheme() {
    const name = newThemeName.trim();
    if (!name) {
      setThemeError("Enter a theme name");
      return;
    }
    setCreating(true);
    setThemeError(null);
    const res = await fetch("/api/themes/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, mode: newThemeMode }),
    });
    const data = await res.json().catch(() => ({}));
    setCreating(false);
    if (!res.ok || !data.theme) {
      setThemeError(data.error ?? "Failed to create theme");
      return;
    }
    setShowCreateForm(false);
    setNewThemeName("");
    await load();
    setEditing(data.theme);
  }

  async function saveTheme() {
    if (!editing || !isCustomTheme(editing)) return;
    setSaving(true);
    setThemeError(null);
    const payload = {
      ...editing,
      colors: sanitizeThemeColors(editing.colors),
    };
    const res = await fetch(themeApiPath(editing.id), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setThemeError(data.error ?? "Failed to save theme");
      return;
    }
    const data = await res.json();
    if (data.theme) setEditing(data.theme);
    await load();
    if (previewing) {
      applyActiveTheme(data.theme ?? editing);
    } else if (activeId === editing.id) {
      reloadTheme();
    }
  }

  function requestDeleteTheme(id: string, e?: React.MouseEvent) {
    e?.stopPropagation();
    e?.preventDefault();
    setThemeError(null);
    setConfirmDeleteId(id);
  }

  async function confirmDeleteTheme(id: string) {
    setDeletingId(id);
    setThemeError(null);
    try {
      const res = await fetch(themeDeletePath(id), { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok && res.status !== 404) {
        setThemeError(data.error ?? "Failed to delete theme");
        return;
      }
      if (editing?.id === id) closeEditor();
      if (data.activeThemeId) {
        setActiveId(data.activeThemeId);
        reloadTheme();
      }
      setThemes((prev) => prev.filter((t) => t.id !== id));
      await load();
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  }

  async function uploadWallpaper(themeId: string, file: File) {
    const form = new FormData();
    form.append("wallpaper", file);
    const res = await fetch(`${themeApiPath(themeId)}/upload`, { method: "POST", body: form });
    if (!res.ok) {
      setThemeError("Failed to upload wallpaper");
      return;
    }
    const data = await res.json();
    const wallpaper = data.wallpaper as string | undefined;
    if (editing?.id === themeId && wallpaper) {
      setEditing({ ...editing, wallpaper });
      if (previewing) applyActiveTheme({ ...editing, wallpaper });
    }
    await load();
    if (activeId === themeId && !previewing) reloadTheme();
  }

  async function removeWallpaper(themeId: string) {
    const res = await fetch(`${themeApiPath(themeId)}/wallpaper`, { method: "DELETE" });
    if (!res.ok) {
      setThemeError("Failed to remove wallpaper");
      return;
    }
    if (editing?.id === themeId) {
      const next = { ...editing, wallpaper: undefined };
      setEditing(next);
      if (previewing) applyActiveTheme(next);
    }
    await load();
    if (activeId === themeId) reloadTheme();
  }

  async function uploadAvatar(file: File) {
    const form = new FormData();
    form.append("avatar", file);
    await fetch("/api/profile/avatar", { method: "POST", body: form });
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName }),
    });
    setAvatarUrl(`/api/profile/avatar?t=${Date.now()}`);
    reloadTheme();
  }

  function exportTheme(theme: ThemeDefinition, e?: React.MouseEvent) {
    e?.stopPropagation();
    e?.preventDefault();
    const blob = new Blob([JSON.stringify(theme, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${theme.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importTheme(file: File) {
    const text = await file.text();
    const theme = JSON.parse(text) as ThemeDefinition;
    theme.id = `custom-${crypto.randomUUID()}`;
    theme.type = "custom";
    delete theme.wallpaper;
    const res = await fetch("/api/themes/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setThemeError(data.error ?? "Failed to import theme");
      return;
    }
    await load();
  }

  function updateColor(key: keyof ThemeColors, value: string) {
    if (!editing) return;
    const next = {
      ...editing,
      colors: { ...editing.colors, [key]: value },
    };
    setEditing(next);
    if (previewing) applyActiveTheme(next);
  }

  function previewEditing() {
    if (!editing) return;
    applyActiveTheme(editing);
    setPreviewing(true);
  }

  const panelClass = embedded ? "space-y-6" : "space-y-6";

  return (
    <div className={panelClass}>
      {themeError && (
        <p className="text-sm text-destructive rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2">
          {themeError}
        </p>
      )}

      {previewing && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-sm">
          <span>Previewing unsaved theme changes</span>
          <Button type="button" variant="outline" size="sm" onClick={exitPreview}>
            <RotateCcw className="w-4 h-4" />
            Exit preview
          </Button>
        </div>
      )}

      {/* Profile */}
      <div className={embedded ? "" : "glass-panel p-5"}>
        <h3 className="font-semibold mb-4 flex items-center gap-2 text-sm">
          <User className="w-4 h-4 text-primary" />
          Profile
        </h3>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => avatarRef.current?.click()}
            className="w-16 h-16 rounded-full bg-primary/20 border-2 border-dashed border-primary/40 flex items-center justify-center hover:bg-primary/30 transition-colors overflow-hidden shrink-0"
            title="Upload avatar"
          >
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              <Upload className="w-5 h-5 text-primary" />
            )}
          </button>
          <input
            ref={avatarRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) uploadAvatar(f);
              e.target.value = "";
            }}
          />
          <div className="flex-1 min-w-0">
            <label className="text-xs font-medium text-muted-foreground">Display name</label>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              onBlur={() =>
                fetch("/api/settings", {
                  method: "PUT",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ displayName }),
                })
              }
              className="w-full mt-1 px-3 py-2 rounded-lg border border-border/50 bg-background/50 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Theme list */}
      <div className={embedded ? "pt-2 border-t border-border/30" : "glass-panel p-5"}>
        <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
          <h3 className="font-semibold flex items-center gap-2 text-sm">
            <Palette className="w-4 h-4 text-primary" />
            Themes
            <span className="text-xs font-normal text-muted-foreground">({themes.length})</span>
          </h3>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setShowCreateForm((v) => !v);
                setThemeError(null);
              }}
            >
              <Plus className="w-4 h-4" />
              New
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const input = document.createElement("input");
                input.type = "file";
                input.accept = ".json";
                input.onchange = (e) => {
                  const f = (e.target as HTMLInputElement).files?.[0];
                  if (f) importTheme(f);
                };
                input.click();
              }}
            >
              <Upload className="w-4 h-4" />
              Import
            </Button>
          </div>
        </div>

        {showCreateForm && (
          <div className="mb-4 p-3 rounded-xl border border-border/40 bg-background/30 space-y-3">
            <div className="flex flex-wrap gap-2 items-end">
              <div className="flex-1 min-w-[140px]">
                <label className="text-xs text-muted-foreground">Theme name</label>
                <input
                  value={newThemeName}
                  onChange={(e) => setNewThemeName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && createTheme()}
                  placeholder="My theme"
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-border/50 bg-background/50 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Mode</label>
                <select
                  value={newThemeMode}
                  onChange={(e) => setNewThemeMode(e.target.value as "dark" | "light")}
                  className="mt-1 block px-3 py-2 rounded-lg border border-border/50 bg-background/50 text-sm"
                >
                  <option value="dark">Dark</option>
                  <option value="light">Light</option>
                </select>
              </div>
              <Button type="button" size="sm" onClick={createTheme} disabled={creating}>
                {creating ? "Creating..." : "Create"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowCreateForm(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-3">
          {themes.map((theme) => (
            <div
              key={theme.id}
              className={`p-4 rounded-xl border transition-all ${
                activeId === theme.id
                  ? "border-primary/50 bg-primary/10"
                  : "border-border/40 hover:border-border"
              }`}
            >
              <button
                type="button"
                className="w-full text-left"
                onClick={() => selectTheme(theme.id)}
              >
                <div className="flex items-center justify-between mb-2 gap-2">
                  <span className="font-medium text-sm truncate">{theme.name}</span>
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground shrink-0">
                    {isCustomTheme(theme) ? "Custom" : "Built-in"}
                  </span>
                </div>
                <div className="flex gap-1.5 mb-3">
                  {(["background", "primary", "accent", "card"] as const).map((k) => (
                    <div
                      key={k}
                      className="w-6 h-6 rounded-md border border-border/30 shrink-0"
                      style={{ background: theme.colors[k] }}
                      title={k}
                    />
                  ))}
                </div>
              </button>
              {isCustomTheme(theme) && (
                <div className="flex gap-1 flex-wrap items-center">
                  {confirmDeleteId === theme.id ? (
                    <div className="flex items-center gap-1 flex-wrap w-full pt-1">
                      <span className="text-xs text-muted-foreground mr-1">Delete?</span>
                      <Button
                        type="button"
                        variant="destructive"
                        size="xs"
                        disabled={deletingId === theme.id}
                        onClick={() => confirmDeleteTheme(theme.id)}
                      >
                        {deletingId === theme.id ? "Deleting..." : "Yes, delete"}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        disabled={deletingId === theme.id}
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditing(theme);
                          setThemeError(null);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={(e) => exportTheme(theme, e)}
                        aria-label="Export theme"
                      >
                        <Download className="w-3 h-3" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={(e) => requestDeleteTheme(theme.id, e)}
                        aria-label="Delete theme"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Theme editor */}
      {editing && isCustomTheme(editing) && (
        <div
          className={
            embedded ? "pt-2 border-t border-border/30 space-y-4" : "glass-panel p-5 space-y-4"
          }
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold text-sm">Edit: {editing.name}</h3>
            <Button type="button" variant="ghost" size="xs" onClick={closeEditor}>
              <X className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Use the picker, type hex/rgb, or open Palette for named colors like navy and crimson.
          </p>

          {THEME_COLOR_GROUPS.map((group) => (
            <div key={group.title}>
              <h4 className="text-xs font-medium text-muted-foreground mb-2">{group.title}</h4>
              <div className="grid sm:grid-cols-2 gap-3">
                {group.keys.map((key) => (
                  <ThemeColorField
                    key={key}
                    label={THEME_COLOR_LABELS[key]}
                    value={editing.colors[key]}
                    onChange={(value) => updateColor(key, value)}
                    dimension={key === "glassBlur"}
                  />
                ))}
              </div>
            </div>
          ))}

          <div>
            <label className="text-xs text-muted-foreground flex items-center gap-1 mb-2">
              <ImageIcon className="w-3 h-3" />
              Wallpaper (PNG/JPG)
            </label>
            {editing.wallpaper && (
              <div className="mb-2 rounded-lg overflow-hidden border border-border/40 max-w-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`${editing.wallpaper}?t=${Date.now()}`}
                  alt="Theme wallpaper preview"
                  className="w-full h-24 object-cover"
                />
              </div>
            )}
            <input
              ref={wallpaperRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadWallpaper(editing.id, f);
                e.target.value = "";
              }}
            />
            <div className="flex gap-2 flex-wrap">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => wallpaperRef.current?.click()}
              >
                <Upload className="w-4 h-4" />
                Upload wallpaper
              </Button>
              {editing.wallpaper && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => removeWallpaper(editing.id)}
                >
                  <Trash2 className="w-4 h-4" />
                  Remove wallpaper
                </Button>
              )}
            </div>
          </div>

          <div className="flex gap-2 flex-wrap">
            <Button type="button" onClick={previewEditing} variant="outline">
              Preview
            </Button>
            {previewing && (
              <Button type="button" onClick={exitPreview} variant="outline">
                <RotateCcw className="w-4 h-4" />
                Exit preview
              </Button>
            )}
            <Button type="button" onClick={saveTheme} disabled={saving}>
              {saving ? "Saving..." : "Save theme"}
            </Button>
            <Button type="button" variant="ghost" onClick={closeEditor}>
              Close
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
