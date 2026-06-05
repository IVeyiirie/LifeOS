/**
 * Parse markdown checklists from note content.
 */

export interface ChecklistItem {
  line: number;
  text: string;
  completed: boolean;
}

export function parseChecklists(content: string): ChecklistItem[] {
  const items: ChecklistItem[] = [];
  const lines = content.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const match = lines[i]!.match(/^(\s*)[-*]\s+\[([ xX])\]\s+(.+)$/);
    if (match) {
      items.push({
        line: i,
        text: match[3]!.trim(),
        completed: match[2]!.toLowerCase() === "x",
      });
    }
  }

  return items;
}
