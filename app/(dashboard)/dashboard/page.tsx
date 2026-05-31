import Link from "next/link";
import { ArrowRight, Network, Brain, Activity, Sparkles } from "lucide-react";
import HealthStatusCards from "@/components/dashboard/health-status-cards";
import RecentNotesCard from "@/components/dashboard/recent-notes-card";
import LearningModeSwitch from "@/components/dashboard/learning-mode-switch";
import AIDigestCard from "@/components/dashboard/ai-digest-card";
import MoodCorrelationsCard from "@/components/habits/mood-correlations-card";

export default function DashboardPage() {
  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Your command center for growth
          </p>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/dashboard/notes/new"
          className="card-hover group flex items-center gap-3 p-4 rounded-xl border border-border/50 bg-card/50"
        >
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <Brain className="w-5 h-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm">New Note</p>
            <p className="text-xs text-muted-foreground truncate">
              Capture a thought
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
        </Link>

        <Link
          href="/dashboard/graph"
          className="card-hover group flex items-center gap-3 p-4 rounded-xl border border-border/50 bg-card/50"
        >
          <div className="w-10 h-10 rounded-lg bg-chart-2/10 flex items-center justify-center shrink-0">
            <Network className="w-5 h-5 text-chart-2" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm">Graph View</p>
            <p className="text-xs text-muted-foreground truncate">
              Explore connections
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
        </Link>

        <Link
          href="/dashboard/habits"
          className="card-hover group flex items-center gap-3 p-4 rounded-xl border border-border/50 bg-card/50"
        >
          <div className="w-10 h-10 rounded-lg bg-chart-3/10 flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5 text-chart-3" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm">Habits</p>
            <p className="text-xs text-muted-foreground truncate">
              Track your routines
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
        </Link>

        <Link
          href="/dashboard/review"
          className="card-hover group flex items-center gap-3 p-4 rounded-xl border border-border/50 bg-card/50"
        >
          <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-warning" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm">Daily Review</p>
            <p className="text-xs text-muted-foreground truncate">
              Due cards, habits, focus
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
        </Link>
      </div>

      {/* AI Digest */}
      <AIDigestCard />

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MoodCorrelationsCard />
        <LearningModeSwitch />
        <RecentNotesCard />
      </div>

      {/* Health status */}
      <div className="animate-fade-in-up" style={{ animationDelay: "0.15s" }}>
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-4 h-4 text-muted-foreground" />
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            System Health
          </h2>
        </div>
        <HealthStatusCards />
      </div>
    </div>
  );
}
