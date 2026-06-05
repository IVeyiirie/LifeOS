import { NextResponse } from "next/server";
import { getUsageReport } from "@/lib/ai/usage";

export async function GET() {
  return NextResponse.json(getUsageReport());
}
