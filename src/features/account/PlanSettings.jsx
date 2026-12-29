// The Plan tab: the signed-in account, and the one place to subscribe, pay or cancel.
import { useState } from 'react';
import { Button } from '../../shared/ui/Button.jsx';
import { Section } from '../../shared/ui/Layout.jsx';
import { call, LOGIN_URL } from './api.js';
import { CardForm } from './CardForm.jsx';
import { PAID_FEATURES } from './plan.js';

const dollars = (cents) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
const day = (ymd) =>
  new Date(`${ymd}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

export function PlanSettings({ account }) {
  const { loading, error, user, plan, refresh } = account;
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const [newCard, setNewCard] = useState(false);
  const [confirming, setConfirming] = useState(false);

  if (loading) {
    return (
      <p className="text-muted" role="status">
        Loading your plan…
      </p>
    );
  }
  if (!plan) {
    return (
      <div className="space-y-3">
        <p className="text-danger" role="alert">
          {error}
        </p>
        <Button label="Try again" onClick={refresh} />
      </div>
    );
  }

  const run = async (action) => {
    setBusy(true);
    setFailure('');
    try {
      await action();
    } catch (problem) {
      setFailure(problem.message);
    }
    await refresh();
    setBusy(false);
  };
  const subscribe = () => run(() => call('/api/pulse/subscribe', {}));
  const cancel = () =>
    run(async () => {
      await call('/api/pulse/cancel', {});
      setConfirming(false);
    });
  const signOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.assign(LOGIN_URL);
  };

  const price = `${dollars(plan.priceCents)} a month`;
  const renewing = plan.status === 'ACTIVE' || plan.status === 'PENDING';
  const pastDue = plan.status === 'DELINQUENT';
  const cardName = plan.card ? `${plan.card.brand || 'Card'} ending ${plan.card.last4}` : '';
  const canPay = Boolean(plan.square);
  // A card is asked for when there is none, or when they want another.
  const showCardForm = canPay && (newCard || (!plan.card && !plan.paid));

  return (
    <div className="space-y-4">
      <Section title="Your plan">
        <div className="py-3">
          <div className="font-medium">{plan.paid ? `Pulse, ${price}` : 'Free'}</div>
          <p className="text-caption text-muted">
            {renewing && plan.until && `Renews ${day(plan.until)}.`}
            {plan.status === 'CANCELED' && plan.paid && `Canceled. It works until ${day(plan.until)}.`}
            {pastDue && 'The last payment didn’t go through. Add a new card to keep the paid features.'}
            {!plan.paid && !pastDue && 'Reads your comments with your computer’s own voice.'}
          </p>
        </div>
        {!plan.paid && (
          <div className="py-3">
            <p className="mb-1 font-medium">The paid plan adds</p>
            <ul className="list-disc space-y-1 pl-5 text-muted">
              {PAID_FEATURES.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </div>
        )}
        {failure && (
          <p className="py-3 text-caption text-danger" role="alert">
            {failure}
          </p>
        )}
        {!renewing && !pastDue && (
          <div className="py-3">
            {plan.card && !newCard && (
              <>
                <p className="mb-2 text-caption text-muted">Paid with your {cardName}.</p>
                <Button
                  variant="primary"
                  label={`Subscribe for ${price}`}
                  spinning={busy}
                  disabled={busy || !canPay}
                  onClick={subscribe}
                />
              </>
            )}
            <p className="mt-2 text-caption text-faint">
              {canPay ? `${price}, until you cancel. ` : 'Pulse can’t be bought just yet. '}
              <a className="underline" href="/terms/" target="_blank" rel="noreferrer">
                Terms
              </a>
            </p>
          </div>
        )}
        {showCardForm && (
          <CardForm
            square={plan.square}
            submitLabel={renewing || pastDue ? 'Save card' : `Subscribe for ${price}`}
            onSaved={async () => {
              setNewCard(false);
              if (renewing || pastDue) await refresh();
              else await subscribe();
            }}
          />
        )}
        {plan.card && canPay && !newCard && (
          <div className="flex items-center justify-between gap-3 py-3">
            <span className="min-w-0 text-muted">{cardName}</span>
            <Button size="sm" variant="ghost" label="Change card" onClick={() => setNewCard(true)} />
          </div>
        )}
        {(renewing || pastDue) && (
          <div className="flex flex-wrap items-center gap-2 py-3">
            {confirming ? (
              <>
                <p className="w-full text-caption text-muted">Cancel your subscription? It won’t renew again.</p>
                <Button label="Yes, cancel" spinning={busy} disabled={busy} onClick={cancel} />
                <Button variant="ghost" label="Keep it" onClick={() => setConfirming(false)} />
              </>
            ) : (
              <Button variant="ghost" label="Cancel subscription" onClick={() => setConfirming(true)} />
            )}
          </div>
        )}
      </Section>
      <Section title="Account">
        <div className="flex items-center justify-between gap-3 py-3">
          <span className="min-w-0 truncate text-muted">{user?.email}</span>
          <Button size="sm" label="Sign out" onClick={signOut} />
        </div>
      </Section>
    </div>
  );
}
