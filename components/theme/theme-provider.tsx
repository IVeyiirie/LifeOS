"use client";

import { useEffect } from "react";
import { applyThemeToDocument } from "@/lib/themes/css-vars";
import type { ThemeDefinition } from "@/lib/themes/types";

export function applyActiveTheme(theme: ThemeDefinition) {
  applyThemeToDocument(theme.mode, theme.colors, theme.wallpaper);
  localStorage.setItem("life-os-active-theme", theme.id);
}

export default function ThemeProvider() {
  useEffect(() => {
    fetch("/api/themes/active")
      .then((res) => res.json())
      .then((data) => {
        if (data.theme) applyActiveTheme(data.theme);
      })
      .catch(() => {});

    const onStorage = (e: StorageEvent) => {
      if (e.key === "life-os-theme-reload") {
        fetch("/api/themes/active")
          .then((res) => res.json())
          .then((data) => {
            if (data.theme) applyActiveTheme(data.theme);
          });
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return null;
}

export function reloadTheme() {
  localStorage.setItem("life-os-theme-reload", Date.now().toString());
  fetch("/api/themes/active")
    .then((res) => res.json())
    .then((data) => {
      if (data.theme) applyActiveTheme(data.theme);
    });
}
