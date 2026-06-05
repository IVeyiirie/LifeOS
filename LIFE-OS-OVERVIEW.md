# Life OS — Project Resume (Draft)

## Purpose

**Life OS** is a personal operating system for knowledge, habits, and growth. It combines an Obsidian-style note vault with habit tracking, spaced-repetition learning, goal management, and AI assistance — all in one installable web app (PWA).

The core idea: **your data lives locally first**, with optional backends (Postgres, Neo4j, Qdrant, Hindsight) enriching search, graphs, and AI memory. The app should work even when those services are down; sync failures are reported but never block saving notes.

It is **web-only** — no native mobile app. Install it on phone or desktop as a PWA for quick capture, habit logging, and flashcard review.

---

## How It Should Work

### Architecture (high level)

```mermaid
flowchart TB
    subgraph client [Browser / PWA]
        UI[Next.js Dashboard]
        SW[Service Worker]
    end

    subgraph app [Next.js App + Worker]
        API[API Routes]
        DE[Day Engine]
        AG[Agents + Automation]
        HAR[AI Harness]
    end

    subgraph local [Local-first storage]
        FS[Markdown notes on disk]
        JSON[Goals, tasks, inbox, routines]
    end

    subgraph optional [Optional backends]
        PG[(PostgreSQL)]
        NEO[(Neo4j)]
        QD[(Qdrant)]
        HS[Hindsight]
        RD[(Redis / BullMQ)]
    end

    UI --> API
    SW --> API
    API --> FS
    API --> JSON
    API --> PG
    API --> NEO
    API --> QD
    API --> HS
    Worker[Background Worker] --> AG
    Worker --> RD
    HAR --> DE
    DE --> JSON
```

### Data philosophy

| Layer | Role |
|-------|------|
| **Filesystem** (`NOTES_PATH`) | Source of truth for markdown notes |
| **JSON files** | Goals, tasks, inbox items, routines, day progress |
| **PostgreSQL** | Habits, moods, SRS flashcards, structured app data |
| **Neo4j** | Wikilink knowledge graph |
| **Qdrant** | Semantic / hybrid search |
| **Hindsight** | Long-term AI agent memory (Learning Mode) |
| **Redis + BullMQ** | Background jobs (agents, automation, harness) |

### Two runtime processes

1. **`npm run dev`** — Next.js web app (dashboard, API, UI)
2. **`npm run worker`** — Background worker for scheduled agents, automation rules, and async AI jobs

On startup, the app seeds default agents and routines, wires the automation event dispatcher, and runs the **Day Engine** (morning/evening nudges, review reminders).

---

## Feature Areas

### Overview & daily flow

| Feature | Purpose |
|---------|---------|
| **Dashboard** | Command center: quick actions, day engine, AI digest, goals, mood correlations |
| **Day Engine** | Time-aware daily orchestration (morning/day/evening phases, routines, review status) |
| **Routines** | Morning/evening checklists the day engine suggests |
| **Inbox** | Quick capture → triage into notes, tasks, goals, or dismiss |
| **Daily Review** | Due flashcards, remaining habits, random note, Pomodoro |
| **Insights** | Analytics across habits, moods, learning |
| **Notifications** | System + agent-generated alerts |

### Knowledge

| Feature | Purpose |
|---------|---------|
| **Notes** | Markdown with wikilinks, templates, backlinks, CodeMirror editor |
| **Journal** | Dedicated journaling surface |
| **Graph** | Interactive wikilink visualization (Neo4j + filesystem fallback) |
| **Search** | Fulltext, semantic, and hybrid modes |

### Growth

| Feature | Purpose |
|---------|---------|
| **Habits** | Daily logging, streaks, mood (1–10), correlations |
| **Goals** | Milestones linked to habits and notes |
| **Tasks** | Action items, optionally tied to goals |
| **Flashcards** | SM-2 spaced repetition, decks, AI generation from notes |

### AI

| Feature | Purpose |
|---------|---------|
| **Chat** | Conversational assistant (Deepseek) |
| **Tutor** | Socratic learning mode |
| **Agent FAB** | Floating assistant available from any dashboard page |
| **Harness Agent** | Unified AI with read tools + **proposed actions** (user must approve writes) |
| **Background Agents** | Wellness Coach, Learning Companion, Knowledge Consolidation (cron + event triggers) |

The harness agent can propose actions like: create task/goal, update note title, complete routine, capture to inbox, or enqueue async jobs (e.g. triage inbox). **It never mutates data without approval.**

### System

| Feature | Purpose |
|---------|---------|
| **Automation** | Cron/event rules on the app event bus (e.g. on `NoteCreated`, `HabitLogged`) |
| **Import/Export** | Life OS and Obsidian formats |
| **Settings** | Themes, AI usage tracking, profile |
| **PWA** | Installable, offline-capable via service worker |

---

## Default Background Agents

| Agent | Schedule | Triggers | Job |
|-------|----------|----------|-----|
| **Wellness Coach** | Sundays 8am | Mood/habit events | Mood–habit correlations, wellness tips |
| **Learning Companion** | Daily 8pm | Note create/update | Auto-generate flashcards from notes |
| **Knowledge Consolidation** | Daily 10pm | Note create/update | Find connections, produce daily digest |

---

## Typical User Journeys

1. **Capture** → Inbox or quick note → triage later into note/task/goal
2. **Learn** → Write notes with wikilinks → graph grows → flashcards from notes → daily review
3. **Grow** → Log habits + mood → insights show correlations → goals track progress
4. **Day** → Day engine suggests morning routine → log habits → evening routine → review due cards
5. **Ask AI** → Chat or FAB → harness reads context → proposes actions → user approves

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, Tailwind v4, Shadcn UI, Framer Motion
- **Editor:** CodeMirror (markdown)
- **Graph viz:** react-force-graph (2D/3D)
- **AI:** Deepseek API
- **Infra:** Docker Compose (Postgres, Neo4j, Qdrant, Hindsight, Redis)
- **Queues:** BullMQ

---

## Health & Degradation

- `/api/health` returns `ok` when notes directory is writable
- Returns `degraded` when optional services (Neo4j, Qdrant, etc.) are unavailable
- API responses include `sync` metadata so the UI can surface backend sync status

---

## One-line pitch

> **Life OS is a local-first personal knowledge and habit system that connects your notes, goals, and daily routines — with AI that reads your context and proposes actions you approve, not autopilot changes.**

---

*Draft based on README, dashboard navigation, and recent in-progress work (day engine, inbox, harness agent, automation).*
