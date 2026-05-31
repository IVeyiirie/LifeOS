# Life OS

Personal knowledge and habit system — Next.js 16 App Router, Tailwind v4, Shadcn UI, and local-first notes with optional graph/vector backends.

## Phase 2 (current)

- Real database clients (PostgreSQL, Neo4j, Qdrant) with graceful degradation
- Markdown notes on disk (`NOTES_PATH`) with REST API (`/api/notes`)
- Hybrid write on create/update: filesystem → Neo4j wikilinks → Postgres metadata; Qdrant + Hindsight when Learning Mode is on
- Dashboard with infrastructure status, Learning Mode switch, and notes list
- Health API at `/api/health`

## Prerequisites

- Node.js 20+
- Docker & Docker Compose (for Postgres, Neo4j, Qdrant, Hindsight)

## Quick start

1. **Copy environment file**

   ```bash
   cp .env.example .env
   ```

2. **Start infrastructure**

   ```bash
   docker compose up -d
   ```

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

## Environment variables

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string |
| `NEO4J_URI` | Bolt URI (e.g. `bolt://localhost:7687`) |
| `NEO4J_AUTH` | `user/password` (e.g. `neo4j/lifeos_dev`) |
| `QDRANT_URL` | Qdrant HTTP API (e.g. `http://localhost:6333`) |
| `NOTES_PATH` | Directory for `.md` notes (default `./data/notes`) |
| `HINDSIGHT_API_URL` | Hindsight API (Learning Mode indexing) |
| `DEEPSEEK_API_KEY` | Reserved for Phase 3+ (server-only) |

See `.env.example` for ports and optional keys.

## API (server-only)

| Endpoint | Methods | Description |
|----------|---------|-------------|
| `/api/health` | GET | Filesystem + DB connectivity |
| `/api/notes` | GET, POST | List / create notes |
| `/api/notes/[slug]` | GET, PUT | Read / update note |
| `/api/learning-mode` | GET, POST | Read / set Learning Mode cookie |

Create note example:

```bash
curl -X POST http://localhost:3000/api/notes \
  -H "Content-Type: application/json" \
  -d '{"title":"My Note","content":"Hello [[Other Note]]"}'
```

## Offline-first behavior

- Notes always read/write under `NOTES_PATH` first.
- Postgres, Neo4j, Qdrant, and Hindsight failures are reported in API `sync` results but do not block filesystem writes.
- `/api/health` returns `ok` when the notes directory is writable; `degraded` when optional services are down.

## Scripts

```bash
npm run dev    # development server
npm run build  # production build
npm run lint   # ESLint
```

## Docker services

| Service | Default ports |
|---------|----------------|
| PostgreSQL | 5432 |
| Neo4j | 7474 (HTTP), 7687 (Bolt) |
| Qdrant | 6333 |
| Hindsight | 8888 (API), 9999 (UI) |

## Phase 3 ideas

- Note editor UI, wikilink autocomplete from Neo4j
- SRS / habits / moods on Postgres
- Deepseek tutoring flows (server-only)
- Qdrant collection setup and real embeddings pipeline
