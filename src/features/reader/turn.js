// Which open Pulse page reads. Every page hears the same LIVE, so only the one
// holding a browser-wide lock (the Web Locks API) speaks; the rest wait for it.

const LOCK = 'pulse:reader';

/**
 * onChange('mine' | 'other') says whether this page is the one that reads. The
 * first page open gets the turn, and the next in line gets it when that one closes.
 */
export function createTurn(locks, onChange) {
  let mine = false;
  let left = false;
  let release = null;
  let waiting = null;

  function request(options) {
    let held = false;
    const granted = (lock) => {
      if (left) return undefined;
      if (!lock) return wait(); // another page has it
      held = true;
      mine = true;
      onChange('mine');
      return new Promise((resolve) => {
        release = resolve;
      });
    };
    locks.request(LOCK, options, granted).catch((error) => {
      if (held) {
        // Another page took the turn over.
        mine = false;
        wait();
      } else if (error.name !== 'AbortError') {
        // Without locks a page reads, as it would on its own.
        console.warn('Pulse: could not tell whether another page is reading', error);
        onChange('mine');
      }
    });
  }

  function wait() {
    if (left) return;
    onChange('other');
    waiting = new AbortController();
    request({ signal: waiting.signal });
  }

  return {
    join: () => request({ ifAvailable: true }),
    /** Read in this page from now on; the one that was reading stops. */
    takeOver() {
      if (mine || left) return;
      waiting?.abort();
      request({ steal: true });
    },
    leave() {
      left = true;
      mine = false;
      waiting?.abort();
      release?.();
    },
  };
}
