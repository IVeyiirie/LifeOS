import {
  mkdir,
  readdir,
  readFile,
  writeFile,
  unlink,
} from "node:fs/promises";
import path from "node:path";
import { habitSlugSchema, type Habit, type HabitLog } from "./schemas";

function getHabitsRoot(): string {
  return process.env.HABITS_PATH ?? path.join(process.cwd(), "data", "habits");
}

function getLogsRoot(): string {
  return path.join(getHabitsRoot(), "logs");
}

function habitFilePath(slug: string): string {
  return path.join(getHabitsRoot(), `${slug}.md`);
}

function logFilePath(date: string): string {
  return path.join(getLogsRoot(), `${date}.md`);
}

async function ensureDirs(): Promise<void> {
  await mkdir(getHabitsRoot(), { recursive: true });
  await mkdir(getLogsRoot(), { recursive: true });
}

function parseHabitFromMarkdown(content: string, slug: string): Habit {
  const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const body = frontmatterMatch?.[2] ?? content;
  const frontmatter = frontmatterMatch?.[1] ?? "";

  const getField = (key: string): string | undefined => {
    const match = frontmatter.match(new RegExp(`^${key}:\\s*(.+)$`, "m"));
    return match?.[1]?.trim();
  };

  return {
    title: getField("title") ?? slug.replace(/-/g, " "),
    slug,
    description: getField("description") ?? "",
    frequency: (getField("frequency") as Habit["frequency"]) ?? "daily",
    target: parseInt(getField("target") ?? "1", 10),
    icon: getField("icon") ?? "📝",
    color: getField("color") ?? "#8B5CF6",
    created: getField("created"),
    updated: getField("updated"),
  };
}

function habitToMarkdown(habit: Habit): string {
  const lines = [
    "---",
    `title: "${habit.title}"`,
    `slug: ${habit.slug}`,
    `frequency: ${habit.frequency}`,
    `target: ${habit.target}`,
    `icon: ${habit.icon}`,
    `color: ${habit.color}`,
  ];
  if (habit.description) lines.push(`description: "${habit.description}"`);
  if (habit.created) lines.push(`created: ${habit.created}`);
  lines.push("---", "", habit.description, "");
  return lines.join("\n");
}

// ─── CRUD ────────────────────────────────────────────────

export async function listHabits(): Promise<Habit[]> {
  await ensureDirs();
  const files = await readdir(getHabitsRoot());
  const mdFiles = files.filter((f) => f.endsWith(".md"));

  const habits: Habit[] = [];
  for (const file of mdFiles) {
    const slug = file.replace(/\.md$/, "");
    const parsed = habitSlugSchema.safeParse(slug);
    if (!parsed.success) continue;

    const content = await readFile(habitFilePath(slug), "utf8");
    habits.push(parseHabitFromMarkdown(content, slug));
  }

  return habits.sort((a, b) => (a.created ?? "").localeCompare(b.created ?? ""));
}

export async function readHabit(slug: string): Promise<Habit | null> {
  const parsed = habitSlugSchema.safeParse(slug);
  if (!parsed.success) return null;

  try {
    const content = await readFile(habitFilePath(slug), "utf8");
    return parseHabitFromMarkdown(content, slug);
  } catch {
    return null;
  }
}

export async function writeHabit(habit: Habit): Promise<Habit> {
  await ensureDirs();
  const withUpdated = { ...habit, updated: new Date().toISOString() };
  await writeFile(habitFilePath(withUpdated.slug), habitToMarkdown(withUpdated), "utf8");
  return withUpdated;
}

export async function updateHabit(
  slug: string,
  data: Partial<Omit<Habit, "slug" | "created">>,
): Promise<Habit | null> {
  const existing = await readHabit(slug);
  if (!existing) return null;

  const updated: Habit = {
    ...existing,
    ...data,
    slug,
    updated: new Date().toISOString(),
  };

  return writeHabit(updated);
}

export async function deleteHabit(slug: string): Promise<boolean> {
  try {
    await unlink(habitFilePath(slug));
    return true;
  } catch {
    return false;
  }
}

// ─── Logging ─────────────────────────────────────────────

export async function getLog(date: string): Promise<HabitLog[]> {
  try {
    const content = await readFile(logFilePath(date), "utf8");
    const logs: HabitLog[] = [];
    const lines = content.split("\n");
    let currentSlug = "";

    for (const line of lines) {
      const habitMatch = line.match(/^##\s+(.+)/);
      if (habitMatch) {
        currentSlug = habitMatch[1]!.trim().toLowerCase().replace(/\s+/g, "-");
        continue;
      }

      const logMatch = line.match(/^- \[([ x])\]\s*(.*)/);
      if (logMatch && currentSlug) {
        logs.push({
          date,
          habitSlug: currentSlug,
          completed: logMatch[1] === "x",
          count: 1,
          note: logMatch[2]?.trim() ?? "",
        });
      }
    }

    return logs;
  } catch {
    return [];
  }
}

export async function appendLog(
  date: string,
  log: HabitLog,
): Promise<void> {
  await ensureDirs();
  const existing = await getLog(date);

  // Read the full file or create new
  let content = "";
  try {
    content = await readFile(logFilePath(date), "utf8");
  } catch {
    content = `# ${date}\n\n`;
  }

  // Update or append
  const habitSection = `## ${log.habitSlug}`;
  const logLine = `- [${log.completed ? "x" : " "}] ${log.note}`;

  if (content.includes(habitSection)) {
    // Replace the section
    const lines = content.split("\n");
    let inSection = false;
    const newLines = lines.map((line) => {
      if (line.startsWith("## ") && line !== habitSection) {
        inSection = false;
      }
      if (line === habitSection) {
        inSection = true;
        return line;
      }
      if (inSection && line.startsWith("- [")) {
        return logLine;
      }
      return line;
    });
    content = newLines.join("\n");
  } else {
    content += `\n${habitSection}\n${logLine}\n`;
  }

  await writeFile(logFilePath(date), content, "utf8");
}

// ─── Streaks ─────────────────────────────────────────────

export async function getStreaks(): Promise<
  Record<string, { current: number; longest: number; total: number }>
> {
  const logsDir = getLogsRoot();
  let logFiles: string[];
  try {
    logFiles = await readdir(logsDir);
  } catch {
    return {};
  }

  const sortedDates = logFiles
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.replace(/\.md$/, ""))
    .sort()
    .reverse();

  const streakMap: Record<
    string,
    { current: number; longest: number; total: number }
  > = {};

  for (const date of sortedDates) {
    const logs = await getLog(date);
    const today = new Date();
    const logDate = new Date(date + "T00:00:00");
    const diffDays = Math.floor(
      (today.getTime() - logDate.getTime()) / (1000 * 60 * 60 * 24),
    );
    if (diffDays > 365) break; // Only look at last year

    for (const log of logs) {
      if (!log.completed) continue;
      if (!streakMap[log.habitSlug]) {
        streakMap[log.habitSlug] = { current: 0, longest: 0, total: 0 };
      }
      streakMap[log.habitSlug]!.total++;
    }
  }

  // Calculate streaks (simplified — counts consecutive days backward from today)
  for (const slug of Object.keys(streakMap)) {
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    let prevDate: Date | null = null;

    for (const date of sortedDates) {
      const logs = await getLog(date);
      const log = logs.find((l) => l.habitSlug === slug && l.completed);
      if (!log) {
        tempStreak = 0;
        prevDate = null;
        continue;
      }

      const logDate = new Date(date + "T00:00:00");

      if (prevDate) {
        const diff =
          (prevDate.getTime() - logDate.getTime()) / (1000 * 60 * 60 * 24);
        if (diff === 1) {
          tempStreak++;
        } else {
          tempStreak = 1;
        }
      } else {
        tempStreak = 1;
      }

      prevDate = logDate;
      if (tempStreak > longestStreak) longestStreak = tempStreak;

      // Current streak: only count if it's consecutive from today
      if (currentStreak === 0 && tempStreak === 1) {
        const todayDiff = Math.floor(
          (new Date().getTime() - logDate.getTime()) / (1000 * 60 * 60 * 24),
        );
        if (todayDiff <= 1) currentStreak = 1;
      } else if (currentStreak > 0) {
        currentStreak = tempStreak;
      }
    }

    streakMap[slug]!.current = currentStreak;
    streakMap[slug]!.longest = Math.max(longestStreak, currentStreak);
  }

  return streakMap;
}
