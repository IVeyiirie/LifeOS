import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { getCalendarResponse } from "@/lib/calendar";

const querySchema = z.object({
  start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const parsed = querySchema.safeParse({
    start: searchParams.get("start"),
    end: searchParams.get("end"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid range — use start=YYYY-MM-DD&end=YYYY-MM-DD" },
      { status: 400 },
    );
  }

  const { start, end } = parsed.data;
  if (start > end) {
    return NextResponse.json({ error: "start must be before end" }, { status: 400 });
  }

  const report = await getCalendarResponse(start, end);
  return NextResponse.json(report);
}
