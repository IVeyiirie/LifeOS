const DEEPSEEK_BASE = "https://api.deepseek.com/v1";

export function getDeepseekChatModel(): string {
  return process.env.DEEPSEEK_CHAT_MODEL ?? "deepseek-v4-flash";
}

export function getDeepseekApiKey(): string | undefined {
  return process.env.DEEPSEEK_API_KEY;
}

export function isDeepseekConfigured(): boolean {
  return !!getDeepseekApiKey();
}

export type ChatMessage = {
  role: "user" | "assistant" | "system";
  content: string;
};

/**
 * Stream a chat completion, invoking onToken for each delta.
 * Returns the full assembled text, or null on failure.
 */
export async function chatStreamMessages(
  messages: ChatMessage[],
  onToken?: (token: string) => void,
): Promise<string | null> {
  const apiKey = getDeepseekApiKey();
  if (!apiKey) return null;

  try {
    const res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: getDeepseekChatModel(),
        messages,
        stream: true,
      }),
    });

    if (!res.ok || !res.body) return null;

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let full = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith("data: ")) continue;
        const data = trimmed.slice(6);
        if (data === "[DONE]") continue;

        try {
          const parsed = JSON.parse(data);
          const token = parsed.choices?.[0]?.delta?.content;
          if (token) {
            full += token;
            onToken?.(token);
          }
          if (parsed.usage) {
            const { recordTokenUsage } = await import("@/lib/ai/usage");
            recordTokenUsage(parsed.usage);
          }
        } catch {
          // skip malformed lines
        }
      }
    }

    return full.trim() || null;
  } catch (error) {
    console.error("Deepseek stream messages error:", error);
    return null;
  }
}

/**
 * Streaming chat completion via Deepseek.
 * Returns a ReadableStream of token strings for SSE consumption.
 */
export async function chatStream(
  messages: ChatMessage[],
  context?: { slugs?: string[] },
): Promise<ReadableStream<string> | null> {
  const apiKey = getDeepseekApiKey();
  if (!apiKey) return null;

  const systemPrompt = context?.slugs?.length
    ? `You are a helpful assistant with access to the user's notes (${context.slugs.join(", ")}). Answer based on the user's knowledge base.`
    : "You are a helpful personal growth assistant. Answer thoughtfully and concisely.";

  try {
    const res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: getDeepseekChatModel(),
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        stream: true,
      }),
    });

    if (!res.ok || !res.body) return null;

    const reader = res.body.getReader();
    const decoder = new TextDecoder();

    return new ReadableStream({
      async start(controller) {
        try {
          let buffer = "";
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed || !trimmed.startsWith("data: ")) continue;
              const data = trimmed.slice(6);
              if (data === "[DONE]") continue;

              try {
                const parsed = JSON.parse(data);
                const token = parsed.choices?.[0]?.delta?.content;
                if (token) controller.enqueue(token);
              } catch {
                // skip malformed lines
              }
            }
          }
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });
  } catch (error) {
    console.error("Deepseek chat stream error:", error);
    return null;
  }
}

/**
 * Non-streaming completion (for tagging, summarization, etc.).
 */
export async function chatComplete(
  messages: ChatMessage[],
): Promise<string | null> {
  const apiKey = getDeepseekApiKey();
  if (!apiKey) return null;

  try {
    const res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: getDeepseekChatModel(),
        messages,
        stream: false,
      }),
    });

    if (!res.ok) return null;

    const data = await res.json();
    const { recordTokenUsage } = await import("@/lib/ai/usage");
    recordTokenUsage(data.usage);
    return data.choices?.[0]?.message?.content ?? null;
  } catch (error) {
    console.error("Deepseek complete error:", error);
    return null;
  }
}

/**
 * JSON-mode completion for structured harness responses.
 */
export async function chatCompleteJson<T>(
  messages: ChatMessage[],
): Promise<T | null> {
  const apiKey = getDeepseekApiKey();
  if (!apiKey) return null;

  try {
    const res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: getDeepseekChatModel(),
        messages,
        stream: false,
        response_format: { type: "json_object" },
      }),
    });

    if (!res.ok) return null;

    const data = await res.json();
    const { recordTokenUsage } = await import("@/lib/ai/usage");
    recordTokenUsage(data.usage);
    const content = data.choices?.[0]?.message?.content;
    if (!content || typeof content !== "string") return null;

    return JSON.parse(content) as T;
  } catch (error) {
    console.error("Deepseek JSON complete error:", error);
    return null;
  }
}
