import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { SKILLS_DIR } from "./paths";

export type SkillSummary = {
  id: string;
  name: string;
  description: string;
  path: string;
};

function parseSkillFrontmatter(content: string): {
  name: string;
  description: string;
} {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) {
    return { name: "Skill", description: content.slice(0, 120) };
  }

  const block = match[1]!;
  const name = block.match(/^name:\s*(.+)$/m)?.[1]?.trim() ?? "Skill";
  const description =
    block.match(/^description:\s*(.+)$/m)?.[1]?.trim() ??
    content.slice(0, 120);

  return { name, description };
}

export async function listSkills(): Promise<SkillSummary[]> {
  let entries: string[];
  try {
    entries = await readdir(SKILLS_DIR);
  } catch {
    return [];
  }

  const skills: SkillSummary[] = [];

  for (const id of entries) {
    const skillPath = path.join(SKILLS_DIR, id, "SKILL.md");
    try {
      const s = await stat(skillPath);
      if (!s.isFile()) continue;
      const content = await readFile(skillPath, "utf8");
      const { name, description } = parseSkillFrontmatter(content);
      skills.push({
        id,
        name,
        description,
        path: `.agents/skills/${id}/SKILL.md`,
      });
    } catch {
      continue;
    }
  }

  return skills.sort((a, b) => a.id.localeCompare(b.id));
}

export async function loadSkillContent(
  id: string,
  maxChars = 12_000,
): Promise<{ id: string; content: string; truncated: boolean } | null> {
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, "");
  const skillPath = path.join(SKILLS_DIR, safeId, "SKILL.md");
  try {
    const content = await readFile(skillPath, "utf8");
    if (content.length <= maxChars) {
      return { id: safeId, content, truncated: false };
    }
    return {
      id: safeId,
      content: content.slice(0, maxChars) + "\n\n… [truncated]",
      truncated: true,
    };
  } catch {
    return null;
  }
}
