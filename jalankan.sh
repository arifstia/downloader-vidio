#!/bin/sh
cd "$(dirname "$0")" || exit 1

PY=$(command -v python3)
if ! "$PY" -c 'import flask, yt_dlp' 2>/dev/null; then
  PY=/data/data/com.termux/files/usr/bin/python3
fi

exec "$PY" app.py
