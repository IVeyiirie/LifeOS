/** Strip harness protocol JSON leaked into user-facing streamed replies. */

const NEED_TOOLS_RE =
  /\{"status"\s*:\s*"need_tools"[\s\S]*?"readTools"\s*:\s*\[[\s\S]*?\]\s*\}/g;

const DONE_METADATA_RE =
  /\{"status"\s*:\s*"done"[\s\S]*?"proposedActions"\s*:\s*\[[\s\S]*?\][\s\S]*?\}/g;

export function sanitizeHarnessStreamReply(text: string): string {
  let cleaned = text.replace(NEED_TOOLS_RE, "").replace(DONE_METADATA_RE, "");
  cleaned = cleaned.replace(/\n{3,}/g, "\n\n").trim();
  return cleaned;
}

/** Tool results for the streaming step — omit need_tools assistant JSON the model might echo. */
export function toolContextForStreaming(
  toolResultMessages: { role: string; content: string }[],
): { role: "user"; content: string }[] {
  const summaries = toolResultMessages.filter(
    (m) => m.role === "user" && m.content.startsWith("Tool results"),
  );
  if (summaries.length === 0) return [];

  const combined = summaries.map((m) => m.content).join("\n\n");
  return [
    {
      role: "user",
      content: `[Harness: tools finished — use the data below in your reply. NEVER output JSON, need_tools, readTools, or proposedActions in your message.]\n\n${combined}`,
    },
  ];
}
