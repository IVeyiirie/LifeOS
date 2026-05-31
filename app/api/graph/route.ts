import { NextResponse } from "next/server";
import { getGraph } from "@/lib/graph";

export async function GET() {
  try {
    const graphData = await getGraph();
    return NextResponse.json(graphData);
  } catch (error) {
    console.error("Graph API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch graph data" },
      { status: 500 },
    );
  }
}
