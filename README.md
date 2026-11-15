# Pulse

Reads your TikTok LIVE comments out loud, one at a time, in your browser.
Type your @username, press **Start**, and new comments are spoken as they arrive.
The tab can stay in the background while you stream.

It runs on your Mac only: a small Node server connects to the LIVE, and the page
speaks with your computer's own voices.

## Start it

Double-click **`Start Pulse.command`**. A Terminal window opens and the app opens
at <http://localhost:5175>. Keep the Terminal window open while you stream; close it
(or press Ctrl+C) to stop.

From a terminal instead:

```bash
npm install
npm run build
npm start
```

## Using it

1. Go LIVE on TikTok (phone or LIVE Studio).
2. Type your username (with or without @, or paste your profile link) and press **Start**.
3. Comments are read as they arrive. **Skip** cuts the current one short, **Clear**
   drops the ones waiting, and the switch at the top pauses reading.

- **Voice:** pick any voice your computer has, and its speed, pitch and volume.
  "Try it" reads a sample sentence.
- **Filters:** skip links, emoji-only and very short comments, cap long ones, block
  words or names. In a busy chat, only the newest comments are kept waiting.

Comments written before you press Start are not read. Settings are kept in this
browser.

## How it connects

TikTok has no public way to read LIVE comments, so the server uses
[TikTok-Live-Connector](https://github.com/zerodytrash/TikTok-Live-Connector), an
open-source, unofficial library. It asks a third-party service, Euler Stream, to sign
the connection: that service sees the username you connect to, and its free tier limits
how often you can connect. An API key from Euler Stream raises that limit (see
`.env.example`). When TikTok changes its LIVE service, the library may need an update:
`npm update tiktok-live-connector`.

## Settings for the server

Copy `.env.example` to `.env` to change the port, add an Euler Stream key, or change
the connection timeout.

## Developing

```bash
npm run dev     # the app with hot reload, on http://localhost:5175
npm run check   # lint, format check, tests and build (what CI runs)
```

- `server/`: Express. `live/tiktok.js` is the only code that talks to TikTok;
  `live/routes.js` serves `/api/live/start`, `/stop` and `/events` (server-sent events).
- `src/features/connect/`: the username form and the event stream.
- `src/features/reader/`: filters, the reading line, and speech (`speechSynthesis`).
- `src/features/settings/`: the Voice and Filters tabs.
- `src/shared/`: settings and the UI controls every feature uses.
