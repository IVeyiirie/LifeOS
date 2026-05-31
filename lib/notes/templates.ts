/**
 * Note Templates
 *
 * Pre-built markdown templates for common note types.
 * Users can select a template when creating a new note.
 *
 * Templates support placeholders:
 *   {{title}}     — replaced with the note title
 *   {{date}}      — today's date (YYYY-MM-DD)
 *   {{datetime}}  — today's date + current time
 *   {{time}}      — current time (HH:MM)
 */

export interface NoteTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  /** Markdown content with placeholder markers like {{title}}, {{date}}, etc. */
  content: string;
  /** Suggested tags */
  tags?: string[];
}

/**
 * Fill template placeholders with actual values.
 * {{title}} is NOT replaced here — it's replaced by getFilledTemplate
 * so the caller can supply the title dynamically.
 */
function fillTemplate(content: string): string {
  const today = new Date().toISOString().split("T")[0]!;
  const now = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  return content
    .replace(/\{\{date}}/g, today)
    .replace(/\{\{datetime}}/g, `${today} ${now}`)
    .replace(/\{\{time}}/g, now);
}

export const NOTE_TEMPLATES: NoteTemplate[] = [
  {
    id: "blank",
    name: "Blank Note",
    description: "Start with a clean slate",
    icon: "📝",
    content: "# {{title}}\n\n",
  },
  {
    id: "daily-journal",
    name: "Daily Journal",
    description: "Reflect on your day",
    icon: "📓",
    content: `# {{title}}

## Today's Highlights
- 

## What I Learned
- 

## Gratitude
1. 
2. 
3. 

## Tomorrow's Intentions
- 

---
Created: {{datetime}}
`,
  },
  {
    id: "book-notes",
    name: "Book Notes",
    description: "Capture key ideas from a book",
    icon: "📚",
    content: `# {{title}}

**Author:** 
**Pages:** 
**Date Read:** {{date}}

## Key Takeaways
- 

## Memorable Quotes
> 

## Actions & Ideas
- [ ] 

## Related Notes
- 
`,
  },
  {
    id: "meeting-notes",
    name: "Meeting Notes",
    description: "Document discussions and decisions",
    icon: "👥",
    content: `# {{title}}

**Date:** {{date}}
**Attendees:** 
**Duration:** 

## Agenda
1. 

## Discussion Notes
- 

## Decisions
- [ ] 

## Action Items
- [ ] **@person** — task

## Next Meeting
- 
`,
  },
  {
    id: "project-idea",
    name: "Project Idea",
    description: "Brainstorm and plan a new project",
    icon: "💡",
    content: `# {{title}}

## Problem Statement
- 

## Proposed Solution
- 

## Key Features
- [ ] 

## Tech Stack
- 

## Timeline
- 

## References
- 
`,
  },
  {
    id: "weekly-review",
    name: "Weekly Review",
    description: "Review your week and plan ahead",
    icon: "📊",
    content: `# {{title}} — Weekly Review

**Week of:** {{date}}

## Wins
- 

## Challenges
- 

## Habits
- [ ] Streak maintained

## Next Week's Prioriors
1. 
2. 
3. 

## Notes from This Week
- 
`,
  },
];

/**
 * Get a template by ID.
 */
export function getTemplate(id: string): NoteTemplate | undefined {
  return NOTE_TEMPLATES.find((t) => t.id === id);
}

/**
 * Get filled template content for a given template ID and title.
 * Fills {{title}}, {{date}}, {{datetime}}, {{time}} placeholders.
 */
export function getFilledTemplate(templateId: string, title: string): string {
  const template = getTemplate(templateId);
  if (!template) return fillTemplate(NOTE_TEMPLATES[0]!.content);
  const filled = fillTemplate(template.content);
  return filled.replace("{{title}}", title);
}

/**
 * Get a summary of all templates (without content) for listing UI.
 */
export function getTemplateSummaries(): Omit<NoteTemplate, "content">[] {
  return NOTE_TEMPLATES.map(({ content, ...rest }) => rest);
}
