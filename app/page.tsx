import Link from "next/link";
import {
  ArrowRight,
  Brain,
  Sparkles,
  BookOpen,
  Activity,
  Check,
} from "lucide-react";
import {
  HeroIllustration,
  NotesIllustration,
  HabitsIllustration,
  GoalsIllustration,
  GraphIllustration,
  AIIllustration,
  ReviewIllustration,
} from "@/components/illustrations/line-art";
import { AnimatedBackground } from "@/components/layout/animated-background";
import GlassPanel from "@/components/layout/glass-panel";

const FEATURES = [
  { Illustration: NotesIllustration, title: "Smart Notes", desc: "Markdown with wikilinks, templates, and a beautiful editor that thinks with you." },
  { Illustration: HabitsIllustration, title: "Habit Tracking", desc: "Daily logging, streaks, mood analytics, and correlations that reveal what works." },
  { Illustration: GoalsIllustration, title: "Goals & Tasks", desc: "Milestones linked to habits and notes — turn intentions into measurable progress." },
  { Illustration: GraphIllustration, title: "Knowledge Graph", desc: "Visualize how ideas connect. Discover patterns across your entire knowledge base." },
  { Illustration: AIIllustration, title: "AI Companion", desc: "Chat, Socratic tutoring, auto-generated flashcards, and autonomous learning agents." },
  { Illustration: ReviewIllustration, title: "Daily Review", desc: "Due cards, habits, journal prompts, and a Pomodoro timer — your daily ritual." },
];

const BENEFITS = [
  "Self-hosted — your data stays yours",
  "Local-first — works offline with PWA",
  "Custom themes with PNG wallpapers",
  "No subscriptions, no tracking",
];

export default function Home() {
  return (
    <div className="min-h-screen relative overflow-x-hidden">
      <AnimatedBackground />

      {/* Nav */}
      <header className="fixed top-0 left-0 right-0 z-50 glass-panel mx-4 mt-4 rounded-2xl !p-0">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-semibold">
            <div className="w-8 h-8 rounded-xl bg-primary/20 flex items-center justify-center glow-sm">
              <Brain className="w-4 h-4 text-primary" />
            </div>
            <span>Life OS</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors hidden sm:block"
            >
              Sign in
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all hover:scale-[1.02] glow-sm"
            >
              Open Dashboard
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-8 animate-fade-in-up">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-panel text-sm font-medium text-primary">
              <Sparkles className="w-4 h-4" />
              Your Personal Growth Engine
            </div>
            <h1 className="text-5xl sm:text-6xl font-bold tracking-tight leading-[1.1]">
              Run your life like an{" "}
              <span className="gradient-text">operating system</span>
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed max-w-lg">
              A self-hosted knowledge and habit system. Write notes, track growth,
              discover connections, and evolve — beautifully, on your own terms.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-primary text-primary-foreground font-medium glow-md hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                Get Started Free
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="#features"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl glass-panel glass-panel-hover font-medium"
              >
                Explore Features
              </Link>
            </div>
            <ul className="grid grid-cols-2 gap-2 pt-2">
              {BENEFITS.map((b) => (
                <li key={b} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Check className="w-4 h-4 text-success shrink-0" />
                  {b}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative animate-fade-in-up stagger-2 hidden lg:block">
            <div className="glass-panel p-8 glow-md">
              <HeroIllustration className="w-full h-auto text-primary" />
            </div>
            <div className="absolute -bottom-4 -left-4 glass-panel px-4 py-3 animate-float">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-success" />
                <span className="text-sm font-medium">12-day streak</span>
              </div>
            </div>
            <div
              className="absolute -top-4 -right-4 glass-panel px-4 py-3 animate-float"
              style={{ animationDelay: "1s" }}
            >
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-info" />
                <span className="text-sm font-medium">847 notes linked</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14 animate-fade-in-up">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
              Everything you need to grow
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              One beautiful workspace for notes, habits, goals, learning, and AI —
              designed for people who take self-improvement seriously.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feature, i) => (
              <GlassPanel
                key={feature.title}
                hover
                padding="md"
                className={`flex flex-col h-full animate-fade-in-up stagger-${i + 1}`}
              >
                <div className="mb-5 flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary/10 ring-1 ring-primary/10">
                  <feature.Illustration className="h-11 w-11 shrink-0 text-primary" />
                </div>
                <h3 className="mb-2 text-lg font-semibold">{feature.title}</h3>
                <p className="flex-1 text-sm leading-relaxed text-muted-foreground">
                  {feature.desc}
                </p>
              </GlassPanel>
            ))}
          </div>
        </div>
      </section>

      {/* Screenshot-style preview */}
      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="glass-panel p-2 glow-md animate-scale-in">
            <div className="rounded-xl overflow-hidden border border-[var(--glass-border)] bg-background/80 aspect-video flex items-center justify-center relative">
              <AnimatedBackground />
              <div className="relative z-10 text-center p-8">
                <div className="flex items-center justify-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                    <Brain className="w-5 h-5 text-primary" />
                  </div>
                  <span className="text-xl font-semibold">Life OS Dashboard</span>
                </div>
                <div className="mx-auto grid max-w-md grid-cols-3 gap-3">
                  {[NotesIllustration, HabitsIllustration, GoalsIllustration].map((Ill, i) => (
                    <GlassPanel key={i} padding="sm" className="flex flex-col items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                        <Ill className="h-8 w-8 shrink-0 text-primary" />
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-muted" />
                    </GlassPanel>
                  ))}
                </div>
                <p className="text-sm text-muted-foreground mt-6">
                  Glass UI · Custom themes · Collapsible sidebar
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6">
        <div className="max-w-3xl mx-auto text-center glass-panel p-12 glow-md animate-fade-in-up">
          <h2 className="text-3xl font-bold mb-4">Ready to build your Life OS?</h2>
          <p className="text-muted-foreground mb-8">
            Self-hosted, private, and designed to grow with you. Install as a PWA
            on any device.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-primary text-primary-foreground font-medium text-lg glow-md hover:scale-[1.02] transition-all"
          >
            Enter Dashboard
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-[var(--glass-border)] py-8 text-center text-sm text-muted-foreground">
        <p>Life OS — Self-hosted · Open source · Your data, your rules</p>
      </footer>
    </div>
  );
}
