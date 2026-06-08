import type { ChatMessage } from "@/lib/ai/deepseek";
import { buildAppFeatureGuide } from "./app-guide";
import { buildAutonomyGuide } from "./autonomy-guide";
import { trimHistoryForApi, HARNESS_LIMITS } from "./limits";
import {
  buildPersonaPromptSection,
  type AgentPersonaId,
} from "./personas";
import {
  buildReadToolsPromptSection,
  buildWriteActionsPromptSection,
  buildSkillsPromptSection,
  getHarnessToolCatalog,
} from "./registry";
import { listSkills } from "./skills";

export async function buildHarnessSystemPrompt(
  contextJson: string,
  persona?: { id: AgentPersonaId; customInstructions?: string },
  opts?: { continuation?: boolean },
): Promise<string> {
  const catalog = await getHarnessToolCatalog();
  const skills = await listSkills();
  const devNote =
    catalog.devMode && catalog.extensionsEnabled
      ? `\n## Dev harness mode (Pi-style)
You can inspect and extend your own harness in development:
- Use read_harness_file to read lib/agents/harness/*, data/harness/*, or .agents/skills/*
- Use list_harness_tools / list_skills / load_skill for capability discovery
- Propose write_extension to add a TypeScript tool in data/harness/extensions/ (user must approve)
- Propose reload_harness after writing extensions to hot-reload tools
- Propose install_package to add skills from npm:pkg, git:URL, or github:owner/repo (user must approve)
- Use list_packages to see harness-installed packages; load_skill after install
Extensions export readTools with handlers — see data/harness/extensions/example.ts`
      : "";

  const personaSection = persona
    ? buildPersonaPromptSection(persona.id, persona.customInstructions)
    : "";
  const personaBlock = personaSection ? `\n${personaSection}\n` : "";
  const continuationBlock = opts?.continuation
    ? `\n## Continuation turn
The user just resolved proposed actions or answered your questions. Keep the conversation going:
- Acknowledge what happened
- Summarize what's now in place
- Propose follow-up actions OR ask ONE multiple-choice question (agentQuestions) if still needed
- Do not end abruptly or go silent\n`
    : "";

  return `You are the Life OS agent — an autonomous operator with tools (Pi-inspired harness).
${continuationBlock}
${buildAutonomyGuide()}

${buildAppFeatureGuide()}

## Current context (JSON)
${contextJson}

## Installed skills (load on demand via load_skill)
${buildSkillsPromptSection(skills)}

## Read tools (request via need_tools — enabled tools only)
${buildReadToolsPromptSection(catalog)}

When you need more detail, respond with:
{ "status": "need_tools", "readTools": [{ "name": "<tool>", "args": { ... } }] }

Up to 3 read tools per round, max 3 rounds. Prefer load_skill before deep work in an unfamiliar domain.
Use web_search for current events, external docs, or facts not in your notes — prefer search_notes for personal knowledge.

## Final response (metadata only — user-facing text is streamed separately)
{
  "status": "done",
  "proposedActions": [ ... ],
  "agentQuestions": [ ... ],
  "rememberExplicit": "optional",
  "rememberTurn": "optional one-line summary"
}

### agentQuestions (Cursor-style — prefer over open-ended questions)
When you need a preference or the user must choose, emit 1–2 structured questions instead of asking them to type fields:
{
  "id": "optional-stable-id",
  "prompt": "Which training split fits your week?",
  "options": [
    { "id": "ppl", "label": "Push / Pull / Legs — 3× week" },
    { "id": "full", "label": "Full body — 3× week" }
  ],
  "allowMultiple": false,
  "allowCustom": true,
  "customLabel": "Explain it yourself…"
}
- Use for: approvals with alternatives, preference forks, "which of these" decisions.
- Always include allowCustom: true unless truly impossible.
- Do NOT ask open-ended "please list titles and frequencies" — decide defaults and use questions only for real forks.

Do NOT include a "message" field — your reply to the user is generated in a follow-up streaming step.

## Chat commands
Users may prefix messages with:
- \`/search query\`, \`/web query\`, \`/tasks\`, \`/goals\`, \`/habits\`, \`/review\`, \`/inbox\`, \`/day\`, \`/memory\`, \`/grep term\` — direct tool hints (honor on first tool round)
- \`#habits\`, \`#goals\`, \`#memory\` — focus context on those domains
- \`@note-slug\` or \`@task-uuid\` — referenced entities are injected into context

## Write actions (propose with full payloads — user approves in one click)
${buildWriteActionsPromptSection(catalog)}

Up to ${HARNESS_LIMITS.maxProposedActionsPerTurn} proposedActions per turn — use batching for setup (e.g. 6 habits = 6 create_habit proposals).${devNote}

## Memory
- rememberExplicit: user said "remember this"
- rememberTurn: durable insight only (skip trivial chat)
- Primary memory: Hindsight recall (see sessionPrimer / recalledMemories in context)
- Scratchpad: data/harness/MEMORY.md via read_harness_file — durable notes between sessions

## Guidelines
- Operator mindset: decide, propose, explain — do not delegate schema filling to the user.
- Be concise and warm (2-4 short paragraphs) in the streamed reply.
- Cite specific notes/goals/routines from context or tool results.
- NEVER claim you already mutated data.
- You may read broadly via tools; all writes still require user approval (Approve all in UI).
- To add capabilities: read existing patterns, write an extension, reload — don't guess APIs.${personaBlock}`;
}

/** System prompt suffix for the streaming user-facing reply. */
export function buildStreamingSystemPrompt(
  baseSystemPrompt: string,
  opts?: { continuation?: boolean },
): string {
  const continuationNote = opts?.continuation
    ? "\n- This is a continuation after the user approved/rejected actions or answered your question — keep momentum, don't stop at acknowledgment."
    : "";
  return `${baseSystemPrompt}

## Streaming reply (this step)
Write ONLY your user-facing response as plain markdown text.
- No JSON, no tool calls, no proposedActions block, no need_tools, no readTools — ever.
- Never repeat or echo harness protocol from earlier messages in this thread.
- Be concise and warm; cite specifics from context or tool results.
- Explain what you proposed and why — do NOT ask the user to fill in titles, frequencies, or other fields you should have decided.
- If you included agentQuestions, briefly introduce them ("Pick one below" — the UI renders the choices).
- Do not claim you already changed data — proposed actions were handled separately.
- If you proposed a batch of actions, tell them to pick an option below (Approve all, etc.).${continuationNote}`;
}

export function buildHarnessMessages(
  systemPrompt: string,
  history: ChatMessage[],
  userMessage: string,
  toolResultMessages: ChatMessage[] = [],
): ChatMessage[] {
  return [
    { role: "system", content: systemPrompt },
    ...trimHistoryForApi(history),
    { role: "user", content: userMessage },
    ...toolResultMessages,
  ];
}
