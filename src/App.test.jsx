// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import App from './App.jsx';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('Stop silences the current comment and drops the waiting ones', async () => {
  const spoken = [];
  const cancel = vi.fn();
  vi.stubGlobal('speechSynthesis', {
    speak: (u) => u.text && spoken.push(u.text),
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
  const send = (type, data) => act(() => feed.listeners[type]({ data: JSON.stringify(data) }));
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
