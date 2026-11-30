#!/usr/bin/env bash
set -euo pipefail

echo "Versi sebelum:"
yt-dlp --version
yt-dlp -U
echo "Versi sesudah:"
yt-dlp --version
