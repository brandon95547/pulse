#!/bin/bash
# Double-click to start Pulse. Keep this window open while you stream.
cd "$(dirname "$0")" || exit 1
[ -d node_modules ] || npm install
npm run build && (sleep 1 && open "http://localhost:${PORT:-5175}") &
wait
npm start
