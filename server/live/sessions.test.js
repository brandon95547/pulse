import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSessionPool } from './sessions.js';

function fakeSession() {
  const listeners = [];
  return {
    started: [],
    stopped: 0,
    start(username) {
      this.started.push(username);
    },
    async stop() {
      this.stopped += 1;
    },
    status: () => ({ state: 'idle' }),
    on: (name, listener) => {
      listeners.push(listener);
      return () => {};
    },
    end: () => listeners.forEach((listener) => listener({ state: 'ended' })),
  };
}

function pool(options) {
  const made = [];
  const sessions = createSessionPool({
    createSession: () => {
      made.push(fakeSession());
      return made.at(-1);
    },
    ...options,
  });
  return { sessions, made };
}

describe('createSessionPool', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('gives each person their own connection', () => {
    const { sessions, made } = pool({ max: 5 });
    sessions.start('1', 'ann');
    sessions.start('2', 'bo');
    expect(made.map((s) => s.started)).toEqual([['ann'], ['bo']]);
  });

  it('turns a new person away when full, and lets them in once someone’s LIVE ends', () => {
    const { sessions, made } = pool({ max: 1 });
    expect(sessions.start('1', 'ann')).toBe(true);
    expect(sessions.start('2', 'bo')).toBe(false);
    expect(sessions.start('1', 'ann')).toBe(true);
    made[0].end();
    expect(sessions.start('2', 'bo')).toBe(true);
  });

  it('closes a LIVE once nobody has had the page open for a while', async () => {
    const { sessions, made } = pool({ max: 1, idleMs: 1000 });
    const leave = sessions.watch('1');
    sessions.start('1', 'ann');
    await vi.advanceTimersByTimeAsync(5000);
    expect(made[0].stopped).toBe(0);
    leave();
    await vi.advanceTimersByTimeAsync(1000);
    expect(made[0].stopped).toBe(1);
    expect(sessions.start('2', 'bo')).toBe(true);
  });

  it('keeps it through a page reload', async () => {
    const { sessions, made } = pool({ idleMs: 1000 });
    sessions.watch('1')();
    await vi.advanceTimersByTimeAsync(500);
    sessions.watch('1');
    await vi.advanceTimersByTimeAsync(5000);
    expect(made[0].stopped).toBe(0);
  });
});
