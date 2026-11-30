#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if [ ! -d dist ]; then
  echo "Folder dist belum ada. Jalankan npm run build dulu." >&2
  exit 1
fi

exec node server/index.js
