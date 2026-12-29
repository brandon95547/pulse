// The one place the server talks to TikTok, through TikTok-Live-Connector.
// It holds at most one LIVE connection and reports what happens on it as
// 'status', 'comment' and 'joinRequest' events.
import { EventEmitter } from 'node:events';
import {
  ControlEvent,
  SignatureRateLimitError,
  TikTokLiveConnection,
  UserOfflineError,
  WebcastEvent,
} from 'tiktok-live-connector';
import { explain } from './errors.js';

const MAX_NAME = 120;
const MAX_TEXT = 1000;

/** LinkLayerMessageType.LINKER_APPLY in TikTok's messages: a viewer asked to join the LIVE as a guest. */
const LINKER_APPLY = 3;

// How long to wait before each try to get a dropped LIVE back: about four minutes in all.
// The waits grow so the signing service's free rate limit isn't used up.
const RETRY_DELAYS_MS = [2000, 5000, 10000, 20000, 30000, 60000, 60000, 60000];
/** A connection that lasted this long was sound: its next drop starts the waits over. */
const STEADY_MS = 60000;
const RATE_LIMIT_WAIT_MS = 60000;

/**
 * A comment as the page gets it: the name shown in the chat, and the text.
 * Version 2 of the connector puts the text in `content`, though its README says `comment`.
 */
export function commentOf(data) {
  const user = String(data?.user?.nickname || data?.user?.displayId || data?.user?.uniqueId || '').trim();
  const text = String(data?.content ?? data?.comment ?? '').trim();
  return user && text ? { user: user.slice(0, MAX_NAME), text: text.slice(0, MAX_TEXT) } : null;
}

/** A request to join as a guest, or null for any other guest-panel message. */
export function joinRequestOf(data) {
  if (data?.messageType !== LINKER_APPLY) return null;
  return { userId: String(data.applyContent?.applier?.userId ?? '') };
}

export function createLiveSession({ eulerApiKey, connectTimeoutMs, Connection = TikTokLiveConnection }) {
  const events = new EventEmitter();
  let connection = null;
  let status = { state: 'idle' };
  let retryTimer = null;
  let tries = 0; // reconnects since the last steady connection
  let liveSince = null;

  function setStatus(next) {
    status = next;
    events.emit('status', status);
  }

  const close = (conn) => conn.disconnect().catch((error) => console.error('Pulse: disconnect failed', error));

  async function stop() {
    clearTimeout(retryTimer);
    const current = connection;
    connection = null;
    if (current) await close(current);
    setStatus({ state: 'idle' });
  }

  async function start(username) {
    await stop();
    tries = 0;
    liveSince = null;
    setStatus({ state: 'connecting', username });
    await open(username);
  }

  /** The connection was lost, or a try to get it back failed: wait, then try again. */
  function reconnect(username, error) {
    connection = null;
    if (liveSince !== null && Date.now() - liveSince >= STEADY_MS) tries = 0;
    liveSince = null;

    if (tries >= RETRY_DELAYS_MS.length) {
      const message =
        error instanceof UserOfflineError
          ? `@${username}’s LIVE has ended.`
          : 'The connection to TikTok dropped and didn’t come back. Press Start to reconnect.';
      setStatus({ state: 'ended', username, message });
      return;
    }

    let delay = RETRY_DELAYS_MS[tries];
    if (error instanceof SignatureRateLimitError) delay = Math.max(delay, error.retryAfter || RATE_LIMIT_WAIT_MS);
    tries += 1;
    if (status.state !== 'reconnecting') {
      const message = `The connection to TikTok dropped. Reconnecting to @${username}…`;
      setStatus({ state: 'reconnecting', username, message });
    }
    retryTimer = setTimeout(() => open(username), delay);
    retryTimer.unref?.();
  }

  /** One try at connecting: the first after Start, or one to get a dropped LIVE back. */
  async function open(username) {
    const conn = new Connection(username, {
      signApiKey: eulerApiKey,
      processInitialData: false, // only comments written from now on
      webClientOptions: { timeout: { request: connectTimeoutMs } },
      wsClientOptions: { handshakeTimeout: connectTimeoutMs },
    });
    connection = conn;
    const mine = () => connection === conn;

    conn.on(WebcastEvent.CHAT, (data) => {
      const comment = mine() && commentOf(data);
      if (comment) events.emit('comment', comment);
    });
    conn.on(WebcastEvent.LINK_LAYER, (data) => {
      const request = mine() && joinRequestOf(data);
      if (!request) return;
      console.log(`Pulse: join request from TikTok user ${request.userId || '(unknown)'}`);
      events.emit('joinRequest', request);
    });
    conn.on(WebcastEvent.STREAM_END, () => {
      if (!mine()) return;
      connection = null;
      setStatus({ state: 'ended', username, message: `@${username}’s LIVE has ended.` });
    });
    conn.on(ControlEvent.DISCONNECTED, () => {
      if (!mine()) return;
      console.log(`Pulse: the connection to @${username} dropped`);
      reconnect(username);
    });
    conn.on(ControlEvent.ERROR, (error) => console.error('Pulse: connection error', error));

    try {
      await conn.connect();
      // Stopped or replaced while it was connecting: don't leave it open.
      if (!mine()) return await close(conn);
      liveSince = Date.now();
      setStatus({ state: 'live', username });
    } catch (error) {
      console.error(`Pulse: could not connect to @${username}`, error);
      if (!mine()) return;
      if (status.state === 'reconnecting') return reconnect(username, error);
      connection = null;
      setStatus({ state: 'error', username, message: explain(error, username) });
    }
  }

  return {
    start,
    stop,
    status: () => status,
    on: (name, listener) => {
      events.on(name, listener);
      return () => events.off(name, listener);
    },
  };
}
