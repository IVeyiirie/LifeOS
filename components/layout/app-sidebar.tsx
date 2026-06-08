"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Brain,
  ChevronDown,
  PanelLeft,
  PanelLeftClose,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  NAV_GROUPS,
  findGroupForPath,
  isNavItemActive,
  type NavGroupDef,
} from "@/lib/navigation/config";
import { useOffline } from "@/components/offline/offline-provider";

const GROUPS_STORAGE_KEY = "sidebar-nav-groups";

function readGroupState(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(GROUPS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function writeGroupState(state: Record<string, boolean>) {
  localStorage.setItem(GROUPS_STORAGE_KEY, JSON.stringify(state));
}

function defaultGroupOpen(group: NavGroupDef): boolean {
  return group.defaultOpen ?? true;
}

export default function AppSidebar() {
  const pathname = usePathname();
  const { isOffline } = useOffline();
  const navGroups = isOffline ? NAV_GROUPS.filter((g) => g.id !== "ai") : NAV_GROUPS;
  const [collapsed, setCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [profile, setProfile] = useState<{
    displayName: string;
    avatarUrl: string | null;
  }>({ displayName: "You", avatarUrl: null });

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem("sidebar-collapsed");
    if (saved === "true") setCollapsed(true);

    const savedGroups = readGroupState();
    const initial: Record<string, boolean> = {};
    for (const group of navGroups) {
      initial[group.id] = savedGroups[group.id] ?? defaultGroupOpen(group);
    }
    const activeGroup = findGroupForPath(pathname);
    if (activeGroup) {
      initial[activeGroup] = true;
    }
    setOpenGroups(initial);

    fetch("/api/themes/active")
      .then((r) => r.json())
      .then((d) =>
        setProfile({
          displayName: d.displayName ?? "You",
          avatarUrl: d.avatarUrl ?? null,
        }),
      )
      .catch(() => {});
  }, [pathname]);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem("sidebar-collapsed", String(next));
    window.dispatchEvent(new CustomEvent("sidebar-toggle", { detail: next }));
  };

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => {
      const next = { ...prev, [groupId]: !prev[groupId] };
      writeGroupState(next);
      return next;
    });
  };

  const isCollapsed = mounted && collapsed;

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-screen flex flex-col glass-sidebar transition-all duration-300 ease-out",
        isCollapsed ? "w-[68px]" : "w-60",
      )}
    >
      <div className="flex items-center gap-2.5 px-4 h-16 border-b border-[var(--glass-border)] shrink-0">
        <div className="w-8 h-8 rounded-xl bg-primary/20 flex items-center justify-center shrink-0 glow-sm">
          <Brain className="w-4 h-4 text-primary" />
        </div>
        {!isCollapsed && (
          <span className="font-semibold text-sm tracking-tight animate-fade-in">Life OS</span>
        )}
        <button
          onClick={toggleCollapsed}
          className={cn(
            "ml-auto p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-[var(--sidebar-accent)] transition-colors",
            isCollapsed && "ml-0 mx-auto",
          )}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? <PanelLeft className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1 scrollbar-thin">
        {navGroups.map((group) => {
          const isOpen = isCollapsed ? true : (openGroups[group.id] ?? defaultGroupOpen(group));
          const groupHasActive = group.items.some((item) => isNavItemActive(pathname, item.href));

          return (
            <div key={group.id}>
              {!isCollapsed && (
                <button
                  type="button"
                  onClick={() => group.collapsible && toggleGroup(group.id)}
                  className={cn(
                    "w-full flex items-center gap-1 px-3 mb-1 py-1 rounded-lg text-[10px] font-semibold uppercase tracking-widest transition-colors",
                    groupHasActive ? "text-primary/80" : "text-muted-foreground/60",
                    group.collapsible && "hover:text-foreground hover:bg-[var(--sidebar-accent)]/50 cursor-pointer",
                    !group.collapsible && "cursor-default",
                  )}
                  aria-expanded={group.collapsible ? isOpen : undefined}
                >
                  <span className="flex-1 text-left">{group.label}</span>
                  {group.collapsible && (
                    <ChevronDown
                      className={cn(
                        "w-3 h-3 transition-transform",
                        isOpen ? "rotate-0" : "-rotate-90",
                      )}
                    />
                  )}
                </button>
              )}

              {(isCollapsed || isOpen) && (
                <ul className={cn("space-y-0.5", isCollapsed && "mt-2 first:mt-0")}>
                  {group.items.map((item) => {
                    const active = isNavItemActive(pathname, item.href);
                    return (
                      <li key={item.id}>
                        <Link
                          href={item.href}
                          title={isCollapsed ? item.label : undefined}
                          className={cn(
                            "flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200",
                            active
                              ? "bg-primary/15 text-primary shadow-sm"
                              : "text-muted-foreground hover:text-foreground hover:bg-[var(--sidebar-accent)]",
                            isCollapsed && "justify-center px-2",
                          )}
                        >
                          <item.icon className={cn("w-4 h-4 shrink-0", active && "text-primary")} />
                          {!isCollapsed && <span>{item.label}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}

              {!isCollapsed && group.id !== "more" && (
                <div className="h-2" aria-hidden />
              )}
            </div>
          );
        })}
      </nav>

      <div className="px-3 pb-2 shrink-0 space-y-1">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("open-command-palette"))}
          className={cn(
            "w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-muted-foreground hover:bg-[var(--sidebar-accent)] hover:text-foreground transition-colors",
            isCollapsed && "justify-center px-2",
          )}
          title="Command palette (⌘K)"
        >
          <Search className="w-3.5 h-3.5 shrink-0" />
          {!isCollapsed && (
            <>
              <span className="flex-1 text-left">Quick actions</span>
              <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-muted/80 font-mono">⌘K</kbd>
            </>
          )}
        </button>
      </div>

      <div className="border-t border-[var(--glass-border)] p-3 shrink-0">
        <Link
          href="/dashboard/settings"
          className={cn(
            "flex items-center gap-3 p-2 rounded-xl hover:bg-[var(--sidebar-accent)] transition-colors",
            isCollapsed && "justify-center",
          )}
          title="Settings & themes"
        >
          <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/30 overflow-hidden shrink-0 flex items-center justify-center">
            {profile.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatarUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="text-xs font-semibold text-primary">
                {profile.displayName.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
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
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem("sidebar-collapsed");
    if (saved === "true") setCollapsed(true);

    const handler = (e: Event) => {
      setCollapsed((e as CustomEvent<boolean>).detail);
    };
    window.addEventListener("sidebar-toggle", handler);
    return () => window.removeEventListener("sidebar-toggle", handler);
  }, []);

  const isCollapsed = mounted && collapsed;

  return (
    <div className="min-h-screen relative">
      <AppSidebar />
      <main
        className={cn(
          "min-h-screen transition-all duration-300",
          isCollapsed ? "pl-[68px]" : "pl-60",
        )}
      >
        <div className="max-w-6xl mx-auto px-6 py-8">{children}</div>
      </main>
    </div>
  );
}
