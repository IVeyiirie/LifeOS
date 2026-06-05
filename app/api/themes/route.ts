import { NextResponse } from "next/server";
import { listThemes } from "@/lib/themes/store";

export async function GET() {
  return NextResponse.json({ themes: listThemes() });
}
