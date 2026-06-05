import { NextRequest, NextResponse } from "next/server";
import { getThemeWallpaperPath, removeThemeWallpaper, isBuiltinThemeId } from "@/lib/themes/store";
import { readFileSync } from "node:fs";
import path from "node:path";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const wallpaperPath = getThemeWallpaperPath(id);
  if (!wallpaperPath) {
    return NextResponse.json({ error: "No wallpaper" }, { status: 404 });
  }

  const ext = path.extname(wallpaperPath).toLowerCase();
  const contentType =
    ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";

  const buffer = readFileSync(wallpaperPath);
  return new NextResponse(buffer, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=86400",
    },
  });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (isBuiltinThemeId(id)) {
    return NextResponse.json({ error: "Cannot modify built-in theme" }, { status: 400 });
  }
  if (!removeThemeWallpaper(id)) {
    return NextResponse.json({ error: "Theme not found" }, { status: 404 });
  }
  return NextResponse.json({ removed: true });
}
