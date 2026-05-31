import { NextRequest, NextResponse } from "next/server";
import { listRules, createRule } from "@/lib/automation/store";
import { createRuleSchema } from "@/lib/automation/schemas";

export async function GET(request: NextRequest) {
  try {
    const enabledParam = request.nextUrl.searchParams.get("enabled");
    let rules = listRules();

    if (enabledParam === "true") {
      rules = rules.filter((r) => r.enabled);
    } else if (enabledParam === "false") {
      rules = rules.filter((r) => !r.enabled);
    }

    return NextResponse.json({ rules });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to list rules" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createRuleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const rule = createRule(parsed.data);
    return NextResponse.json({ rule }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create rule" },
      { status: 500 },
    );
  }
}
