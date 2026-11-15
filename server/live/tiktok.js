// The one place the server talks to TikTok, through TikTok-Live-Connector.
// It holds at most one LIVE connection and reports what happens on it as
// 'status', 'comment' and 'joinRequest' events.
import { EventEmitter } from 'node:events';
import { ControlEvent, TikTokLiveConnection, WebcastEvent } from 'tiktok-live-connector';
import { explain } from './errors.js';

const MAX_NAME = 120;
const MAX_TEXT = 1000;

/** LinkLayerMessageType.LINKER_APPLY in TikTok's messages: a viewer asked to join the LIVE as a guest. */
const LINKER_APPLY = 3;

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

  function setStatus(next) {
    status = next;
    events.emit('status', status);
  }

  async function stop() {
    const current = connection;
    connection = null;
    if (current) {
      await current.disconnect().catch((error) => console.error('Pulse: disconnect failed', error));
    }
    setStatus({ state: 'idle' });
  }

  async function start(username) {
    await stop();
    const conn = new Connection(username, {
      signApiKey: eulerApiKey,
      processInitialData: false, // only comments written from now on
      webClientOptions: { timeout: { request: connectTimeoutMs } },
      wsClientOptions: { handshakeTimeout: connectTimeoutMs },
    });
    connection = conn;
    const mine = () => connection === conn;
    setStatus({ state: 'connecting', username });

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
      connection = null;
      setStatus({ state: 'ended', username, message: 'The connection to TikTok dropped. Press Start to reconnect.' });
    });
    conn.on(ControlEvent.ERROR, (error) => console.error('Pulse: connection error', error));

    try {
      await conn.connect();
      if (mine()) setStatus({ state: 'live', username });
    } catch (error) {
      console.error(`Pulse: could not connect to @${username}`, error);
      if (!mine()) return;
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
