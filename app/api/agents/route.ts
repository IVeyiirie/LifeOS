import { NextResponse } from "next/server";
import { listAgents } from "@/lib/agents/store";
import { getAgentSchedulerStatus } from "@/lib/agents/scheduler";

export async function GET() {
  const agents = listAgents();
  const scheduler = getAgentSchedulerStatus();
  return NextResponse.json({ agents, scheduler });
}
