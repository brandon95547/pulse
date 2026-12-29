// Pulse's server: the API, and the app itself (through Vite while
// developing, from dist/ once built). It listens to this computer only: online,
// nginx is what reaches it.
import express from 'express';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { liveRoutes } from './live/routes.js';
import { createSessionPool } from './live/sessions.js';
import { createLiveSession } from './live/tiktok.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '4kb' }));

const sessions = createSessionPool({
  createSession: () => createLiveSession(config),
  max: config.maxLives,
  idleMs: config.idleMs,
});
app.use('/api/live', liveRoutes(sessions, config));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

if (config.dev) {
  const { createServer } = await import('vite');
  const vite = await createServer({ root, server: { middlewareMode: true }, appType: 'spa' });
  app.use(vite.middlewares);
} else {
  const dist = `${root}dist`;
  app.use('/assets', express.static(`${dist}/assets`, { immutable: true, maxAge: '1y' }));
  app.use(express.static(dist, { index: false, maxAge: 0 }));
  app.get('/{*path}', (req, res) => res.set('Cache-Control', 'no-cache').sendFile('index.html', { root: dist }));
}

// eslint-disable-next-line no-unused-vars -- Express needs four arguments to see an error handler
app.use((error, req, res, next) => {
  console.error('Pulse: request failed', error);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

app.listen(config.port, config.host, () => {
  console.log(`Pulse is running at http://localhost:${config.port}`);
});

async function shutdown() {
  await sessions.stopAll();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
