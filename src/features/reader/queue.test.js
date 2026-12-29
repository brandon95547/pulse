import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../shared/settings.js';
import { REASONS } from './filters.js';
import { HISTORY_LIMIT, clearQueue, emptyState, finish, halt, receive as receiveAt, startNext } from './queue.js';

let n = 0;
const receive = (state, c, s) => receiveAt(state, c, s, { id: `c${++n}`, now: n });

const settings = { ...DEFAULT_SETTINGS, maxQueue: 3 };
const comment = (text, user = 'Sam') => ({ user, text });

describe('the reading line', () => {
  it('lines comments up and reads them in order', () => {
    let s = receive(emptyState(), comment('first one'), settings);
    s = receive(s, comment('second one'), settings);
    s = startNext(s);
    expect(s.current.text).toBe('first one');
    expect(s.current.status).toBe('speaking');
    expect(s.queue.map((i) => i.text)).toEqual(['second one']);
  });

  it('starts nothing while a comment is being read', () => {
    let s = startNext(receive(emptyState(), comment('first one'), settings));
    s = receive(s, comment('second one'), settings);
    expect(startNext(s)).toBe(s);
  });

  it('moves a finished comment into the history', () => {
    let s = startNext(receive(emptyState(), comment('first one'), settings));
    s = finish(s, s.current.id, 'spoken');
    expect(s.current).toBeNull();
    expect(s.history[0]).toMatchObject({ text: 'first one', status: 'spoken' });
  });

  it('ignores the end of a comment that is no longer the current one', () => {
    const s = startNext(receive(emptyState(), comment('first one'), settings));
    expect(finish(s, 'other', 'spoken')).toBe(s);
  });

  it('keeps skipped comments in the history with the reason', () => {
    const s = receive(emptyState(), comment('see www.spam.com'), settings);
    expect(s.queue).toHaveLength(0);
    expect(s.history[0]).toMatchObject({ status: 'filtered', reason: REASONS.link });
  });

  it('does not line up the same sentence twice', () => {
    let s = receive(emptyState(), comment('hello!'), settings);
    s = receive(s, comment('hello!'), settings);
    expect(s.queue).toHaveLength(1);
    expect(s.history[0].reason).toBe(REASONS.repeat);
  });

  it('drops the oldest waiting comments when the chat is busy', () => {
    let s = emptyState();
    for (const text of ['one', 'two', 'three', 'four', 'five']) s = receive(s, comment(text), settings);
    expect(s.queue.map((i) => i.text)).toEqual(['three', 'four', 'five']);
    expect(s.history.map((i) => i.reason)).toEqual([REASONS.busy, REASONS.busy]);
  });

  it('clears the line but not the history', () => {
    let s = receive(emptyState(), comment('see www.spam.com'), settings);
    s = clearQueue(receive(s, comment('hello'), settings));
    expect(s.queue).toHaveLength(0);
    expect(s.history).toHaveLength(1);
  });

  it('keeps comments that arrive while paused, unread', () => {
    const s = receive(emptyState(), comment('hello'), { ...settings, enabled: false });
    expect(s.queue).toHaveLength(0);
    expect(s.history[0].reason).toBe(REASONS.paused);
  });

  it('keeps a short history', () => {
    let s = emptyState();
    for (let i = 0; i < HISTORY_LIMIT + 10; i++) s = receive(s, comment(`link${i}.com`), settings);
    expect(s.history).toHaveLength(HISTORY_LIMIT);
  });
});

describe('stopping', () => {
  it('skips the comment being read and drops the waiting ones', () => {
    let s = startNext(receive(emptyState(), comment('first one'), settings));
    s = halt(receive(s, comment('second one'), settings));
    expect(s.current).toBeNull();
    expect(s.queue).toEqual([]);
    expect(s.history.map((i) => [i.text, i.status])).toEqual([['first one', 'skipped']]);
  });

  it('changes no history when nothing is being read', () => {
    expect(halt(emptyState())).toEqual(emptyState());
  });
});
