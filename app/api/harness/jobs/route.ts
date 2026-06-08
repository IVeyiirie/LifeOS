import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createScheduledHarnessJob,
  deleteScheduledHarnessJob,
  listScheduledHarnessJobs,
  updateScheduledHarnessJob,
} from "@/lib/agents/harness/scheduled-jobs";

const jobSchema = z.object({
  name: z.string().min(1).max(120),
  schedule: z.string().min(5).max(80),
  prompt: z.string().min(1).max(4000),
  enabled: z.boolean().optional(),
});

export async function GET() {
  const jobs = await listScheduledHarnessJobs();
  return NextResponse.json({ jobs });
}

export async function POST(request: Request) {
  const json: unknown = await request.json().catch(() => null);
  const parsed = jobSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid job", details: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const job = await createScheduledHarnessJob(parsed.data);
  return NextResponse.json({ job }, { status: 201 });
}

export async function PUT(request: Request) {
  const json: unknown = await request.json().catch(() => null);
  const schema = z.object({
    id: z.string().uuid(),
    name: z.string().min(1).max(120).optional(),
    schedule: z.string().min(5).max(80).optional(),
    prompt: z.string().min(1).max(4000).optional(),
    enabled: z.boolean().optional(),
  });
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid job update" }, { status: 400 });
  }
  const { id, ...patch } = parsed.data;
  const job = await updateScheduledHarnessJob(id, patch);
  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ job });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const ok = await deleteScheduledHarnessJob(id);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
