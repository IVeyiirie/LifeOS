import { NextRequest, NextResponse } from "next/server";
import { getRule, updateRule, deleteRule } from "@/lib/automation/store";
import { updateRuleSchema } from "@/lib/automation/schemas";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const rule = getRule(id);

    if (!rule) {
      return NextResponse.json(
        { error: "Rule not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ rule });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to get rule" },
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

    // Verify rule exists before validating body
    const existing = getRule(id);
    if (!existing) {
      return NextResponse.json(
        { error: "Rule not found" },
        { status: 404 },
      );
    }

    const body = await request.json();
    const parsed = updateRuleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const rule = updateRule(id, parsed.data as any);
    return NextResponse.json({ rule });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to update rule" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const deleted = deleteRule(id);

    if (!deleted) {
      return NextResponse.json(
        { error: "Rule not found" },
        { status: 404 },
      );
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to delete rule" },
      { status: 500 },
    );
  }
}
