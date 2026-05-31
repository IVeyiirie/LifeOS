import { NextResponse } from "next/server";
import { noteSlugSchema } from "@/lib/notes";
import { getBacklinks } from "@/lib/notes/backlinks";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const parsed = noteSlugSchema.safeParse(slug);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
  }

  try {
    const backlinks = await getBacklinks(parsed.data);
    return NextResponse.json({ backlinks });
  } catch (error) {
    console.error("Backlinks error:", error);
    return NextResponse.json(
      { error: "Failed to fetch backlinks" },
      { status: 500 },
    );
  }
}
