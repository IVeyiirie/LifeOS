/** Structured UI the agent can emit — rendered as Cursor-style choice cards in chat. */

export interface AgentQuestionOption {
  id: string;
  label: string;
}

export interface AgentQuestion {
  id: string;
  prompt: string;
  options: AgentQuestionOption[];
  /** Allow selecting more than one option */
  allowMultiple?: boolean;
  /** Show free-text "explain yourself" field */
  allowCustom?: boolean;
  customLabel?: string;
}

export interface ResolvedAgentQuestion {
  questionId: string;
  selectedOptionIds: string[];
  customText?: string;
}

export interface ActionResolutionOutcome {
  id: string;
  label: string;
  description: string;
  status: "approved" | "rejected";
  error?: string;
}

export function buildExplainInsteadPrompt(userExplanation: string): string {
  return `[The user rejected your proposed actions and explained what they want instead. Continue the conversation — do not go silent.]

User feedback:
${userExplanation.trim()}

Revise your plan based on this feedback, propose new actions if appropriate, or ask ONE multiple-choice question if still unclear.`;
}

export function buildActionResolutionPrompt(
  outcomes: ActionResolutionOutcome[],
): string {
  const approved = outcomes.filter((o) => o.status === "approved");
  const rejected = outcomes.filter((o) => o.status === "rejected");
  const lines = [
    "[The user resolved your proposed actions. Continue the conversation — acknowledge, summarize, and move forward. Do not go silent.]",
  ];
  if (approved.length) {
    lines.push(
      `Approved (${approved.length}): ${approved.map((a) => `"${a.label}" (${a.description})`).join("; ")}`,
    );
  }
  if (rejected.length) {
    lines.push(
      `Rejected (${rejected.length}): ${rejected.map((a) => `"${a.label}"`).join("; ")}`,
    );
  }
  const failed = outcomes.filter((o) => o.error);
  if (failed.length) {
    lines.push(
      `Failed: ${failed.map((a) => `"${a.label}": ${a.error}`).join("; ")}`,
    );
  }
  lines.push(
    "Respond with a brief summary of what was applied, concrete next steps, and optionally ONE agentQuestions block if a preference still matters.",
  );
  return lines.join("\n");
}

export function buildQuestionAnswerPrompt(
  questions: AgentQuestion[],
  answers: ResolvedAgentQuestion[],
): string {
  const lines = [
    "[The user answered your questions. Continue based on their choices — summarize what you understood and take the next step.]",
  ];
  for (const answer of answers) {
    const q = questions.find((x) => x.id === answer.questionId);
    if (!q) continue;
    const labels = answer.selectedOptionIds
      .map((id) => q.options.find((o) => o.id === id)?.label ?? id)
      .join(", ");
    lines.push(`Q: ${q.prompt}`);
    if (labels) lines.push(`→ Selected: ${labels}`);
    if (answer.customText?.trim()) {
      lines.push(`→ Custom: ${answer.customText.trim()}`);
    }
  }
  lines.push(
    "Propose revised actions if needed, or ask another multiple-choice question only if still blocked.",
  );
  return lines.join("\n");
}

export function formatActionResolutionLabel(
  outcomes: ActionResolutionOutcome[],
): string {
  const approved = outcomes.filter((o) => o.status === "approved").length;
  const rejected = outcomes.filter((o) => o.status === "rejected").length;
  const parts: string[] = [];
  if (approved) parts.push(`${approved} approved`);
  if (rejected) parts.push(`${rejected} rejected`);
  return parts.join(", ") || "Actions resolved";
}

export function formatQuestionAnswerLabel(
  questions: AgentQuestion[],
  answers: ResolvedAgentQuestion[],
): string {
  const first = answers[0];
  if (!first) return "Answered";
  const q = questions.find((x) => x.id === first.questionId);
  const label =
    first.selectedOptionIds
      .map((id) => q?.options.find((o) => o.id === id)?.label)
      .filter(Boolean)[0] ?? first.customText?.slice(0, 40);
  return label ? `Answered: ${label}` : "Answered your question";
}
