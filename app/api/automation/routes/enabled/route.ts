import { NextRequest, NextResponse } from "next/server";
import { getRule, updateRule } from "@/lib/automation/store";

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { ruleIds, enabled } = body as {
      ruleIds: string[];
      enabled: boolean;
    };

    if (!Array.isArray(ruleIds) || ruleIds.length === 0) {
      return NextResponse.json(
        { error: "ruleIds must be a non-empty array of strings" },
        { status: 400 },
      );
    }

    if (typeof enabled !== "boolean") {
      return NextResponse.json(
        { error: "enabled must be a boolean" },
        { status: 400 },
      );
    }

    let updatedCount = 0;

    for (const id of ruleIds) {
      const rule = getRule(id);
      if (rule) {
        updateRule(id, { enabled });
        updatedCount++;
      }
    }

    return NextResponse.json({ updated: updatedCount });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to update rule enabled state" },
      { status: 500 },
    );
  }
}
