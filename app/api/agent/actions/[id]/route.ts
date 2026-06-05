import { NextResponse } from "next/server";
import {
  executeHarnessAction,
  getProposedAction,
  removeProposedAction,
} from "@/lib/agents/harness";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const body = (await request.json().catch(() => ({}))) as {
    action?: "approve" | "reject";
  };

  if (body.action === "reject") {
    removeProposedAction(id);
    return NextResponse.json({ ok: true, status: "rejected" });
  }

  const proposed = getProposedAction(id);
  if (!proposed) {
    return NextResponse.json({ error: "Action expired or not found" }, { status: 404 });
  }

  const outcome = await executeHarnessAction(proposed.payload);
  removeProposedAction(id);

  if (!outcome.ok) {
    return NextResponse.json({ error: outcome.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true, status: "approved", result: outcome.result });
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const proposed = getProposedAction(id);
  if (!proposed) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ action: proposed });
}
