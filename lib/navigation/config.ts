import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BarChart3,
  Bell,
  BookMarked,
  Bot,
  BrainCircuit,
  CalendarDays,
  CheckSquare,
  Download,
  FileText,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  MessageSquare,
  Network,
  Newspaper,
  Search,
  Sparkles,
  Sun,
  Target,
  Zap,
  Dumbbell,
} from "lucide-react";

export type NavItemDef = {
  id: string;
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shown in ⌘K under Pages vs secondary */
  paletteTier?: "primary" | "secondary";
};

export type NavGroupDef = {
  id: string;
  label: string;
  collapsible?: boolean;
  defaultOpen?: boolean;
  items: NavItemDef[];
};

/** Single source of truth for sidebar + command palette navigation. */
export const NAV_GROUPS: NavGroupDef[] = [
  {
    id: "today",
    label: "Today",
    defaultOpen: true,
    items: [
      { id: "dashboard", href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, paletteTier: "primary" },
      { id: "review", href: "/dashboard/review", label: "Daily Review", icon: Sparkles, paletteTier: "primary" },
      { id: "inbox", href: "/dashboard/inbox", label: "Inbox", icon: Inbox, paletteTier: "primary" },
      { id: "routines", href: "/dashboard/routines", label: "Routines", icon: Sun, paletteTier: "primary" },
    ],
  },
  {
    id: "plan",
    label: "Plan",
    defaultOpen: true,
    items: [
      { id: "calendar", href: "/dashboard/calendar", label: "Calendar", icon: CalendarDays, paletteTier: "primary" },
      { id: "tasks", href: "/dashboard/tasks", label: "Tasks", icon: CheckSquare, paletteTier: "primary" },
      { id: "goals", href: "/dashboard/goals", label: "Goals", icon: Target, paletteTier: "primary" },
    ],
  },
  {
    id: "vault",
    label: "Vault",
    defaultOpen: true,
    items: [
      { id: "notes", href: "/dashboard/notes", label: "Notes", icon: FileText, paletteTier: "primary" },
      { id: "journal", href: "/dashboard/journal", label: "Journal", icon: BookMarked, paletteTier: "primary" },
      { id: "search", href: "/dashboard/search", label: "Search", icon: Search, paletteTier: "primary" },
      { id: "graph", href: "/dashboard/graph", label: "Graph", icon: Network, paletteTier: "secondary" },
    ],
  },
  {
    id: "practice",
    label: "Practice",
    defaultOpen: true,
    items: [
      { id: "habits", href: "/dashboard/habits", label: "Habits", icon: Activity, paletteTier: "primary" },
      { id: "fitness", href: "/dashboard/fitness", label: "Fitness", icon: Dumbbell, paletteTier: "primary" },
      { id: "flashcards", href: "/dashboard/flashcards", label: "Flashcards", icon: BrainCircuit, paletteTier: "primary" },
    ],
  },
  {
    id: "ai",
    label: "AI",
    defaultOpen: true,
    items: [
      { id: "chat", href: "/dashboard/ai/chat", label: "Assistant", icon: MessageSquare, paletteTier: "primary" },
      { id: "tutor", href: "/dashboard/ai/tutor", label: "Tutor", icon: GraduationCap, paletteTier: "primary" },
      { id: "agents", href: "/dashboard/agents", label: "Agents", icon: Bot, paletteTier: "secondary" },
    ],
  },
  {
    id: "more",
    label: "More",
    collapsible: true,
    defaultOpen: false,
    items: [
      { id: "insights", href: "/dashboard/insights", label: "Insights", icon: BarChart3, paletteTier: "secondary" },
      { id: "notifications", href: "/dashboard/notifications", label: "Notifications", icon: Bell, paletteTier: "secondary" },
      { id: "automation", href: "/dashboard/automation", label: "Automation", icon: Zap, paletteTier: "secondary" },
      { id: "io", href: "/dashboard/io", label: "Import / Export", icon: Download, paletteTier: "secondary" },
      { id: "updates", href: "/dashboard/updates", label: "Updates", icon: Newspaper, paletteTier: "secondary" },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItemDef[] = NAV_GROUPS.flatMap((g) => g.items);

export function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function findGroupForPath(pathname: string): string | null {
  for (const group of NAV_GROUPS) {
    if (group.items.some((item) => isNavItemActive(pathname, item.href))) {
      return group.id;
    }
  }
  return null;
}

export function primaryPaletteItems(): NavItemDef[] {
  return ALL_NAV_ITEMS.filter((i) => i.paletteTier !== "secondary");
}

export function secondaryPaletteItems(): NavItemDef[] {
  return ALL_NAV_ITEMS.filter((i) => i.paletteTier === "secondary");
}
