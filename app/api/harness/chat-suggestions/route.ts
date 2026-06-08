import { NextResponse } from "next/server";
import { listNoteFiles } from "@/lib/notes";
import { listTasks } from "@/lib/tasks/fs";
import type { CommandSuggestion } from "@/lib/agents/harness/chat-commands";

export async function GET() {
  const [notes, tasks] = await Promise.all([
    listNoteFiles().catch(() => []),
    listTasks().catch(() => []),
  ]);

  const references: CommandSuggestion[] = [
    ...notes.slice(0, 12).map((n) => ({
      prefix: "@" as const,
      label: `@${n.slug}`,
      insert: `@${n.slug} `,
      description: n.title,
    })),
    ...tasks
      .filter((t) => !t.completed)
      .slice(0, 8)
      .map((t) => ({
        prefix: "@" as const,
        label: `@${t.id.slice(0, 8)}…`,
        insert: `@${t.id} `,
        description: t.title,
      })),
  ];

  return NextResponse.json({ references });
}
