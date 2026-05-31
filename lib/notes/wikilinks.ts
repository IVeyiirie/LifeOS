const WIKILINK_PATTERN = /\[\[([^\]]+)\]\]/g;

export function extractWikilinks(markdown: string): string[] {
  const targets = new Set<string>();
  for (const match of markdown.matchAll(WIKILINK_PATTERN)) {
    const raw = match[1]?.trim();
    if (!raw) continue;
    const target = raw.split("|")[0]?.trim();
    if (target) targets.add(target);
  }
  return [...targets];
}

export function slugifyNoteTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}
