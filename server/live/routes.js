// /api/live: start and stop listening, and a stream of what happens.
import { Router } from 'express';
import { normalizeUsername } from './username.js';

const HEARTBEAT_MS = 25000;

export function liveRoutes(session) {
  const router = Router();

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
    session.start(username); // progress arrives on /events
    res.status(202).json({ username });
  });

  router.post('/stop', async (req, res) => {
    await session.stop();
    res.status(204).end();
  });

  // Server-sent events: 'status' now and on every change, then each 'comment' and 'joinRequest'.
  router.get('/events', (req, res) => {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    });
    const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    send('status', session.status());
    const offStatus = session.on('status', (s) => send('status', s));
    const offComment = session.on('comment', (c) => send('comment', c));
    const offJoin = session.on('joinRequest', (r) => send('joinRequest', r));
    const heartbeat = setInterval(() => res.write(': still here\n\n'), HEARTBEAT_MS);
    req.on('close', () => {
      clearInterval(heartbeat);
      offStatus();
      offComment();
      offJoin();
    });
  });

  return router;
}
