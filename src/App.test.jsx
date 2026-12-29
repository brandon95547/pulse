// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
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
