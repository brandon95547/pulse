// What is being read, what waits, and what was read or skipped.
// Each function takes the state and returns a new one, for React's useReducer.

import { REASONS, review } from './filters.js';

export const HISTORY_LIMIT = 40;

export function emptyState() {
  return { current: null, queue: [], history: [] };
}

/** @typedef {{ id: string, name: string, text: string, spoken?: string, lang?: string, at: number, status: string, reason?: string }} Item */

function remember(state, item) {
  return { ...state, history: [item, ...state.history].slice(0, HISTORY_LIMIT) };
}

/** A new comment arrives: it waits in line, or goes to the history with why it was skipped. */
export function receive(state, comment, settings, { id, now, elsewhere = false }) {
  if (!settings.enabled || elsewhere) {
    return remember(state, {
      id,
      name: comment.user,
      text: comment.text,
      at: now,
      status: 'filtered',
      reason: elsewhere ? REASONS.elsewhere : REASONS.paused,
    });
  }
  const verdict = review(comment, settings);
  if (verdict.skip) {
    return remember(state, {
      id,
      name: comment.user,
      text: comment.text,
      at: now,
      status: 'filtered',
      reason: verdict.skip,
    });
  }
  const item = {
    id,
    name: verdict.name,
    text: verdict.text,
    spoken: verdict.spoken,
    lang: verdict.lang,
    at: now,
    status: 'queued',
  };

  const waiting = [state.current, ...state.queue].filter(Boolean);
  if (waiting.some((w) => w.spoken === item.spoken)) {
    return remember(state, { ...item, status: 'filtered', reason: REASONS.repeat });
  }

  let next = { ...state, queue: [...state.queue, item] };
  // In a busy chat the newest comments are the ones worth reading.
  while (next.queue.length > settings.maxQueue) {
    const [dropped, ...rest] = next.queue;
    next = remember({ ...next, queue: rest }, { ...dropped, status: 'filtered', reason: REASONS.busy });
  }
  return next;
}

/** Take the next comment to read, if nothing is being read now. */
export function startNext(state) {
  if (state.current || state.queue.length === 0) return state;
  const [first, ...rest] = state.queue;
  return { ...state, current: { ...first, status: 'speaking' }, queue: rest };
}

/** The comment `id` finished: 'spoken', 'skipped' or 'error'. */
export function finish(state, id, status) {
  if (!state.current || state.current.id !== id) return state;
  return remember({ ...state, current: null }, { ...state.current, status });
}

/** The comment `id` couldn't be said yet: it goes back to the front of the line. */
export function hold(state, id) {
  if (!state.current || state.current.id !== id) return state;
  return { ...state, current: null, queue: [{ ...state.current, status: 'queued' }, ...state.queue] };
}

/** Drop every waiting comment; the one being read is left to the caller. */
export function clearQueue(state) {
  return { ...state, queue: [] };
}

/** Stop reading: the comment being read is skipped, and every waiting one is dropped. */
export function halt(state) {
  return clearQueue(finish(state, state.current?.id, 'skipped'));
}
