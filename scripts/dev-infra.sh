#!/usr/bin/env bash
# Start Life OS infrastructure (Postgres, Neo4j, Qdrant, Redis, Hindsight).
# Works with Docker Compose v2 plugin OR standalone docker-compose.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

# shellcheck source=scripts/lib/docker-access.sh
source "$ROOT/scripts/lib/docker-access.sh"

if [[ ! -f docker-compose.yml ]]; then
  echo "error: docker-compose.yml not found in $ROOT" >&2
  exit 1
fi

SERVICES=(postgres neo4j qdrant redis hindsight)

echo "Starting: ${SERVICES[*]}"
run_compose up -d "${SERVICES[@]}"
echo ""
run_compose ps
echo ""
echo "Postgres:  localhost:5432"
echo "Neo4j:     http://localhost:7474  (bolt :7687)"
echo "Qdrant:    http://localhost:6333"
echo "Redis:     localhost:6379"
echo "Hindsight: http://localhost:8888  (UI :9999)"
echo ""
echo "Apply schema once (if new): psql postgresql://lifeos:lifeos_dev@localhost:5432/lifeos -f lib/db/postgres/schema.sql"
