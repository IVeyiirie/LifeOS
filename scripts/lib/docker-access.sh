# Shared Docker access helpers for infra scripts.
# shellcheck shell=bash

docker_session_has_access() {
  docker info >/dev/null 2>&1
}

docker_sudo_has_access() {
  sudo docker info >/dev/null 2>&1
}

docker_user_in_group() {
  getent group docker 2>/dev/null | grep -qw "$USER"
}

docker_print_access_help() {
  if docker_user_in_group; then
    cat >&2 <<EOF
Docker permission denied, but "$USER" is already in the docker group.
Your current session has not picked up the new group yet.

Fix (pick one):
  1. Log out of Ubuntu completely, then log back in (recommended)
  2. Reboot
  3. Install sg and run: sudo apt install util-linux-extra
     sg docker -c "npm run infra"
  4. Use sudo for this run (scripts will try this automatically when possible):
     sudo docker compose up -d postgres neo4j qdrant redis hindsight

Verify after logout/login:
  id
  docker ps
EOF
  else
    cat >&2 <<EOF
Docker permission denied (cannot access /var/run/docker.sock).

Add your user to the docker group once:
  sudo usermod -aG docker "$USER"

Then log out of Ubuntu and log back in (or reboot). Verify with:
  id
  docker ps
EOF
  fi
}

run_docker() {
  if docker_session_has_access; then
    docker "$@"
  elif docker_sudo_has_access; then
    sudo docker "$@"
  else
    docker_print_access_help
    exit 1
  fi
}

run_compose() {
  if docker_session_has_access && docker compose version >/dev/null 2>&1; then
    docker compose "$@"
  elif docker_sudo_has_access && sudo docker compose version >/dev/null 2>&1; then
    sudo docker compose "$@"
  elif command -v docker-compose-v2 >/dev/null 2>&1; then
    docker-compose-v2 "$@"
  elif command -v docker-compose >/dev/null 2>&1; then
    docker-compose "$@"
  else
    cat >&2 <<'EOF'
Docker Compose is not installed.

On Ubuntu/Debian:
  sudo apt-get install docker-compose-v2
EOF
    exit 1
  fi
}
