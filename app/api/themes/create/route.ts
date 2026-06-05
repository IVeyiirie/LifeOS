import { NextRequest, NextResponse } from "next/server";
import { createCustomTheme, saveCustomTheme } from "@/lib/themes/store";
import type { ThemeDefinition } from "@/lib/themes/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, mode, baseThemeId, theme: fullTheme } = body;

    if (fullTheme) {
      const saved = saveCustomTheme(fullTheme as ThemeDefinition);
      return NextResponse.json({ theme: saved }, { status: 201 });
    }

    if (!name || !mode) {
      return NextResponse.json({ error: "name and mode required" }, { status: 400 });
    }

    const theme = createCustomTheme(name, mode, baseThemeId);
    return NextResponse.json({ theme }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: "Failed to create theme" }, { status: 500 });
  }
}
