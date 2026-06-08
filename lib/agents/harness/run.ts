import { randomUUID } from "node:crypto";
import { chatCompleteJson, chatStreamMessages } from "@/lib/ai/deepseek";
import type { ChatMessage } from "@/lib/ai/deepseek";
import { getTokenUsage } from "@/lib/ai/usage";
import { readSettings } from "@/lib/settings/store";
import { writeMemory } from "@/lib/agents/memory";
import { parseChatCommands } from "./chat-commands";
import {
  buildManagedHarnessContext,
  trimHistoryToBudget,
} from "./context-manager";
import { prepareHarnessHistory } from "./summarize-history";
import {
  buildHarnessMessages,
  buildHarnessSystemPrompt,
  buildStreamingSystemPrompt,
} from "./prompts";
import {
  executeReadTools,
  type HarnessReadToolCall,
} from "./read-tools";
import { describeAction } from "./tools";
import { HARNESS_LIMITS } from "./limits";
import { storeProposedActions } from "./pending";
import {
  sanitizeHarnessStreamReply,
  toolContextForStreaming,
} from "./stream-sanitize";
import type {
  HarnessActionPayload,
  HarnessTurnResult,
  ProposedAction,
} from "./types";
import type { AgentQuestion } from "./chat-interaction";
import { HARNESS_AGENT_ID } from "./types";

const MAX_TOOL_ROUNDS = 3;

type RawAgentQuestion = {
  id?: string;
  prompt: string;
  options: { id?: string; label: string }[];
  allowMultiple?: boolean;
  allowCustom?: boolean;
  customLabel?: string;
};

type LoopResponse =
  | {
      status: "need_tools";
      readTools?: HarnessReadToolCall[];
    }
  | {
      status: "done";
      proposedActions?: HarnessActionPayload[];
      agentQuestions?: RawAgentQuestion[];
      rememberExplicit?: string;
      rememberTurn?: string;
    };

export type HarnessStreamEvent =
  | { type: "status"; message: string }
  | { type: "token"; token: string }
  | {
      type: "sessionSummary";
      summary: string;
      compressedMessageCount: number;
    }
  | { type: "proposedActions"; proposedActions: ProposedAction[] }
  | { type: "agentQuestions"; agentQuestions: AgentQuestion[] }
  | { type: "error"; error: string };

export async function runHarnessTurn(
  userMessage: string,
  history: ChatMessage[] = [],
): Promise<HarnessTurnResult> {
  let result: HarnessTurnResult = {
    message: "",
    proposedActions: [],
  };

  await runHarnessTurnStream(userMessage, history, (event) => {
    if (event.type === "token") {
      result = { ...result, message: result.message + event.token };
    } else if (event.type === "proposedActions") {
      result = { ...result, proposedActions: event.proposedActions };
    } else if (event.type === "agentQuestions") {
      result = { ...result, agentQuestions: event.agentQuestions };
    } else if (event.type === "sessionSummary") {
      result = {
        ...result,
        sessionSummary: {
          summary: event.summary,
          compressedMessageCount: event.compressedMessageCount,
        },
      };
    } else if (event.type === "error") {
      result = {
        ...result,
        message: event.error,
      };
    }
  });

  return result;
}

export async function runHarnessTurnStream(
  userMessage: string,
  history: ChatMessage[] = [],
  emit: (event: HarnessStreamEvent) => void,
  opts?: { continuation?: boolean },
): Promise<HarnessTurnResult> {
  const usageBefore = getTokenUsage();
  const commands = parseChatCommands(userMessage);
  const settings = readSettings();

  const prepared = await prepareHarnessHistory(history);
  prepared.history = trimHistoryToBudget(prepared.history, settings);

  if (prepared.summarized && prepared.summary) {
    emit({
      type: "sessionSummary",
      summary: prepared.summary,
      compressedMessageCount: prepared.compressedMessageCount ?? 0,
    });
  }

  const managed = await buildManagedHarnessContext({
    userQuery: commands.displayMessage,
    commands,
    historyLength: history.length,
    settings,
  });

  const systemPrompt = await buildHarnessSystemPrompt(managed.contextJson, {
    id: settings.agentPersona,
    customInstructions: settings.agentCustomInstructions,
  }, { continuation: opts?.continuation });

  const enrichedUserMessage = commands.enrichedMessage;
  const toolResultMessages: ChatMessage[] = [];
  let toolRounds = 0;
  let donePayload: LoopResponse | null = null;

  emit({ type: "status", message: "Thinking…" });

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const messages = buildHarnessMessages(
      systemPrompt,
      prepared.history,
      enrichedUserMessage,
      toolResultMessages,
    );

    const raw = await chatCompleteJson<LoopResponse>(messages);
    if (!raw) break;

    if (raw.status === "need_tools" && raw.readTools?.length) {
      toolRounds += 1;
      const toolNames = raw.readTools.map((t) => t.name).join(", ");
      emit({
        type: "status",
        message: `Using tools: ${toolNames}`,
      });

      const mergedTools = mergeToolHints(commands.toolHints, raw.readTools);
      const results = await executeReadTools(mergedTools);

      toolResultMessages.push({
        role: "assistant",
        content: JSON.stringify({ status: "need_tools", readTools: mergedTools }),
      });
      toolResultMessages.push({
        role: "user",
        content: `Tool results (round ${toolRounds}):\n${JSON.stringify(results, null, 2)}`,
      });
      continue;
    }

    if (raw.status === "done") {
      donePayload = raw;
      break;
    }

    break;
  }

  emit({ type: "status", message: "Composing response…" });

  const streamSystem = buildStreamingSystemPrompt(systemPrompt, {
    continuation: opts?.continuation,
  });
  const streamMessages = buildHarnessMessages(
    streamSystem,
    prepared.history,
    enrichedUserMessage,
    toolContextForStreaming(toolResultMessages),
  );

  let rawMessage = "";
  let lastSanitized = "";
  const streamed = await chatStreamMessages(streamMessages, (token) => {
    rawMessage += token;
    const sanitized = sanitizeHarnessStreamReply(rawMessage);
    const delta = sanitized.slice(lastSanitized.length);
    lastSanitized = sanitized;
    if (delta) emit({ type: "token", token: delta });
  });

  let message = lastSanitized;

  if (!streamed) {
    const fallback =
      "I'm having trouble responding right now. Check that DEEPSEEK_API_KEY is set and try again.";
    if (!message) {
      message = fallback;
      lastSanitized = fallback;
      emit({ type: "token", token: fallback });
    }
  }

  message = sanitizeHarnessStreamReply(message);

  const proposedActions = buildProposedActions(donePayload?.proposedActions);
  const agentQuestions = buildAgentQuestions(donePayload?.agentQuestions);
  storeProposedActions(proposedActions);

  if (proposedActions.length > 0) {
    emit({ type: "proposedActions", proposedActions });
  }

  if (agentQuestions.length > 0) {
    emit({ type: "agentQuestions", agentQuestions });
  }

  await persistHarnessMemory(
    {
      rememberExplicit: donePayload?.rememberExplicit,
      rememberTurn: donePayload?.rememberTurn,
    },
    commands.displayMessage,
  );

  const usageAfter = getTokenUsage();

  return {
    message: message.trim(),
    proposedActions,
    agentQuestions,
    rememberExplicit: donePayload?.rememberExplicit,
    rememberTurn: donePayload?.rememberTurn,
    toolRounds,
    tokensUsed: {
      input: usageAfter.inputTokens - usageBefore.inputTokens,
      output: usageAfter.outputTokens - usageBefore.outputTokens,
    },
    sessionSummary: prepared.summarized
      ? {
          summary: prepared.summary ?? "",
          compressedMessageCount: prepared.compressedMessageCount ?? 0,
        }
      : undefined,
  };
}

function mergeToolHints(
  hints: { tool: string; args: Record<string, unknown> }[],
  requested: HarnessReadToolCall[],
): HarnessReadToolCall[] {
  const seen = new Set(requested.map((r) => r.name));
  const merged = [...requested];
  for (const hint of hints) {
    if (seen.has(hint.tool) || merged.length >= 3) continue;
    merged.push({ name: hint.tool, args: hint.args });
    seen.add(hint.tool);
  }
  return merged.slice(0, 3);
}

function buildAgentQuestions(
  raw: RawAgentQuestion[] | undefined,
): AgentQuestion[] {
  return (raw ?? [])
    .slice(0, 2)
    .filter((q) => q.prompt && q.options?.length)
    .map((q, i) => ({
      id: q.id ?? randomUUID(),
      prompt: q.prompt,
      options: q.options.slice(0, 6).map((o, j) => ({
        id: o.id ?? `opt-${i}-${j}`,
        label: o.label,
      })),
      allowMultiple: q.allowMultiple ?? false,
      allowCustom: q.allowCustom ?? true,
      customLabel: q.customLabel ?? "Explain it yourself…",
    }));
}

function buildProposedActions(
  payloads: HarnessActionPayload[] | undefined,
): ProposedAction[] {
  return (payloads ?? [])
    .slice(0, HARNESS_LIMITS.maxProposedActionsPerTurn)
    .map((payload) => {
    const { label, description } = describeAction(payload);
    return {
      id: randomUUID(),
      label,
      description,
      payload,
      createdAt: new Date().toISOString(),
    };
  });
}

async function persistHarnessMemory(
  raw: { rememberExplicit?: string; rememberTurn?: string },
  userMessage: string,
): Promise<void> {
  if (raw.rememberExplicit?.trim()) {
    await writeMemory({
      agentId: HARNESS_AGENT_ID,
      type: "observation",
      content: raw.rememberExplicit.trim(),
      tags: ["explicit", "user-requested"],
      metadata: { userMessage: userMessage.slice(0, 200) },
    });
  }

  if (raw.rememberTurn?.trim()) {
    await writeMemory({
      agentId: HARNESS_AGENT_ID,
      type: "summary",
      content: raw.rememberTurn.trim(),
      tags: ["turn-summary"],
    });
  }
}
