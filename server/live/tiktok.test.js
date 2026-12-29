import { EventEmitter } from 'node:events';
import { ControlEvent, InvalidResponseCompositeError, UserOfflineError, WebcastEvent } from 'tiktok-live-connector';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { commentOf, createLiveSession, joinRequestOf } from './tiktok.js';

/** Stands in for TikTokLiveConnection, so no test talks to TikTok. */
function fakeConnection({ fail } = {}) {
  const made = [];
  class FakeConnection extends EventEmitter {
    constructor(username, options) {
      super();
      Object.assign(this, { username, options, disconnect: vi.fn(async () => {}) });
      made.push(this);
    }
    async connect() {
      if (fail) throw fail;
    }
  }
  return { Connection: FakeConnection, made };
}

function sessionWith(fake) {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const session = createLiveSession({ connectTimeoutMs: 1000, Connection: fake.Connection });
  const seen = { status: [], comment: [], joinRequest: [] };
  session.on('status', (s) => seen.status.push(s));
  session.on('comment', (c) => seen.comment.push(c));
  session.on('joinRequest', (r) => seen.joinRequest.push(r));
  return { session, seen };
}

describe('commentOf', () => {
  it('reads a chat event as TikTok sent it on 2026-11-12', () => {
    const event = { user: { nickname: 'RRika🌻👑', displayId: 'rrika' }, content: 'oh I’ll have to try the hot honey' };
    expect(commentOf(event)).toEqual({ user: 'RRika🌻👑', text: 'oh I’ll have to try the hot honey' });
  });

  it('uses the chat name, then the username', () => {
    expect(commentOf({ user: { nickname: 'Sam', displayId: 'sam1' }, content: ' hi ' })).toEqual({
      user: 'Sam',
      text: 'hi',
    });
    expect(commentOf({ user: { displayId: 'sam1' }, content: 'hi' })).toEqual({ user: 'sam1', text: 'hi' });
  });

  it('ignores events without a name or text', () => {
    expect(commentOf({ user: {}, content: 'hi' })).toBeNull();
    expect(commentOf({ user: { nickname: 'Sam' }, content: '' })).toBeNull();
    expect(commentOf(undefined)).toBeNull();
  });
});

describe('joinRequestOf', () => {
  it('reads a request to join (LINKER_APPLY)', () => {
    const event = { messageType: 3, applyContent: { applier: { userId: '7123', roomId: '9' } } };
    expect(joinRequestOf(event)).toEqual({ userId: '7123' });
  });

  it('ignores other guest-panel messages', () => {
    expect(joinRequestOf({ messageType: 7 })).toBeNull(); // the request was withdrawn
    expect(joinRequestOf({ messageType: 4 })).toBeNull(); // the host accepted
    expect(joinRequestOf(undefined)).toBeNull();
  });
});

describe('createLiveSession', () => {
  it('connects, passes on comments, and reports the LIVE ending', async () => {
    const fake = fakeConnection();
    const { session, seen } = sessionWith(fake);
    await session.start('yourname');
    const [conn] = fake.made;
    expect(conn.options.processInitialData).toBe(false);
    expect(seen.status.map((s) => s.state)).toEqual(['idle', 'connecting', 'live']);

    conn.emit(WebcastEvent.CHAT, { user: { nickname: 'Sam' }, content: 'hello' });
    expect(seen.comment).toEqual([{ user: 'Sam', text: 'hello' }]);

    vi.spyOn(console, 'log').mockImplementation(() => {});
    conn.emit(WebcastEvent.LINK_LAYER, { messageType: 3, applyContent: { applier: { userId: '7123' } } });
    conn.emit(WebcastEvent.LINK_LAYER, { messageType: 11 });
    expect(seen.joinRequest).toEqual([{ userId: '7123' }]);

    conn.emit(WebcastEvent.STREAM_END, {});
    expect(session.status()).toMatchObject({ state: 'ended', username: 'yourname' });
  });

  it('explains a failed connection in a plain sentence', async () => {
    const fake = fakeConnection({ fail: new UserOfflineError('offline') });
    const { session } = sessionWith(fake);
    await session.start('yourname');
    expect(session.status()).toEqual({
      state: 'error',
      username: 'yourname',
      message: '@yourname isn’t LIVE right now. Start your LIVE, then press Start again.',
    });
  });

  it('says when no account has that name', async () => {
    const fail = new InvalidResponseCompositeError(
      { requestErrs: [new Error('blocked'), new Error('API Error 19881007 (user_not_found)')] },
      'Failed to retrieve Room ID from all sources.',
    );
    const { session } = sessionWith(fakeConnection({ fail }));
    await session.start('yourname');
    expect(session.status().message).toBe(
      'No TikTok account is named @yourname. Check the spelling, then press Start again.',
    );
  });

  it('asks to try again when the failure is something else', async () => {
    const fail = new InvalidResponseCompositeError({ requestErrs: [new Error('blocked')] }, 'Failed');
    const { session } = sessionWith(fakeConnection({ fail }));
    await session.start('yourname');
    expect(session.status().message).toBe('Couldn’t connect to @yourname’s LIVE. Try again in a moment.');
  });

  it('drops the old connection when a new one starts', async () => {
    const fake = fakeConnection();
    const { session, seen } = sessionWith(fake);
    await session.start('first');
    await session.start('second');
    const [first] = fake.made;
    expect(first.disconnect).toHaveBeenCalled();
    first.emit(WebcastEvent.CHAT, { user: { nickname: 'Old' }, content: 'stale' });
    first.emit(ControlEvent.DISCONNECTED, {});
    expect(seen.comment).toEqual([]);
    expect(session.status()).toMatchObject({ state: 'live', username: 'second' });
  });

  it('stops', async () => {
    const fake = fakeConnection();
    const { session } = sessionWith(fake);
    await session.start('yourname');
    await session.stop();
    expect(fake.made[0].disconnect).toHaveBeenCalled();
    expect(session.status()).toEqual({ state: 'idle' });
  });
});

describe('reconnecting after a drop', () => {
  afterEach(() => vi.useRealTimers());

  /** A live session on a fake clock; `net.fail` makes the next tries fail. */
  async function live() {
    vi.useFakeTimers();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const net = { fail: null, hang: null };
    const made = [];
    class Connection extends EventEmitter {
      constructor() {
        super();
        this.disconnect = vi.fn(async () => {});
        made.push(this);
      }
      async connect() {
        if (net.hang) await net.hang;
        if (net.fail) throw net.fail;
      }
    }
    const { session, seen } = sessionWith({ Connection });
    await session.start('yourname');
    const drop = () => made.at(-1).emit(ControlEvent.DISCONNECTED, {});
    return { session, seen, made, net, drop };
  }

  it('gets the LIVE back by itself and passes on comments again', async () => {
    const { session, seen, made, drop } = await live();
    drop();
    expect(session.status()).toEqual({
      state: 'reconnecting',
      username: 'yourname',
      message: 'The connection to TikTok dropped. Reconnecting to @yourname…',
    });
    await vi.advanceTimersByTimeAsync(2000);
    expect(made).toHaveLength(2);
    expect(session.status()).toEqual({ state: 'live', username: 'yourname' });
    made[1].emit(WebcastEvent.CHAT, { user: { nickname: 'Sam' }, content: 'back' });
    expect(seen.comment).toEqual([{ user: 'Sam', text: 'back' }]);
  });

  it.each([
    [new Error('no network'), 'The connection to TikTok dropped and didn’t come back. Press Start to reconnect.'],
    [new UserOfflineError('offline'), '@yourname’s LIVE has ended.'],
  ])('gives up after about four minutes (%s)', async (fail, message) => {
    const { session, made, net, drop } = await live();
    net.fail = fail;
    drop();
    await vi.advanceTimersByTimeAsync(3 * 60000);
    expect(session.status().state).toBe('reconnecting');
    await vi.advanceTimersByTimeAsync(2 * 60000);
    expect(session.status()).toEqual({ state: 'ended', username: 'yourname', message });
    expect(made).toHaveLength(9);
    await vi.advanceTimersByTimeAsync(10 * 60000);
    expect(made).toHaveLength(9);
  });

  it('waits longer each time while it keeps dropping, and starts over after a steady minute', async () => {
    const { made, drop } = await live();
    drop();
    await vi.advanceTimersByTimeAsync(2000);
    drop();
    await vi.advanceTimersByTimeAsync(2000);
    expect(made).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(3000);
    expect(made).toHaveLength(3);

    await vi.advanceTimersByTimeAsync(60000);
    drop();
    await vi.advanceTimersByTimeAsync(2000);
    expect(made).toHaveLength(4);
  });

  it('stops trying when Stop is pressed', async () => {
    const { session, made, drop } = await live();
    drop();
    await session.stop();
    await vi.advanceTimersByTimeAsync(10 * 60000);
    expect(made).toHaveLength(1);
    expect(session.status()).toEqual({ state: 'idle' });
  });

  it('closes a try that only succeeds after Stop', async () => {
    const { session, made, net, drop } = await live();
    let answer;
    net.hang = new Promise((resolve) => (answer = resolve));
    drop();
    await vi.advanceTimersByTimeAsync(2000);
    await session.stop();
    made[1].disconnect.mockClear();
    answer();
    await vi.advanceTimersByTimeAsync(0);
    expect(made[1].disconnect).toHaveBeenCalled();
    expect(session.status()).toEqual({ state: 'idle' });
  });
});
