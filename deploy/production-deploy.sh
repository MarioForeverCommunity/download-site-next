#!/usr/bin/env bash
set -Eeuo pipefail

export PATH="/root/.bun/bin:/usr/local/bin:/usr/bin:/bin:${PATH:-}"

SITE_REPO="${MFD_SITE_REPO:-/data/mfdownload/mfdownload-next}"
DATA_REPO="${MFD_DATA_REPO:-/data/mfdownload/mfdownload-data}"
DEPLOY_ROOT="${MFD_DEPLOY_ROOT:-/data/mfdownload}"
RELEASES="${DEPLOY_ROOT}/releases"
CURRENT="${DEPLOY_ROOT}/current"
WEBROOT="${MFD_WEBROOT:-/data/wwwroot/download.marioforever.net}"
TMP="${DEPLOY_ROOT}/tmp"
STATE_DIR="${DEPLOY_ROOT}/state"
TOOLING_ROOT="${DEPLOY_ROOT}/tooling"
SITE_TOOLING="${TOOLING_ROOT}/site"
SITE_TOOLING_READY="${SITE_TOOLING}.ready"
KEEP_RELEASES="${MFD_KEEP_RELEASES:-3}"
FAILURE_COOLDOWN_SECONDS="${MFD_FAILURE_COOLDOWN_SECONDS:-900}"
API_SERVICE="${MFD_API_SERVICE:-mfdownload-api.service}"
SITE_URL="${MFD_SITE_URL:-https://download.marioforever.net}"
LOCK_FILE="${MFD_LOCK_FILE:-/run/lock/mfdownload-deploy.lock}"

log() {
  printf '[%s] %s\n' "$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "$*"
}

mkdir -p "$RELEASES" "$TMP" "$STATE_DIR" "$TOOLING_ROOT" "$(dirname "$LOCK_FILE")"
exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  log "Another deployment is already running; skipping."
  exit 0
fi

RUN_DIR=""
SMOKE_API_PID=""
DEPLOY_ATTEMPT=0
FAILED_FILE=""

stop_smoke_api() {
  if [[ -n "$SMOKE_API_PID" ]] && kill -0 "$SMOKE_API_PID" 2>/dev/null; then
    kill "$SMOKE_API_PID" 2>/dev/null || true
    wait "$SMOKE_API_PID" 2>/dev/null || true
  fi
  SMOKE_API_PID=""
}

cleanup() {
  stop_smoke_api
  if [[ -n "$RUN_DIR" && -d "$RUN_DIR" ]]; then
    rm -rf -- "$RUN_DIR"
  fi
}
trap cleanup EXIT

record_failure_on_error() {
  local status=$?
  if [[ "$DEPLOY_ATTEMPT" -eq 1 && -n "$FAILED_FILE" ]]; then
    date +%s > "$FAILED_FILE" || true
    log "Deployment attempt failed; suppressing automatic retries for ${FAILURE_COOLDOWN_SECONDS}s."
  fi
  exit "$status"
}
trap record_failure_on_error ERR

manifest_value() {
  local manifest="$1"
  local key="$2"
  node -e 'const fs=require("fs");const data=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));process.stdout.write(String(data[process.argv[2]]||""))' "$manifest" "$key"
}

activate_current() {
  local target="$1"
  local release_dir
  if [[ "$target" = /* ]]; then
    release_dir="$target"
  else
    release_dir="${DEPLOY_ROOT}/${target}"
  fi
  [[ -d "$release_dir" ]] || {
    log "Release directory does not exist: ${release_dir}"
    return 1
  }

  local next_link="${DEPLOY_ROOT}/.current-next-$$"
  local next_webroot="$(dirname "$WEBROOT")/.$(basename "$WEBROOT")-next-$$"
  local webroot_target
  webroot_target="$(realpath --relative-to="$(dirname "$WEBROOT")" "$release_dir")"
  ln -s "$target" "$next_link"
  ln -s "$webroot_target" "$next_webroot"
  mv -Tf "$next_link" "$CURRENT"
  mv -Tf "$next_webroot" "$WEBROOT"
}

wait_for_api() {
  local attempts="${1:-20}"
  for ((attempt = 1; attempt <= attempts; attempt++)); do
    if curl -fsS --max-time 2 http://127.0.0.1:8787/api/v2/health >/dev/null; then
      return 0
    fi
    sleep 1
  done
  return 1
}

check_site() {
  curl -fsS --max-time 10 \
    --resolve "download.marioforever.net:443:127.0.0.1" \
    "${SITE_URL}/" >/dev/null
  curl -fsS --max-time 10 \
    --resolve "download.marioforever.net:443:127.0.0.1" \
    "${SITE_URL}/data/list-mf.yaml" >/dev/null
  curl -fsS --max-time 10 \
    --resolve "download.marioforever.net:443:127.0.0.1" \
    "${SITE_URL}/api/v2/health" >/dev/null
}

validate_release() {
  local release_dir="$1"
  local expected_site="$2"
  local expected_data="$3"
  local required=(
    index.html
    manifest.json
    server/api.js
    data/list-mf.yaml
    data/image-index.json
    api/index.json
  )
  for relative_path in "${required[@]}"; do
    if [[ ! -f "${release_dir}/${relative_path}" ]]; then
      log "Missing required release file: ${relative_path}"
      return 1
    fi
  done

  local manifest="${release_dir}/manifest.json"
  [[ "$(manifest_value "$manifest" siteSha)" == "$expected_site" ]] || {
    log "Manifest siteSha mismatch."
    return 1
  }
  [[ "$(manifest_value "$manifest" dataSha)" == "$expected_data" ]] || {
    log "Manifest dataSha mismatch."
    return 1
  }

  local smoke_port=$((18000 + ($$ % 1000)))
  MFD_API_DIR="${release_dir}/api" \
  API_HOST=127.0.0.1 \
  API_PORT="$smoke_port" \
    bun "${release_dir}/server/api.js" >/dev/null 2>&1 &
  SMOKE_API_PID=$!

  local ready=0
  for ((attempt = 1; attempt <= 20; attempt++)); do
    if curl -fsS --max-time 2 "http://127.0.0.1:${smoke_port}/api/v2/health" >/dev/null; then
      ready=1
      break
    fi
    if ! kill -0 "$SMOKE_API_PID" 2>/dev/null; then
      break
    fi
    sleep 0.25
  done
  if [[ "$ready" -ne 1 ]]; then
    log "Bundled API failed to start."
    stop_smoke_api
    return 1
  fi
  curl -fsS --max-time 5 \
    "http://127.0.0.1:${smoke_port}/api/v2/mf/search?limit=1&filesize=false" >/dev/null || {
      log "Bundled API smoke query failed."
      stop_smoke_api
      return 1
    }
  stop_smoke_api
}

log "Checking upstream site and data revisions."
git -C "$SITE_REPO" fetch --prune origin main
git -C "$DATA_REPO" fetch --prune origin main
SITE_SHA="$(git -C "$SITE_REPO" rev-parse origin/main)"
DATA_SHA="$(git -C "$DATA_REPO" rev-parse origin/main)"
DATA_TREE_SHA="$(git -C "$DATA_REPO" rev-parse "${DATA_SHA}:data")"
RELEASE_ID="${SITE_SHA:0:12}-${DATA_SHA:0:12}"
FAILED_FILE="${STATE_DIR}/failed-${RELEASE_ID}.timestamp"

if [[ ! -L "$CURRENT" || ! -L "$WEBROOT" ]]; then
  log "Release pointers are missing or not symlinks: $CURRENT / $WEBROOT"
  exit 1
fi

CURRENT_SITE_SHA=""
CURRENT_DATA_SHA=""
CURRENT_DATA_TREE_SHA=""
CURRENT_DATA_PUBLISHED_AT=""
REUSE_SITE_FROM=""
if [[ -f "$CURRENT/manifest.json" ]]; then
  CURRENT_SITE_SHA="$(manifest_value "$CURRENT/manifest.json" siteSha)"
  CURRENT_DATA_SHA="$(manifest_value "$CURRENT/manifest.json" dataSha)"
  CURRENT_DATA_TREE_SHA="$(manifest_value "$CURRENT/manifest.json" dataTreeSha)"
  CURRENT_DATA_PUBLISHED_AT="$(manifest_value "$CURRENT/manifest.json" dataPublishedAt)"
fi

if [[ "$CURRENT_SITE_SHA" == "$SITE_SHA" && "$CURRENT_DATA_SHA" == "$DATA_SHA" ]]; then
  CURRENT_TARGET="$(readlink "$CURRENT")"
  EXPECTED_WEBROOT_TARGET="$(realpath --relative-to="$(dirname "$WEBROOT")" "$(readlink -f "$CURRENT")")"
  if [[ "$(readlink "$WEBROOT")" != "$EXPECTED_WEBROOT_TARGET" ]]; then
    log "Repairing webroot symlink to ${EXPECTED_WEBROOT_TARGET}."
    activate_current "$CURRENT_TARGET"
  fi
  log "Already running site ${SITE_SHA:0:12} and data ${DATA_SHA:0:12}."
  exit 0
fi

if [[
  "$CURRENT_SITE_SHA" == "$SITE_SHA"
  && -f "$CURRENT/index.html"
  && -f "$CURRENT/server/api.js"
]]; then
  REUSE_SITE_FROM="$(readlink -f "$CURRENT")"
  log "Site revision unchanged; reusing frontend assets and server bundle from ${REUSE_SITE_FROM}."
fi

if [[ -f "$FAILED_FILE" ]]; then
  LAST_FAILURE="$(cat "$FAILED_FILE" 2>/dev/null || echo 0)"
  NOW="$(date +%s)"
  if [[ "$LAST_FAILURE" =~ ^[0-9]+$ ]] && ((NOW - LAST_FAILURE < FAILURE_COOLDOWN_SECONDS)); then
    log "Release ${RELEASE_ID} recently failed; retrying after cooldown."
    exit 0
  fi
  rm -f -- "$FAILED_FILE"
fi

if ! git -C "$DATA_REPO" ls-tree -r -t "$DATA_SHA" -- data \
  | awk '$1 != "100644" && $1 != "100755" && $1 != "040000" { print; exit 1 }'; then
  log "Data commit contains a symlink, submodule, or unsupported tree entry."
  date +%s > "$FAILED_FILE" || true
  exit 1
fi

log "Preparing release ${RELEASE_ID}."
DEPLOY_ATTEMPT=1
RUN_DIR="$(mktemp -d "${TMP}/run-${RELEASE_ID}-XXXXXX")"
TARGET_RELEASE="${RELEASES}/${RELEASE_ID}"
RELEASE_CREATED_AT="$(date -u +'%Y-%m-%dT%H:%M:%SZ')"
if [[ -n "$CURRENT_DATA_TREE_SHA" && "$CURRENT_DATA_TREE_SHA" == "$DATA_TREE_SHA" ]]; then
  DATA_PUBLISHED_AT="${CURRENT_DATA_PUBLISHED_AT:-$(manifest_value "$CURRENT/manifest.json" createdAt)}"
else
  DATA_PUBLISHED_AT="$RELEASE_CREATED_AT"
fi

if [[ -d "$TARGET_RELEASE" ]]; then
  log "Reusing existing release directory ${TARGET_RELEASE}."
  if ! validate_release "$TARGET_RELEASE" "$SITE_SHA" "$DATA_SHA"; then
    log "Existing release failed validation; rebuilding it."
    rm -rf -- "$TARGET_RELEASE"
  fi
fi

if [[ ! -d "$TARGET_RELEASE" ]]; then
  git -C "$SITE_REPO" worktree prune
  if [[ -d "$SITE_TOOLING" ]] \
    && ! git -C "$SITE_TOOLING" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    git -C "$SITE_REPO" worktree remove --force "$SITE_TOOLING" >/dev/null 2>&1 || true
    rm -rf -- "$SITE_TOOLING"
    rm -f -- "$SITE_TOOLING_READY"
    git -C "$SITE_REPO" worktree prune
  fi
  if [[ ! -d "$SITE_TOOLING" ]]; then
    git -C "$SITE_REPO" worktree add --detach "$SITE_TOOLING" "$SITE_SHA"
    rm -f -- "$SITE_TOOLING_READY"
  else
    git -C "$SITE_TOOLING" checkout --detach --force "$SITE_SHA"
  fi

  mkdir -p "$RUN_DIR/data-root"
  git -C "$DATA_REPO" archive "$DATA_SHA" data | tar -x -C "$RUN_DIR/data-root"

  (
    cd "$SITE_TOOLING"
    dependency_fingerprint="$(sha256sum package.json bun.lock | sha256sum | cut -d' ' -f1)"
    if [[
      ! -d node_modules
      || "$(cat "$SITE_TOOLING_READY" 2>/dev/null || true)" != "$dependency_fingerprint"
    ]]; then
      log "Dependency files changed; installing dependencies for site ${SITE_SHA:0:12}."
      bun install --frozen-lockfile
      printf '%s\n' "$dependency_fingerprint" > "$SITE_TOOLING_READY"
    else
      log "Reusing installed dependencies for site ${SITE_SHA:0:12}."
    fi
    MFD_DATA_DIR="$RUN_DIR/data-root/data" \
    MFD_BUILD_OUT_DIR="$RUN_DIR/release" \
    MFD_SITE_SHA="$SITE_SHA" \
    MFD_DATA_SHA="$DATA_SHA" \
    MFD_DATA_TREE_SHA="$DATA_TREE_SHA" \
    MFD_DATA_PUBLISHED_AT="$DATA_PUBLISHED_AT" \
    MFD_RELEASE_ID="$RELEASE_ID" \
    MFD_RELEASE_CREATED_AT="$RELEASE_CREATED_AT" \
    MFD_REUSE_SITE_FROM="$REUSE_SITE_FROM" \
      bun run build
  )

  validate_release "$RUN_DIR/release" "$SITE_SHA" "$DATA_SHA"
  mv "$RUN_DIR/release" "$TARGET_RELEASE"
fi

OLD_TARGET="$(readlink "$CURRENT")"
log "Switching current from ${OLD_TARGET} to releases/${RELEASE_ID}."
activate_current "releases/${RELEASE_ID}"

if ! systemctl restart "$API_SERVICE" || ! wait_for_api 30 || ! check_site; then
  log "Post-switch health check failed; restoring ${OLD_TARGET}."
  date +%s > "$FAILED_FILE" || true
  activate_current "$OLD_TARGET"
  systemctl restart "$API_SERVICE" >/dev/null 2>&1 || true
  wait_for_api 30 >/dev/null 2>&1 || true
  rm -rf -- "$TARGET_RELEASE"
  exit 1
fi

CURRENT_REAL="$(readlink -f "$CURRENT")"
mapfile -t OLD_RELEASES < <(
  find "$RELEASES" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %p\n' \
    | sort -nr \
    | tail -n "+$((KEEP_RELEASES + 1))" \
    | cut -d' ' -f2-
)
for old_release in "${OLD_RELEASES[@]}"; do
  [[ -n "$old_release" ]] || continue
  [[ "$(readlink -f "$old_release")" == "$CURRENT_REAL" ]] && continue
  log "Removing old release ${old_release}."
  rm -rf -- "$old_release"
done

for old_tooling in "$TOOLING_ROOT"/site-*; do
  [[ -d "$old_tooling" ]] || continue
  [[ "$old_tooling" == "$SITE_TOOLING" ]] && continue
  log "Removing old site tooling ${old_tooling}."
  git -C "$SITE_REPO" worktree remove --force "$old_tooling" >/dev/null 2>&1 || true
  rm -rf -- "$old_tooling"
  rm -f -- "${old_tooling}.ready"
done

DEPLOY_ATTEMPT=0
rm -f -- "$FAILED_FILE"
log "Release ${RELEASE_ID} is live."
