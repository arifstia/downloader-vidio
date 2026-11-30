#!/usr/bin/env bash
set -euo pipefail

echo "Memasang dependensi Video Downloader..."

if ! command -v node >/dev/null 2>&1 || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then
  echo "Node.js 20 atau lebih baru dibutuhkan." >&2
  exit 1
fi

npm install --no-audit --no-fund

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "ffmpeg belum ada. Pasang dengan: apt install -y ffmpeg" >&2
fi

if ! command -v yt-dlp >/dev/null 2>&1; then
  echo "yt-dlp belum ada. Pasang dengan: pip install -U yt-dlp" >&2
fi

npm run build
echo "Selesai. Jalankan dengan: npm start"
