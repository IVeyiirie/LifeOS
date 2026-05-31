import { NextRequest, NextResponse } from "next/server";
import { searchNodes } from "@/lib/graph";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q");
  if (!query || query.length < 2) {
    return NextResponse.json({ nodes: [] });
  }

  try {
    const nodes = await searchNodes(query);
    return NextResponse.json({ nodes });
  } catch (error) {
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
