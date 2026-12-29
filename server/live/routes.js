// /api/live: start and stop listening, and a stream of what happens.
import { Router } from 'express';
import { normalizeUsername } from './username.js';

const HEARTBEAT_MS = 25000;

export function liveRoutes(sessions, { hosted = false } = {}) {
  const router = Router();

  // Online, nginx checks the Skylanex sign-in and passes on who it is.
  router.use((req, res, next) => {
    req.person = hosted ? req.get('X-Auth-User') : 'local';
    if (!req.person) return res.status(401).json({ error: 'Log in to use Pulse.' });
    next();
  });

  // Only JSON is accepted, so another website can't start or stop it with a plain form.
  router.use((req, res, next) => {
    if (req.method === 'POST' && !req.is('application/json')) {
      return res.status(415).json({ error: 'Send JSON.' });
    }
    next();
  });

  router.post('/start', (req, res) => {
    const username = normalizeUsername(req.body?.username);
    if (!username) {
      return res.status(400).json({ error: 'Type a TikTok username, like @yourname.' });
    }
    // Progress arrives on /events.
    if (!sessions.start(req.person, username)) {
      return res.status(503).json({ error: 'Pulse is full right now. Try again in a few minutes.' });
    }
    res.status(202).json({ username });
  });

  router.post('/stop', async (req, res) => {
    await sessions.stop(req.person);
    res.status(204).end();
  });

  // Server-sent events: 'status' now and on every change, then each 'comment' and 'joinRequest'.
  router.get('/events', (req, res) => {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no', // nginx passes each event on as it comes
    });
    const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    const leave = sessions.watch(req.person);
    send('status', sessions.status(req.person));
    const offStatus = sessions.on(req.person, 'status', (s) => send('status', s));
    const offComment = sessions.on(req.person, 'comment', (c) => send('comment', c));
    const offJoin = sessions.on(req.person, 'joinRequest', (r) => send('joinRequest', r));
    const heartbeat = setInterval(() => res.write(': still here\n\n'), HEARTBEAT_MS);
    req.on('close', () => {
      clearInterval(heartbeat);
      offStatus();
      offComment();
      offJoin();
      leave();
    });
  });

  return router;
}
