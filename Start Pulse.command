#!/bin/bash
# Double-click to start Pulse. Keep this window open while you stream.
cd "$(dirname "$0")" || exit 1
[ -d node_modules ] || npm install
npm run build || { echo "Pulse could not be built; see above."; read -r -p "Press Return to close."; exit 1; }
URL="http://localhost:${PORT:-5176}"
# Open the page once the server answers, not before: it starts after this line.
(for _ in $(seq 1 30); do curl -s -o /dev/null "$URL" && exec open "$URL"; sleep 0.5; done) &
npm start
