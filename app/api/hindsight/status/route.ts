import { NextResponse } from "next/server";
import { checkHindsight } from "@/lib/ai/hindsight";

export async function GET() {
  const result = await checkHindsight();
  return NextResponse.json(result, { status: result.ok ? 200 : 503 });
}
