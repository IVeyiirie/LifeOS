#!/usr/bin/env bash
# Report Docker infra container status and probe local service endpoints.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

# shellcheck source=scripts/lib/docker-access.sh
source "$ROOT/scripts/lib/docker-access.sh"

APP_PORT="${APP_PORT:-3000}"
POSTGRES_PORT="${POSTGRES_PORT:-5432}"
NEO4J_HTTP_PORT="${NEO4J_HTTP_PORT:-7474}"
QDRANT_HTTP_PORT="${QDRANT_HTTP_PORT:-6333}"
REDIS_PORT="${REDIS_PORT:-6379}"
HINDSIGHT_API_PORT="${HINDSIGHT_API_PORT:-8888}"

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
DIM='\033[0;2m'
RESET='\033[0m'

ok() { printf "  ${GREEN}✓${RESET} %-18s %s\n" "$1" "$2"; }
fail() { printf "  ${RED}✗${RESET} %-18s %s\n" "$1" "$2"; }
warn() { printf "  ${YELLOW}~${RESET} %-18s %s\n" "$1" "$2"; }

probe_http() {
  local url="$1"
  curl -fsS --max-time 3 "$url" >/dev/null 2>&1
}

probe_tcp() {
  local host="$1"
  local port="$2"
  if command -v nc >/dev/null 2>&1; then
    nc -z "$host" "$port" >/dev/null 2>&1
  elif command -v timeout >/dev/null 2>&1 && bash -c "echo >/dev/tcp/$host/$port" 2>/dev/null; then
    true
  else
    return 2
  fi
}

echo "Life OS — infrastructure status"
echo ""

echo "Docker containers:"
if docker_session_has_access || docker_sudo_has_access; then
  run_compose ps || fail "docker" "compose ps failed"
else
  warn "docker" "No Docker access — log in to the docker group or use sudo"
fi
echo ""

echo "Endpoint probes:"
if probe_tcp localhost "$POSTGRES_PORT"; then
  ok "Postgres" "localhost:${POSTGRES_PORT}"
else
  fail "Postgres" "localhost:${POSTGRES_PORT} unreachable"
fi

if probe_http "http://localhost:${NEO4J_HTTP_PORT}"; then
  ok "Neo4j" "http://localhost:${NEO4J_HTTP_PORT}"
else
  fail "Neo4j" "http://localhost:${NEO4J_HTTP_PORT} unreachable"
fi

if probe_http "http://localhost:${QDRANT_HTTP_PORT}/readyz"; then
  ok "Qdrant" "http://localhost:${QDRANT_HTTP_PORT}/readyz"
else
  fail "Qdrant" "http://localhost:${QDRANT_HTTP_PORT}/readyz unreachable"
fi

if probe_tcp localhost "$REDIS_PORT"; then
  ok "Redis" "localhost:${REDIS_PORT}"
else
  fail "Redis" "localhost:${REDIS_PORT} unreachable"
fi

if probe_http "http://localhost:${HINDSIGHT_API_PORT}/health"; then
  ok "Hindsight" "http://localhost:${HINDSIGHT_API_PORT}/health"
else
  fail "Hindsight" "http://localhost:${HINDSIGHT_API_PORT}/health unreachable"
fi

if probe_http "http://localhost:${APP_PORT}/api/health"; then
  ok "Next.js app" "http://localhost:${APP_PORT}/api/health"
else
  warn "Next.js app" "http://localhost:${APP_PORT}/api/health (dev server not running?)"
fi

echo ""
printf "${DIM}Start infra: npm run infra${RESET}\n"
