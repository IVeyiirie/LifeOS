# Life OS

Personal knowledge and habit system — Next.js 16 App Router, Tailwind v4, Shadcn UI, and local-first notes with optional graph/vector backends.

**Web-only.** Install as a PWA on mobile or desktop for quick capture, habit logging, and flashcard review without a native app.

## Features

- **Notes** — Markdown with wikilinks, templates, backlinks, CodeMirror editor
- **Habits** — Daily logging, streaks, mood tracking (1–10), correlations
- **Flashcards** — SM-2 spaced repetition, deck management, AI generation from notes
- **Knowledge graph** — Interactive wikilink visualization (Neo4j + filesystem fallback)
- **Search** — Fulltext, semantic, and hybrid modes
- **Daily review** — Due cards, habits, random note, Pomodoro timer
- **AI** — Chat, Socratic tutor, daily digest (Deepseek)
- **Agents & automation** — Background wellness, learning, and consolidation agents; cron/event rules
- **Goals & tasks** — Milestones linked to habits and notes
- **Import/export** — Life OS and Obsidian formats
- **PWA** — Installable web app with offline support

## Prerequisites

- Node.js 20+
- Docker & Docker Compose (for Postgres, Neo4j, Qdrant, Hindsight, Redis)

## Quick start

1. **Copy environment file**

   ```bash
   cp .env.example .env
   ```

2. **Start infrastructure**

   Docker Compose v2 is required (`docker compose`, not `docker up`):

   ```bash
   # Ubuntu/Debian — install once if missing:
   sudo apt-get install docker-compose-v2

   # Start backing services (from repo root):
   npm run infra
   ```

   Or manually:

   ```bash
   docker compose up -d postgres neo4j qdrant redis hindsight
   ```

   **Common mistake:** `docker up -d` is invalid and prints `unknown shorthand flag: 'd' in -d`.
   You need `docker compose up -d` (two words: `docker` then `compose`).

3. **Apply Postgres schema**

   ```bash
   psql "$DATABASE_URL" -f lib/db/postgres/schema.sql
   ```

   Or with explicit URL from `.env`:

   ```bash
   psql postgresql://lifeos:lifeos_dev@localhost:5432/lifeos -f lib/db/postgres/schema.sql
   ```

4. **Install and run the app**

   ```bash
   npm install
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) — dashboard at `/dashboard`.

5. **Optional: start background worker** (agents + automation)

   ```bash
   npm run worker
   ```

## PWA (mobile access)

Life OS is a Progressive Web App. On mobile or desktop:

1. Open the app in Chrome, Safari, or Edge
2. Use "Add to Home Screen" / "Install app"
3. Access notes, habits, and flashcards from your home screen

The service worker caches static assets and recent API responses for offline use.

## Environment variables

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string |
| `NEO4J_URI` | Bolt URI (e.g. `bolt://localhost:7687`) |
| `NEO4J_AUTH` | `user/password` (e.g. `neo4j/lifeos_dev`) |
| `QDRANT_URL` | Qdrant HTTP API (e.g. `http://localhost:6333`) |
| `REDIS_URL` | Redis for BullMQ job queues |
| `NOTES_PATH` | Directory for `.md` notes (default `./data/notes`) |
| `HINDSIGHT_API_URL` | Hindsight API (Learning Mode indexing) |
| `DEEPSEEK_API_KEY` | Deepseek LLM (server-only) |

See `.env.example` for ports and optional keys.

## Offline-first behavior

- Notes always read/write under `NOTES_PATH` first.
- Postgres, Neo4j, Qdrant, and Hindsight failures are reported in API `sync` results but do not block filesystem writes.
- `/api/health` returns `ok` when the notes directory is writable; `degraded` when optional services are down.

## Scripts

```bash
npm run dev     # development server
npm run build   # production build
npm run start   # production server
npm run lint    # ESLint
npm run worker  # background worker (agents + automation)
```

## Docker services

| Service | Default ports |
|---------|----------------|
| PostgreSQL | 5432 |
| Neo4j | 7474 (HTTP), 7687 (Bolt) |
| Qdrant | 6333 |
| Hindsight | 8888 (API), 9999 (UI) |
| Redis | 6379 |
