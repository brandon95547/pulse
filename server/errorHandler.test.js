// @vitest-environment node
import express from 'express';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { errorHandler } from './errorHandler.js';

describe('errorHandler', () => {
  let server;
  let url;

  beforeAll(async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const app = express();
    app.use(express.json({ limit: '4kb' }));
    app.post('/echo', (req, res) => res.json(req.body));
    app.post('/boom', () => {
      throw new Error('a private detail');
    });
    app.use(errorHandler);
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', resolve);
    });
    url = `http://127.0.0.1:${server.address().port}`;
  });

  afterAll(() => {
    server.close();
    vi.restoreAllMocks();
  });

  const post = (path, body) =>
    fetch(url + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });

  it('answers 400 to broken JSON', async () => {
    const res = await post('/echo', '{"username":');
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'The server couldn’t read that request.' });
  });

  it('answers 413 to a body over the limit', async () => {
    const res = await post('/echo', JSON.stringify({ username: 'a'.repeat(5000) }));
    expect(res.status).toBe(413);
  });

  it('answers 500 to our own failure, without its detail', async () => {
    const res = await post('/boom', '{}');
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'Something went wrong on the server.' });
  });
});
