import { NextRequest, NextResponse } from "next/server";
import { getAgent, updateAgent, getAgentRuns } from "@/lib/agents/store";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const agent = getAgent(id);

    if (!agent) {
      return NextResponse.json(
        { error: "Agent not found" },
        { status: 404 },
      );
    }

    const runs = await getAgentRuns(id, 20);

    return NextResponse.json({ agent, runs });
  } catch {
    return NextResponse.json(
      { error: "Failed to get agent" },
      { status: 500 },
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    const existing = getAgent(id);
    if (!existing) {
      return NextResponse.json(
        { error: "Agent not found" },
        { status: 404 },
      );
    }

    const body = await request.json();
    const agent = updateAgent(id, body);

    return NextResponse.json({ agent });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update agent";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
