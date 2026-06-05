import { NextRequest, NextResponse } from "next/server";
import { createCustomTheme, saveCustomTheme, isBuiltinThemeId } from "@/lib/themes/store";
import type { ThemeDefinition } from "@/lib/themes/types";
import crypto from "node:crypto";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, mode, baseThemeId, theme: fullTheme } = body;

    if (fullTheme) {
      const theme = fullTheme as ThemeDefinition;
      if (!theme.name?.trim()) {
        return NextResponse.json({ error: "Theme name required" }, { status: 400 });
      }
      if (!theme.id || isBuiltinThemeId(theme.id)) {
        theme.id = `custom-${crypto.randomUUID()}`;
      }
      theme.type = "custom";
      delete theme.wallpaper;
      const saved = saveCustomTheme(theme);
      return NextResponse.json({ theme: saved }, { status: 201 });
    }

    if (!name?.trim() || !mode) {
      return NextResponse.json({ error: "Name and mode required" }, { status: 400 });
    }

    const theme = createCustomTheme(name.trim(), mode, baseThemeId);
    return NextResponse.json({ theme }, { status: 201 });
  } catch (e) {
    console.error("Theme create error:", e);
    return NextResponse.json({ error: "Failed to create theme" }, { status: 500 });
  }
}
