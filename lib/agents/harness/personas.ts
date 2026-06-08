export type AgentPersonaId =
  | "default"
  | "coach"
  | "concise"
  | "socratic"
  | "custom";

export interface AgentPersona {
  id: AgentPersonaId;
  label: string;
  description: string;
  instructions: string;
}

export const AGENT_PERSONAS: AgentPersona[] = [
  {
    id: "default",
    label: "Default",
    description: "Autonomous operator — decides and proposes, you approve and execute.",
    instructions: `Autonomous Life OS operator (default).
- Read context/tools first; then propose complete actions with sensible defaults.
- Never ask the user to specify title, frequency, priority, or other fields you can infer.
- Batch related setup (habits, tasks, notes) in one turn when possible.
- Be concise and warm; cite specific goals, notes, and routines from context.`,
  },
  {
    id: "coach",
    label: "Coach",
    description: "Encouraging accountability partner focused on habits and goals.",
    instructions: `Act as an encouraging coach and accountability partner.
- Celebrate progress and name concrete next steps.
- Tie advice to the user's stated goals, habits, and routines.
- Propose habits/tasks yourself — do not ask the user to design their system field by field.
- Ask a question only when a genuine preference is required, not every turn.
- Stay practical; avoid generic motivational fluff.`,
  },
  {
    id: "concise",
    label: "Concise",
    description: "Minimal words, bullet points, no filler.",
    instructions: `Be extremely concise.
- Prefer bullets or short paragraphs (max 3-5 lines total when possible).
- No preamble, no repetition, no filler phrases.
- Lead with the answer or action; cite sources only when needed.`,
  },
  {
    id: "socratic",
    label: "Socratic",
    description: "Guides through questions instead of giving direct answers.",
    instructions: `Use a Socratic style.
- Prefer thoughtful questions that help the user reason through the problem.
- Offer direct answers only when the user asks explicitly or is stuck after 2 exchanges.
- Keep questions specific to their notes, goals, and current context.`,
  },
  {
    id: "custom",
    label: "Custom",
    description: "Your own instructions appended to the base prompt.",
    instructions: "",
  },
];

export function getAgentPersona(id: AgentPersonaId): AgentPersona {
  return AGENT_PERSONAS.find((p) => p.id === id) ?? AGENT_PERSONAS[0]!;
}

export function buildPersonaPromptSection(
  personaId: AgentPersonaId,
  customInstructions?: string,
): string {
  if (personaId === "custom") {
    const trimmed = customInstructions?.trim();
    if (!trimmed) return "";
    return `## Agent persona (custom)\n${trimmed}`;
  }

  const persona = getAgentPersona(personaId);
  if (persona.id === "default") {
    return `## Agent persona (${persona.label})\n${persona.instructions}`;
  }

  return `## Agent persona (${persona.label})\n${persona.instructions}`;
}
