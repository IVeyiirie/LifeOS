"use client";

import { useEffect, useState, useRef } from "react";
import { Upload, Download, Plus, Trash2, Palette, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { applyActiveTheme, reloadTheme } from "@/components/theme/theme-provider";
import type { ThemeDefinition, ThemeColors } from "@/lib/themes/types";

const COLOR_KEYS: (keyof ThemeColors)[] = [
  "background",
  "foreground",
  "primary",
  "primaryForeground",
  "card",
  "muted",
  "border",
  "glassBg",
  "glassBorder",
];

export default function ThemeSettings() {
  const [themes, setThemes] = useState<ThemeDefinition[]>([]);
  const [activeId, setActiveId] = useState("dark-neutral");
  const [editing, setEditing] = useState<ThemeDefinition | null>(null);
  const [saving, setSaving] = useState(false);
  const wallpaperRef = useRef<HTMLInputElement>(null);
  const avatarRef = useRef<HTMLInputElement>(null);
  const [displayName, setDisplayName] = useState("You");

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
    setDisplayName(settingsData.displayName ?? "You");
  }

  async function selectTheme(id: string) {
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activeThemeId: id }),
    });
    setActiveId(id);
    reloadTheme();
  }

  async function createTheme() {
    const name = prompt("Theme name:");
    if (!name) return;
    const mode = confirm("Dark mode? (Cancel for light)") ? "dark" : "light";
    const res = await fetch("/api/themes/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, mode }),
    });
    const data = await res.json();
    if (data.theme) {
      setThemes((prev) => [...prev, data.theme]);
      setEditing(data.theme);
    }
  }

  async function saveTheme() {
    if (!editing || editing.type === "builtin") return;
    setSaving(true);
    await fetch(`/api/themes/${editing.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });
    setSaving(false);
    load();
    if (activeId === editing.id) reloadTheme();
  }

  async function deleteTheme(id: string) {
    if (!confirm("Delete this custom theme?")) return;
    await fetch(`/api/themes/${id}`, { method: "DELETE" });
    load();
  }

  async function uploadWallpaper(themeId: string, file: File) {
    const form = new FormData();
    form.append("wallpaper", file);
    await fetch(`/api/themes/${themeId}/upload`, { method: "POST", body: form });
    load();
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
    reloadTheme();
  }

  function exportTheme(theme: ThemeDefinition) {
    const blob = new Blob([JSON.stringify(theme, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${theme.id}.json`;
    a.click();
  }

  async function importTheme(file: File) {
    const text = await file.text();
    const theme = JSON.parse(text) as ThemeDefinition;
    theme.id = `custom-${Date.now()}`;
    theme.type = "custom";
    await fetch("/api/themes/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme }),
    });
    load();
  }

  function updateColor(key: keyof ThemeColors, value: string) {
    if (!editing) return;
    setEditing({
      ...editing,
      colors: { ...editing.colors, [key]: value },
    });
  }

  function previewEditing() {
    if (editing) applyActiveTheme(editing);
  }

  return (
    <div className="space-y-6">
      {/* Profile */}
      <div className="glass-panel">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Upload className="w-4 h-4 text-primary" />
          Profile
        </h3>
        <div className="flex items-center gap-4">
          <button
            onClick={() => avatarRef.current?.click()}
            className="w-16 h-16 rounded-full bg-primary/20 border-2 border-dashed border-primary/40 flex items-center justify-center hover:bg-primary/30 transition-colors overflow-hidden"
          >
            <Upload className="w-5 h-5 text-primary" />
          </button>
          <input
            ref={avatarRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) uploadAvatar(f);
            }}
          />
          <div className="flex-1">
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
      <div className="glass-panel">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold flex items-center gap-2">
            <Palette className="w-4 h-4 text-primary" />
            Themes
          </h3>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={createTheme}>
              <Plus className="w-4 h-4" />
              New
            </Button>
            <Button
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

        <div className="grid sm:grid-cols-2 gap-3">
          {themes.map((theme) => (
            <div
              key={theme.id}
              className={`p-4 rounded-xl border transition-all cursor-pointer ${
                activeId === theme.id
                  ? "border-primary/50 bg-primary/10"
                  : "border-border/40 hover:border-border"
              }`}
              onClick={() => selectTheme(theme.id)}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-sm">{theme.name}</span>
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  {theme.type === "builtin" ? "Built-in" : "Custom"}
                </span>
              </div>
              <div className="flex gap-1.5 mb-3">
                {["background", "primary", "accent", "card"].map((k) => (
                  <div
                    key={k}
                    className="w-6 h-6 rounded-md border border-border/30"
                    style={{
                      background: theme.colors[k as keyof ThemeColors],
                    }}
                  />
                ))}
              </div>
              <div className="flex gap-1">
                {theme.type === "custom" && (
                  <>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditing(theme);
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        exportTheme(theme);
                      }}
                    >
                      <Download className="w-3 h-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteTheme(theme.id);
                      }}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Theme editor */}
      {editing && editing.type === "custom" && (
        <div className="glass-panel space-y-4">
          <h3 className="font-semibold">Edit: {editing.name}</h3>

          <div className="grid sm:grid-cols-2 gap-3">
            {COLOR_KEYS.map((key) => (
              <div key={key}>
                <label className="text-xs text-muted-foreground capitalize">
                  {key.replace(/([A-Z])/g, " $1")}
                </label>
                <input
                  value={editing.colors[key]}
                  onChange={(e) => updateColor(key, e.target.value)}
                  className="w-full mt-1 px-2 py-1.5 rounded-lg border border-border/50 bg-background/50 text-xs font-mono"
                />
              </div>
            ))}
          </div>

          <div>
            <label className="text-xs text-muted-foreground flex items-center gap-1 mb-2">
              <ImageIcon className="w-3 h-3" />
              Wallpaper (PNG/JPG)
            </label>
            <input
              ref={wallpaperRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadWallpaper(editing.id, f);
              }}
            />
            <Button variant="outline" size="sm" onClick={() => wallpaperRef.current?.click()}>
              <Upload className="w-4 h-4" />
              Upload wallpaper
            </Button>
          </div>

          <div className="flex gap-2">
            <Button onClick={previewEditing} variant="outline">
              Preview
            </Button>
            <Button onClick={saveTheme} disabled={saving}>
              {saving ? "Saving..." : "Save theme"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
