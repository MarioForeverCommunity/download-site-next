#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

echo "Building a local release candidate in dist/."
echo "Production publishing is handled by deploy/production-deploy.sh."
exec bun run build
