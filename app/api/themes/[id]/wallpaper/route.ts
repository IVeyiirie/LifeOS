import { NextResponse } from "next/server";
import { getThemeWallpaperPath } from "@/lib/themes/store";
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
