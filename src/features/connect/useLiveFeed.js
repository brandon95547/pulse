// Talks to the server: start and stop listening to a LIVE, and receive its
// status, comments and join requests as server-sent events.
import { useCallback, useEffect, useRef, useState } from 'react';
import { BASE } from '../../shared/env.js';

const API = `${BASE}api/live/`;

async function post(path, body) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
  if (res.ok) return;
  const { error } = await res.json().catch(() => ({}));
  throw new Error(error || 'The app’s server didn’t answer. Is it still running?');
}

/**
 * onComment({ user, text }) is called for every new comment, and
 * onJoinRequest({ userId }) whenever someone asks to join as a guest.
 */
export function useLiveFeed({ onComment, onJoinRequest }) {
  const [status, setStatus] = useState({ state: 'idle' });
  const [offline, setOffline] = useState(false);
  const handlers = useRef({ onComment, onJoinRequest });
  useEffect(() => {
    handlers.current = { onComment, onJoinRequest };
  }, [onComment, onJoinRequest]);

  useEffect(() => {
    const source = new EventSource(`${API}events`);
    source.addEventListener('open', () => setOffline(false));
    source.addEventListener('error', () => setOffline(true)); // EventSource reconnects by itself
    source.addEventListener('status', (e) => setStatus(JSON.parse(e.data)));
    source.addEventListener('comment', (e) => handlers.current.onComment(JSON.parse(e.data)));
    source.addEventListener('joinRequest', (e) => handlers.current.onJoinRequest(JSON.parse(e.data)));
    return () => source.close();
  }, []);

  const start = useCallback(async (username) => {
    try {
      await post('start', { username });
    } catch (error) {
      setStatus({ state: 'error', username, message: error.message });
    }
  }, []);

  const stop = useCallback(async () => {
    try {
      await post('stop');
    } catch (error) {
      setStatus((s) => ({ ...s, message: error.message }));
    }
  }, []);

  return { status, offline, start, stop };
}
