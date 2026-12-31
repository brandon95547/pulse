// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import App from './App.jsx';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Stands in for the browser's speech and the server's events. */
function fakeBrowser({ blocked = false } = {}) {
  const spoken = [];
  const cancel = vi.fn();
  const browser = { spoken, cancel, blocked };
  vi.stubGlobal('speechSynthesis', {
    speak: (u) => {
      // 'silent' is Safari on a phone: nothing is said and no event follows.
      if (browser.blocked === 'silent') return;
      if (browser.blocked) u.onerror?.({ error: 'not-allowed' });
      else if (u.text) spoken.push(u.text);
    },
    cancel,
    getVoices: () => [],
    addEventListener: () => {},
    removeEventListener: () => {},
  });
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      constructor(text) {
        this.text = text;
      }
    },
  );
  let feed;
  vi.stubGlobal(
    'EventSource',
    class {
      listeners = {};
      constructor() {
        feed = this;
      }
      addEventListener(type, listener) {
        this.listeners[type] = listener;
      }
      close() {}
    },
  );
  browser.send = (type, data) => act(() => feed.listeners[type]({ data: JSON.stringify(data) }));
  browser.sender = () => {
    const own = feed;
    return (type, data) => act(() => own.listeners[type]({ data: JSON.stringify(data) }));
  };
  return browser;
}

it('Stop silences the current comment and drops the waiting ones', async () => {
  const { spoken, cancel, send } = fakeBrowser();
  // A comment still on its way arrives while the server is stopping.
  vi.stubGlobal('fetch', async () => {
    send('comment', { user: 'Sam', text: 'late one' });
    return { ok: true };
  });

  render(<App />);
  send('status', { state: 'live', username: 'sam' });
  send('comment', { user: 'Sam', text: 'first one' });
  send('comment', { user: 'Sam', text: 'second one' });
  await act(async () => fireEvent.click(screen.getByRole('button', { name: /^stop/i })));

  expect(cancel).toHaveBeenCalled();
  expect(spoken).not.toContain('second one');
  expect(screen.queryByText('second one')).toBeNull();
  const after = spoken.length;
  await act(async () => {});
  expect(spoken).toHaveLength(after);
});

/** The browser's Web Locks, as far as Pulse uses them. */
function fakeLocks() {
  let holder = null;
  const queue = [];
  const aborted = () => new DOMException('aborted', 'AbortError');
  const grant = (entry) => {
    holder = entry;
    Promise.resolve(entry.callback({})).then(() => {
      if (holder !== entry) return;
      holder = null;
      entry.resolve();
      if (queue.length) grant(queue.shift());
    });
  };
  return {
    request: (name, { ifAvailable, steal, signal }, callback) =>
      new Promise((resolve, reject) => {
        const entry = { callback, resolve, reject };
        queueMicrotask(() => {
          if (steal) {
            holder?.reject(aborted());
            grant(entry);
          } else if (!holder) grant(entry);
          else if (ifAvailable) resolve(callback(null));
          else {
            queue.push(entry);
            signal.addEventListener('abort', () => {
              const at = queue.indexOf(entry);
              if (at >= 0) queue.splice(at, 1);
              reject(aborted());
            });
          }
        });
      }),
  };
}

it('only one of two open pages reads, and the other can take over', async () => {
  Object.defineProperty(navigator, 'locks', { configurable: true, value: fakeLocks() });
  const browser = fakeBrowser();
  const open = async () => {
    const view = render(<App />);
    await act(async () => {});
    const send = browser.sender();
    send('status', { state: 'live', username: 'sam' });
    return { view, send };
  };
  const first = await open();
  const second = await open();
  const comment = async (text) => {
    first.send('comment', { user: 'Sam', text });
    second.send('comment', { user: 'Sam', text });
    await act(async () => {});
  };
  const heard = (text) => browser.spoken.filter((s) => s.includes(text)).length;

  const chime = vi.spyOn(window.HTMLMediaElement.prototype, 'play').mockResolvedValue();
  first.send('joinRequest', { userId: '1' });
  second.send('joinRequest', { userId: '1' });
  expect(chime).toHaveBeenCalledTimes(1);
  chime.mockRestore();

  await comment('hello all');
  expect(heard('hello all')).toBe(1);
  expect(screen.getAllByText('Another tab is reading')).toHaveLength(1);

  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Read in this tab' })));
  await comment('after the switch');
  expect(heard('after the switch')).toBe(1);
  expect(within(second.view.container).queryByText('Another tab is reading')).toBeNull();
  expect(within(first.view.container).getByText('Another tab is reading')).toBeTruthy();

  second.view.unmount();
  await act(async () => {});
  expect(within(first.view.container).queryByText('Another tab is reading')).toBeNull();
  delete navigator.locks;
});

it.each([
  ['reports an error', true],
  ['says nothing', 'silent'],
])('asks for a click while the browser blocks speech and %s', async (_, blocked) => {
  Object.defineProperty(navigator, 'userActivation', { configurable: true, value: { hasBeenActive: false } });
  vi.useFakeTimers();
  const browser = fakeBrowser({ blocked });
  render(<App />);
  browser.send('status', { state: 'live', username: 'sam' });
  browser.send('comment', { user: 'Sam', text: 'first one' });

  await act(async () => vi.advanceTimersByTime(2000));

  const button = screen.getByRole('button', { name: 'Click to turn on the sound' });
  expect(screen.queryByText('Not read')).toBeNull();
  expect(screen.getByText('first one')).toBeTruthy();

  browser.blocked = false;
  await act(async () => fireEvent.click(button));
  expect(screen.queryByRole('button', { name: 'Click to turn on the sound' })).toBeNull();
  expect(browser.spoken.join()).toContain('first one');
  vi.useRealTimers();
  delete navigator.userActivation;
});

it('says whether comments of only emoji are read when Read emoji is on', () => {
  fakeBrowser();
  render(<App />);
  fireEvent.click(screen.getByRole('switch', { name: /Read emoji/ }));
  expect(screen.getByText(/turn off “Skip emoji-only comments” in Filters/)).toBeTruthy();
  fireEvent.click(screen.getByRole('tab', { name: /Filters/ }));
  fireEvent.click(screen.getByRole('switch', { name: /Skip emoji-only/ }));
  fireEvent.click(screen.getByRole('tab', { name: /Voice/ }));
  expect(screen.getByText(/including comments that are only emoji/)).toBeTruthy();
});

it('shows a dropped connection being brought back, with Stop still there', () => {
  const { send } = fakeBrowser();
  render(<App />);
  send('status', { state: 'reconnecting', username: 'sam', message: 'Reconnecting to @sam…' });

  expect(screen.getByText('Reconnecting to @sam…')).toBeTruthy();
  expect(screen.getByRole('button', { name: /^stop/i })).toBeTruthy();
  expect(screen.queryByText('Not connected yet')).toBeNull();
});

it('reads a comment without its @names, and skips one that only tags someone', async () => {
  const { spoken, send } = fakeBrowser();
  render(<App />);
  send('status', { state: 'live', username: 'sam' });
  send('comment', { user: 'Sam', text: '@alex hello there' });
  send('comment', { user: 'Sam', text: '@alex' });

  expect(spoken).toContain('hello there');
  expect(spoken.join()).not.toContain('alex');
  expect(screen.getByText('Mention only')).toBeTruthy();
});

it('reads a one-character answer, and shows the default of 1 character in Filters', () => {
  const { spoken, send } = fakeBrowser();
  render(<App />);
  send('status', { state: 'live', username: 'sam' });
  send('comment', { user: 'Sam', text: '7' });

  expect(spoken).toContain('7');
  fireEvent.click(screen.getByRole('tab', { name: /Filters/ }));
  expect(screen.getByText('1 character')).toBeTruthy();
});

it('reads a comment in another language with a voice for it', () => {
  const { send } = fakeBrowser();
  const voices = [
    { name: 'Samantha', voiceURI: 'Samantha', lang: 'en-US', localService: true, default: true },
    { name: 'Thomas', voiceURI: 'Thomas', lang: 'fr-FR', localService: true, default: false },
  ];
  const used = [];
  speechSynthesis.getVoices = () => voices;
  speechSynthesis.speak = (u) => {
    if (!u.text) return;
    used.push([u.text, u.voice?.name]);
    u.onend();
  };
  render(<App />);
  send('status', { state: 'live', username: 'sam' });
  send('comment', { user: 'Sam', text: 'sak pase zanmi' });
  send('comment', { user: 'Sam', text: 'how are you' });

  expect(used).toEqual([
    ['sak pase zanmi', 'Thomas'],
    ['how are you', undefined],
  ]);
});
