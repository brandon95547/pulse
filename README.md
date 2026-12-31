# Pulse

Reads your TikTok LIVE comments out loud, one at a time, in your browser.
Type your @username, press **Start**, and new comments are spoken as they arrive.
The tab can stay in the background while you stream.

It runs on your Mac only: a small Node server connects to the LIVE, and the page
speaks with your computer's own voices.

## Start it

Double-click **`Start Pulse.command`**. A Terminal window opens and the app opens
at <http://localhost:5176>. Keep the Terminal window open while you stream; close it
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
- **Languages:** a comment in another language is read by a voice for it, when your
  computer has one. No computer has a Haitian Creole voice, so a French one reads it.
  A comment too short to tell is read by your usual voice.
- **Filters:** skip links and emoji-only comments, cap long ones, block words or names.
  One-character answers such as 1 are read by default; raise "Shortest comment read" to
  skip very short comments. Tagged names (@someone) are left out before reading, and a
  comment that only tags someone is skipped. In a busy chat, only the newest comments
  are kept waiting.

Only one open Pulse tab reads: the one opened first, or the one where you last pressed
**Start** or **Read in this tab**. When it closes, another takes over.

If the connection to TikTok drops, Pulse reconnects by itself, trying for about four
minutes. Comments written while it was down are not read.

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

## The online version

Pulse is also sold at `www.skylanex.com/pulse/`. It is the same app, built with
`npm run build:hosted` and run with `PULSE_HOSTED=1`, behind the Skylanex sign-in:

- Each account gets its own LIVE connection, up to `MAX_LIVES` at once (25, Euler
  Stream's free limit). One is closed `IDLE_MS` (2 minutes) after its page is.
- nginx serves it under `/pulse/` with the prefix stripped, checks the sign-in on
  `/pulse/api/` and passes the account's id in `X-Auth-User`. The server must listen on
  this computer only, so that header can't be forged from outside.
- The plan and the payments are the Skylanex account's (`/api/pulse/*`), in the Phansora
  repo. The free plan is enforced in the page, in `src/features/account/plan.js`.

## Developing

```bash
npm run dev     # the app with hot reload, on http://localhost:5176
npm run check   # lint, format check, tests and build (what CI runs)
```

- `server/`: Express. `live/tiktok.js` is the only code that talks to TikTok;
  `live/routes.js` serves `/api/live/start`, `/stop` and `/events` (server-sent events).
- `src/features/connect/`: the username form and the event stream.
- `src/features/reader/`: filters, the reading line, and speech (`speechSynthesis`).
- `src/features/settings/`: the Voice, Filters and Alerts tabs.
- `src/features/account/`: online only, the plan and its payments.
- `src/shared/`: settings and the UI controls every feature uses.
