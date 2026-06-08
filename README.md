# Life OS

**Life OS** is a self-hosted personal operating system — one place to capture ideas, plan your day, build habits, learn deeply, and move toward the goals that matter to you. It is not a collection of unrelated apps; the pieces are designed to reinforce each other.

Your notes, tasks, habits, flashcards, and goals all live in a local-first vault. AI and automation sit on top as operators and coaches, not as replacements for your judgment. The web app installs as a PWA so you can capture and review from any device without a native app.

---

## What it's for

Most productivity tools optimize for one layer: a notes app, a task manager, or a habit tracker. Life OS treats personal growth as a **system**:

- **Capture** quickly without deciding where something belongs yet (Inbox).
- **Organize** into notes, tasks, and goals when you're ready.
- **Practice** daily through habits, flashcards, and routines.
- **Review** what slipped and what compounds (Daily Review, Insights).
- **Steer** with goals that link habits, notes, and milestones together.
- **Assist** with an agent that can read your vault and propose concrete actions.

The purpose is continuity: what you write today should show up in tomorrow's review, support a goal next month, and surface in search when you need it.

---

## Main features

### Today — your daily command center

| Area | What it does |
|------|----------------|
| **Dashboard** | Morning/evening-aware overview: routines, review queue, inbox backlog, notifications. |
| **Daily Review** | Due flashcards, unlogged habits, a random note, Pomodoro timer — one session to stay current. |
| **Inbox** | Fast capture; triage later into notes, tasks, goals, or dismiss. |
| **Routines** | Morning and evening checklists the Day Engine nudges you toward at the right time. |

### Plan — intent and structure

| Area | What it does |
|------|----------------|
| **Calendar** | Events alongside your practice and tasks. |
| **Tasks** | Action items, often tied to a goal slug. |
| **Goals** | Milestones, linked habits, linked notes, progress toward outcomes (e.g. fitness or learning targets). |

### Vault — knowledge that persists

| Area | What it does |
|------|----------------|
| **Notes** | Markdown with wikilinks, templates, backlinks, rich editor. |
| **Journal** | Dated entries in the same vault. |
| **Search** | Full-text, semantic (Learning Mode), and hybrid search. |
| **Graph** | Visual map of note ↔ habit ↔ goal relationships (Neo4j when configured; filesystem fallback otherwise). |

### Practice — things you do repeatedly

| Area | What it does |
|------|----------------|
| **Habits** | Daily logging, streaks, mood (1–10), correlations between mood and behavior. |
| **Fitness** | Calorie calculator, meal logging with serving sizes, food database, workouts, weight trend — linkable to body-composition goals. |
| **Flashcards** | SM-2 spaced repetition; generate cards from notes; deck management. |

### AI — assistance with context

| Area | What it does |
|------|----------------|
| **Assistant** | Harness agent with 30+ read tools and write actions — habits, notes, tasks, inbox, memory. Proposes batch actions you approve. |
| **Tutor** | Socratic mode grounded in a note you're studying. |
| **Agents** | Background wellness, learning, and consolidation agents (via worker). |
| **Daily Brief** | Proactive digest of your day when enabled in Settings. |

### More — system layer

| Area | What it does |
|------|----------------|
| **Insights** | Trends across habits, mood, and activity. |
| **Notifications** | Deep links from Day Engine and automation. |
| **Automation** | Cron- and event-driven rules (habit reminders, digests, etc.). |
| **Import / Export** | Life OS and Obsidian-compatible workflows. |

---

## How things influence each other

Life OS is built around a few core loops. Understanding them explains why features exist and how to use them together.

### 1. Capture → Triage → Structure

```
Quick thought → Inbox → Note / Task / Goal / Dismiss
```

Nothing forces categorization at capture time. The **Inbox** holds raw input until you process it. The **Day Engine** surfaces inbox backlog on the dashboard and can notify you when items pile up. Triage turns fleeting ideas into durable structure — a note for reference, a task for action, or attachment to a **Goal**.

### 2. Goals as the hub

Goals are not isolated targets. Each goal can link:

- **Habits** that support it (e.g. strength training, calorie tracking for a weight goal)
- **Notes** that document strategy, research, or progress
- **Tasks** and **milestones** that break the outcome into steps

When Neo4j is available, these links appear in the **Graph** as `SUPPORTS` relationships — you see how daily behavior connects to long-term intent. Fitness, habits, and tasks all feed the same goal from different angles.

### 3. Practice → Review → Adjust

```
Habits / Flashcards / Routines → Daily Review → Insights / Agent suggestions
```

**Habits** and **flashcards** generate daily obligations. **Daily Review** aggregates what's due so you don't hunt across tabs. **Mood logging** on habits enables **correlations** and **Insights** — patterns you might miss day to day. **Routines** bookend the day; the Day Engine suggests morning or evening routines based on time of phase.

Miss a streak? The data is still there. The system favors honest logging over perfect scores.

### 4. Notes → Learning → Memory

```
Notes → Flashcards → Spaced review
Notes → Wikilinks → Graph → Search
Notes → Learning Mode → Vector / Hindsight memory
```

Notes are the source of truth. **Wikilinks** and **backlinks** tie ideas together. **Flashcards** distill notes into retrievable knowledge. With **Learning Mode** on, notes index into vector search and long-term **memory** the agent can recall in chat — so the Assistant answers from *your* vault, not generic training data.

The **Tutor** reads a specific note and asks questions; the **Assistant** can `semantic_search_notes`, `review_notes`, and `create_flashcard` across the vault.

### 5. Day Engine — orchestration without merging UIs

The **Day Engine** does not replace Inbox, Review, or Routines. It **reads** them and produces:

- Dashboard status (suggested / pending / done)
- Actionable suggestions with deep links
- Notifications when routines, review, or inbox need attention

Automation rules and background **agents** run on a similar schedule — wellness checks, consolidation, digests — while you stay in control via Settings and approval flows in chat.

### 6. Agent as operator, not form-filler

The **Harness agent** is designed for autonomy within bounds:

- Gathers context (`get_day_overview`, goals, habits, inbox, memories)
- **Proposes** concrete actions (create habit, log meal, append to note, complete task)
- You **approve, reject, or explain** — conversation continues after each decision

This connects every layer: the agent can set up six habits for a 60kg goal, log a preset meal in Fitness, or triage inbox items — always subject to your approval.

### 7. Local-first, optional intelligence

| Layer | Role |
|-------|------|
| **Filesystem** (`data/`) | Notes, habits, goals, fitness logs, inbox — always writable |
| **PostgreSQL** | Structured data where relational queries help |
| **Neo4j** | Knowledge graph for visualization and path queries |
| **Qdrant + Hindsight** | Semantic search and agent memory (Learning Mode) |
| **Redis + worker** | Background jobs for agents and automation |

If optional services are down, core capture and editing still work; sync status reflects what's degraded. Offline/PWA caching keeps recent reads available when connectivity drops.

---

## A typical day in Life OS

```mermaid
flowchart TB
  subgraph morning [Morning]
    D[Dashboard / Day Engine]
    R[Routines]
    B[Daily Brief]
  end

  subgraph daytime [Daytime]
    I[Inbox capture]
    N[Notes / Journal]
    H[Habits + Fitness log]
    T[Tasks]
  end

  subgraph evening [Evening]
    DR[Daily Review]
    FC[Flashcards]
    INS[Insights]
  end

  subgraph steer [Always]
    G[Goals]
    A[Assistant / Agents]
  end

  D --> R
  D --> DR
  I --> N
  I --> T
  I --> G
  H --> G
  T --> G
  N --> FC
  N --> A
  H --> INS
  G --> A
  DR --> FC
  DR --> H
```

1. **Morning** — Dashboard shows routine suggestion, review queue, inbox count. Optional Daily Brief summarizes priorities.
2. **During the day** — Capture to Inbox; log habits and meals; knock off goal-linked tasks; extend notes.
3. **Evening** — Daily Review clears due cards and habits; Insights show whether mood and streaks align with goals.
4. **Anytime** — Ask the Assistant to plan, propose habits, or search the vault; approve actions that write back into the system.

---

## Design principles

- **Local-first** — Your data lives in files you own; services enhance, they don't gatekeep.
- **Linked, not siloed** — Goals, notes, habits, and tasks reference each other by design.
- **Approve, don't autopilot** — AI proposes; you confirm writes that matter.
- **Review beats willpower** — Daily Review and Day Engine reduce the cost of staying current.
- **Web-only, installable** — PWA on phone or desktop; no separate mobile codebase.

---

## Tech stack (brief)

Next.js 16 · React · Tailwind v4 · Shadcn UI · local JSON/Markdown storage · optional Postgres, Neo4j, Qdrant, Hindsight, Redis · Deepseek for LLM features.

For environment variables and running locally, see `.env.example`.
