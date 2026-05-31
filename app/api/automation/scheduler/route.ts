/**
 * Scheduler Status API Route
 *
 * GET  /api/automation/scheduler — returns scheduler status
 * POST /api/automation/scheduler — triggers an immediate check
 */

import { NextResponse } from "next/server";
import { getSchedulerStatus, forceRun } from "@/lib/automation/scheduler";

export async function GET() {
  return NextResponse.json(getSchedulerStatus());
}

export async function POST() {
  const count = await forceRun();
  return NextResponse.json({ triggered: true, rulesChecked: count });
}
