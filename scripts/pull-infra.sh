#!/usr/bin/env bash
# Resume / retry Docker image pulls for Life OS infra (especially Hindsight).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

# shellcheck source=scripts/lib/docker-access.sh
source "$ROOT/scripts/lib/docker-access.sh"

avail_kb=$(df --output=avail / | tail -1 | tr -d ' ')
avail_gb=$((avail_kb / 1024 / 1024))
echo "Free disk: ~${avail_gb} GB"

if (( avail_gb < 2 )); then
  echo "warning: less than 2 GB free — pull may fail. Free space first." >&2
fi

echo "Cleaning incomplete downloads and dangling layers..."
run_docker system prune -f

echo ""
echo "Pulling infrastructure images (Hindsight full ~9GB — ensure ~12GB free for pull)..."
run_compose pull postgres neo4j qdrant redis hindsight

echo ""
echo "Starting services..."
run_compose up -d postgres neo4j qdrant redis hindsight

echo ""
run_compose ps
echo ""
echo "Hindsight API: http://localhost:8888"
echo "Hindsight UI:  http://localhost:9999"
