import { NextResponse } from "next/server";

/** Placeholder API route — infrastructure health checks come in Phase 2. */
export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "life-os",
    phase: 1,
  });
}
