import { NextRequest, NextResponse } from "next/server";
import {
  getTheme,
  saveCustomTheme,
  deleteCustomTheme,
  createCustomTheme,
  getThemeWallpaperPath,
} from "@/lib/themes/store";
import { readFileSync } from "node:fs";
import type { ThemeDefinition } from "@/lib/themes/types";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const theme = getTheme(id);
  if (!theme) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ theme });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const existing = getTheme(id);
  if (!existing || existing.type === "builtin") {
    return NextResponse.json({ error: "Cannot edit builtin theme" }, { status: 400 });
  }

  const body = (await request.json()) as Partial<ThemeDefinition>;
  const updated = saveCustomTheme({ ...existing, ...body, id, type: "custom" });
  return NextResponse.json({ theme: updated });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!deleteCustomTheme(id)) {
    return NextResponse.json({ error: "Cannot delete" }, { status: 400 });
  }
  return NextResponse.json({ deleted: true });
}
