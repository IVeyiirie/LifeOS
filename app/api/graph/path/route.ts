import { NextRequest, NextResponse } from "next/server";
import { findPath } from "@/lib/graph";

export async function GET(request: NextRequest) {
  const from = request.nextUrl.searchParams.get("from");
  const to = request.nextUrl.searchParams.get("to");
  if (!from || !to) {
    return NextResponse.json(
      { error: "Need 'from' and 'to' params" },
      { status: 400 },
    );
  }

  try {
    const path = await findPath(from, to);
    if (!path) {
      return NextResponse.json({ path: null, message: "No path found" });
    }
    return NextResponse.json({ path });
  } catch (error) {
    return NextResponse.json({ error: "Path find failed" }, { status: 500 });
  }
}
