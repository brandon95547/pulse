// Square's card field. Square's own script is loaded only when the form is shown, and
// the card number goes to Square, never to Pulse.
import { useEffect, useRef, useState } from 'react';
import { Button } from '../../shared/ui/Button.jsx';
import { call } from './api.js';

const SDK = {
  production: 'https://web.squarecdn.com/v1/square.js',
  sandbox: 'https://sandbox.web.squarecdn.com/v1/square.js',
};

function loadSquare(env) {
  if (window.Square) return Promise.resolve(window.Square);
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SDK[env] ?? SDK.production;
    script.onload = () => resolve(window.Square);
    script.onerror = () => {
      script.remove();
      reject(new Error('Square did not load'));
    };
    document.head.append(script);
  });
}

/** The card field in the app's colors; Square's default if it refuses them. */
async function createCard(payments) {
  const root = getComputedStyle(document.documentElement);
  const color = (name) => root.getPropertyValue(`--color-${name}`).trim();
  try {
    return await payments.card({
      style: {
        '.input-container': { borderRadius: '12px' },
        '.input-container.is-focus': { borderColor: color('accent') },
        '.input-container.is-error': { borderColor: color('danger') },
        input: { backgroundColor: color('canvas'), color: color('ink'), fontSize: '16px' },
        'input::placeholder': { color: color('faint') },
        '.message-text': { color: color('muted') },
        '.message-icon': { color: color('muted') },
      },
    });
  } catch (error) {
    console.warn('Pulse: Square refused the card colors', error);
    return payments.card();
  }
}

/** Saves the card to the Skylanex account, then calls onSaved(). */
export function CardForm({ square, submitLabel, onSaved }) {
  const box = useRef(null);
  const card = useRef(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let gone = false;
    let made = null;
    (async () => {
      try {
        const Square = await loadSquare(square.env);
        made = await createCard(Square.payments(square.appId, square.locationId));
        if (gone) return made.destroy();
        await made.attach(box.current);
        card.current = made;
        setReady(true);
      } catch (failure) {
        console.error('Pulse: the card form did not load', failure);
        if (!gone) setError('The card form didn’t load. Check your connection and reload the page.');
      }
    })();
    return () => {
      gone = true;
      card.current = null;
      made?.destroy().catch(() => {});
    };
  }, [square.appId, square.locationId, square.env]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await card.current.tokenize();
      if (result.status !== 'OK') throw new Error('Check the card details and try again.');
      await call('/api/billing/card', { sourceId: result.token });
      await onSaved();
    } catch (failure) {
      setError(failure.message);
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="space-y-2 py-3">
      {/* Square’s frame has a light color scheme; matching it keeps the browser from painting it white. */}
      <div ref={box} className="[color-scheme:light]" />
      {error && (
        <p className="text-caption text-danger" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" variant="primary" label={submitLabel} spinning={busy} disabled={!ready || busy} />
    </form>
  );
}
