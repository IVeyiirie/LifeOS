import Link from "next/link";
import { ArrowRight, Sparkles, CalendarDays, BookOpen, Inbox, Activity } from "lucide-react";
import { HeroIllustration } from "@/components/illustrations/line-art";
import GlassPanel from "@/components/layout/glass-panel";
import HealthStatusCards from "@/components/dashboard/health-status-cards";
import RecentNotesCard from "@/components/dashboard/recent-notes-card";
import LearningModeSwitch from "@/components/dashboard/learning-mode-switch";
import AIDigestCard from "@/components/dashboard/ai-digest-card";
import MoodCorrelationsCard from "@/components/habits/mood-correlations-card";
import GoalsOverviewCard from "@/components/dashboard/goals-overview-card";
import DayEngineCard from "@/components/dashboard/day-engine-card";

const QUICK_ACTIONS = [
  { href: "/dashboard/inbox", icon: Inbox, label: "Inbox", desc: "Triage captures", color: "text-orange-400" },
  { href: "/dashboard/calendar", icon: CalendarDays, label: "Calendar", desc: "See your month", color: "text-violet-400" },
  { href: "/dashboard/notes/new", icon: BookOpen, label: "New Note", desc: "Capture a thought", color: "text-primary" },
  { href: "/dashboard/review", icon: Sparkles, label: "Daily Review", desc: "Cards & focus", color: "text-info" },
];

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between animate-fade-in-up">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Good to see you <span className="gradient-text">back</span>
          </h1>
          <p className="text-muted-foreground mt-1">
            Your command center for growth
          </p>
        </div>
        <div className="hidden md:block w-24 h-24 opacity-80">
          <HeroIllustration className="w-full h-full animate-float" />
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {QUICK_ACTIONS.map((action, i) => (
          <Link
            key={action.href}
            href={action.href}
            className={`glass-panel glass-panel-hover flex items-center gap-3 p-4 animate-fade-in-up stagger-${i + 1}`}
          >
            <div className={`w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0`}>
              <action.icon className={`w-5 h-5 ${action.color}`} />
            </div>
            <div className="min-w-0">
              <p className="font-medium text-sm">{action.label}</p>
              <p className="text-xs text-muted-foreground truncate">{action.desc}</p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground ml-auto shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
          </Link>
        ))}
      </div>

      <div className="animate-fade-in-up stagger-2">
        <DayEngineCard />
      </div>

      <div className="animate-fade-in-up stagger-3">
        <AIDigestCard />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="animate-fade-in-up stagger-4">
          <GoalsOverviewCard />
        </div>
        <div className="animate-fade-in-up stagger-5">
          <MoodCorrelationsCard />
        </div>
        <div className="animate-fade-in-up stagger-5">
          <LearningModeSwitch />
        </div>
        <div className="animate-fade-in-up stagger-6">
          <RecentNotesCard />
        </div>
      </div>

      <div className="animate-fade-in-up">
        <GlassPanel padding="sm" className="!p-4">
          <div className="flex items-center gap-2 mb-4 px-1">
            <Activity className="w-4 h-4 text-muted-foreground" />
            <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              System Health
            </h2>
          </div>
          <HealthStatusCards />
        </GlassPanel>
      </div>
    </div>
  );
}
