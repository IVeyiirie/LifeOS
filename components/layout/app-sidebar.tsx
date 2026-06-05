"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Brain,
  LayoutDashboard,
  FileText,
  Network,
  Activity,
  Search,
  BrainCircuit,
  Sparkles,
  Zap,
  Bot,
  Settings,
  Download,
  MessageSquare,
  GraduationCap,
  Target,
  BookMarked,
  CheckSquare,
  Bell,
  ChevronLeft,
  ChevronRight,
  PanelLeftClose,
  PanelLeft,
  BarChart3,
  Sun,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
      { href: "/dashboard/insights", icon: BarChart3, label: "Insights" },
      { href: "/dashboard/routines", icon: Sun, label: "Routines" },
      { href: "/dashboard/review", icon: Sparkles, label: "Daily Review" },
      { href: "/dashboard/notifications", icon: Bell, label: "Inbox" },
    ],
  },
  {
    label: "Knowledge",
    items: [
      { href: "/dashboard/notes", icon: FileText, label: "Notes" },
      { href: "/dashboard/journal", icon: BookMarked, label: "Journal" },
      { href: "/dashboard/graph", icon: Network, label: "Graph" },
      { href: "/dashboard/search", icon: Search, label: "Search" },
    ],
  },
  {
    label: "Growth",
    items: [
      { href: "/dashboard/habits", icon: Activity, label: "Habits" },
      { href: "/dashboard/goals", icon: Target, label: "Goals" },
      { href: "/dashboard/tasks", icon: CheckSquare, label: "Tasks" },
      { href: "/dashboard/flashcards", icon: BrainCircuit, label: "Flashcards" },
    ],
  },
  {
    label: "AI",
    items: [
      { href: "/dashboard/ai/chat", icon: MessageSquare, label: "Chat" },
      { href: "/dashboard/ai/tutor", icon: GraduationCap, label: "Tutor" },
      { href: "/dashboard/agents", icon: Bot, label: "Agents" },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/dashboard/automation", icon: Zap, label: "Automation" },
      { href: "/dashboard/io", icon: Download, label: "Import/Export" },
      { href: "/dashboard/settings", icon: Settings, label: "Settings" },
    ],
  },
];

export default function AppSidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [profile, setProfile] = useState<{
    displayName: string;
    avatarUrl: string | null;
  }>({ displayName: "You", avatarUrl: null });

  useEffect(() => {
    const saved = localStorage.getItem("sidebar-collapsed");
    if (saved === "true") setCollapsed(true);

    fetch("/api/themes/active")
      .then((r) => r.json())
      .then((d) =>
        setProfile({
          displayName: d.displayName ?? "You",
          avatarUrl: d.avatarUrl ?? null,
        }),
      )
      .catch(() => {});
  }, []);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem("sidebar-collapsed", String(next));
    window.dispatchEvent(new CustomEvent("sidebar-toggle", { detail: next }));
  };

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-screen flex flex-col glass-sidebar transition-all duration-300 ease-out",
        collapsed ? "w-[68px]" : "w-60",
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-4 h-16 border-b border-[var(--glass-border)] shrink-0">
        <div className="w-8 h-8 rounded-xl bg-primary/20 flex items-center justify-center shrink-0 glow-sm">
          <Brain className="w-4 h-4 text-primary" />
        </div>
        {!collapsed && (
          <span className="font-semibold text-sm tracking-tight animate-fade-in">
            Life OS
          </span>
        )}
        <button
          onClick={toggleCollapsed}
          className={cn(
            "ml-auto p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-[var(--sidebar-accent)] transition-colors",
            collapsed && "ml-0 mx-auto",
          )}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <PanelLeft className="w-4 h-4" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4 scrollbar-thin">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60">
                {group.label}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href));
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200",
                        active
                          ? "bg-primary/15 text-primary shadow-sm"
                          : "text-muted-foreground hover:text-foreground hover:bg-[var(--sidebar-accent)]",
                        collapsed && "justify-center px-2",
                      )}
                    >
                      <item.icon className={cn("w-4 h-4 shrink-0", active && "text-primary")} />
                      {!collapsed && <span>{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="px-3 pb-2 shrink-0">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("open-command-palette"))}
          className={cn(
            "w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-muted-foreground hover:bg-[var(--sidebar-accent)] hover:text-foreground transition-colors",
            collapsed && "justify-center px-2",
          )}
          title="Command palette (⌘K)"
        >
          <Search className="w-3.5 h-3.5 shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1 text-left">Quick actions</span>
              <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-muted/80 font-mono">⌘K</kbd>
            </>
          )}
        </button>
      </div>

      {/* Profile */}
      <div className="border-t border-[var(--glass-border)] p-3 shrink-0">
        <Link
          href="/dashboard/settings"
          className={cn(
            "flex items-center gap-3 p-2 rounded-xl hover:bg-[var(--sidebar-accent)] transition-colors",
            collapsed && "justify-center",
          )}
        >
          <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/30 overflow-hidden shrink-0 flex items-center justify-center">
            {profile.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`${profile.avatarUrl}?t=${Date.now()}`}
                alt=""
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-xs font-semibold text-primary">
                {profile.displayName.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{profile.displayName}</p>
              <p className="text-[10px] text-muted-foreground">Settings & themes</p>
            </div>
          )}
        </Link>
      </div>
    </aside>
  );
}

export function SidebarLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("sidebar-collapsed");
    if (saved === "true") setCollapsed(true);

    const handler = (e: Event) => {
      setCollapsed((e as CustomEvent<boolean>).detail);
    };
    window.addEventListener("sidebar-toggle", handler);
    return () => window.removeEventListener("sidebar-toggle", handler);
  }, []);

  return (
    <div className="min-h-screen relative">
      <AppSidebar />
      <main
        className={cn(
          "min-h-screen transition-all duration-300",
          collapsed ? "pl-[68px]" : "pl-60",
        )}
      >
        <div className="max-w-6xl mx-auto px-6 py-8">{children}</div>
      </main>
    </div>
  );
}
