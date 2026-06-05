import { randomUUID } from "node:crypto";
import { chatCompleteJson } from "@/lib/ai/deepseek";
import type { ChatMessage } from "@/lib/ai/deepseek";
import { getTokenUsage } from "@/lib/ai/usage";
import { writeMemory } from "@/lib/agents/memory";
import { buildHarnessContext, formatContextForPrompt } from "./context";
import { prepareHarnessHistory } from "./summarize-history";
import { buildHarnessMessages, buildHarnessSystemPrompt } from "./prompts";
import {
  executeReadTools,
  type HarnessReadToolCall,
} from "./read-tools";
import { describeAction } from "./tools";
import { storeProposedActions } from "./pending";
import type {
  HarnessActionPayload,
  HarnessTurnResult,
  ProposedAction,
} from "./types";
import { HARNESS_AGENT_ID } from "./types";

const MAX_TOOL_ROUNDS = 3;

type LoopResponse =
  | {
      status: "need_tools";
      readTools?: HarnessReadToolCall[];
    }
  | {
      status: "done";
      message?: string;
      proposedActions?: HarnessActionPayload[];
      rememberExplicit?: string;
      rememberTurn?: string;
    };

export async function runHarnessTurn(
  userMessage: string,
  history: ChatMessage[] = [],
): Promise<HarnessTurnResult> {
  const usageBefore = getTokenUsage();
  const prepared = await prepareHarnessHistory(history);
  const ctx = await buildHarnessContext(userMessage);
  const systemPrompt = buildHarnessSystemPrompt(formatContextForPrompt(ctx));
  const toolResultMessages: ChatMessage[] = [];
  let toolRounds = 0;

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const messages = buildHarnessMessages(
      systemPrompt,
      prepared.history,
      userMessage,
      toolResultMessages,
    );

    const raw = await chatCompleteJson<LoopResponse>(messages);
    if (!raw) break;

    if (raw.status === "need_tools" && raw.readTools?.length) {
      toolRounds += 1;
      const results = await executeReadTools(raw.readTools);
      toolResultMessages.push({
        role: "assistant",
        content: JSON.stringify({ status: "need_tools", readTools: raw.readTools }),
      });
      toolResultMessages.push({
        role: "user",
        content: `Tool results (round ${toolRounds}):\n${JSON.stringify(results, null, 2)}`,
      });
      continue;
    }

    if (raw.status === "done" && raw.message) {
      const proposedActions = buildProposedActions(raw.proposedActions);
      storeProposedActions(proposedActions);
      await persistHarnessMemory(raw, userMessage);

      const usageAfter = getTokenUsage();
      return {
        message: raw.message.trim(),
        proposedActions,
        rememberExplicit: raw.rememberExplicit,
        rememberTurn: raw.rememberTurn,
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

    break;
  }

  return {
    message:
      "I'm having trouble responding right now. Check that DEEPSEEK_API_KEY is set and try again.",
    proposedActions: [],
    toolRounds,
  };
}

function buildProposedActions(
  payloads: HarnessActionPayload[] | undefined,
): ProposedAction[] {
  return (payloads ?? []).slice(0, 3).map((payload) => {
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
