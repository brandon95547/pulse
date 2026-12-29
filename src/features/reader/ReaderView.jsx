// The comment being read, the ones waiting, and the recent ones.
import { Button } from '../../shared/ui/Button.jsx';
import { EmptyCard, ListCard } from '../../shared/ui/Layout.jsx';

const TONES = ['bg-tone-1', 'bg-tone-2', 'bg-tone-3', 'bg-tone-4', 'bg-tone-5'];

const BADGES = {
  spoken: { label: 'Read', className: 'text-ok bg-ok/10' },
  skipped: { label: 'Skipped', className: 'text-muted bg-hover' },
  error: { label: 'Not read', className: 'text-warn bg-warn/10' },
};

function toneOf(name) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return TONES[hash % TONES.length];
}

function Avatar({ name, large = false }) {
  const letter =
    name
      .normalize('NFKC')
      .match(/[\p{L}\p{N}]/u)?.[0]
      ?.toUpperCase() ?? '?';
  return (
    <div
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full font-bold text-canvas ${large ? 'size-12 text-lg' : 'size-9'} ${toneOf(name)}`}
    >
      {letter}
    </div>
  );
}

function SoundBars() {
  return (
    <div className="flex h-4 items-end gap-0.5" aria-hidden="true">
      {[0, 150, 300, 450].map((delay) => (
        <span
          key={delay}
          className="block h-full w-1 origin-bottom animate-bar rounded-full bg-accent"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </div>
  );
}

function Row({ item, badge }) {
  return (
    <li className="flex gap-3 px-4 py-3">
      <Avatar name={item.name} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-medium">{item.name}</span>
          {badge && (
            <span className={`ml-auto shrink-0 rounded-full px-2 py-0.5 text-caption font-medium ${badge.className}`}>
              {badge.label}
            </span>
          )}
        </div>
        <p className={`break-words ${item.status === 'filtered' ? 'text-faint' : 'text-muted'}`}>{item.text}</p>
      </div>
    </li>
  );
}

function badgeOf(item) {
  return item.status === 'filtered' ? { label: item.reason, className: 'text-warn bg-warn/10' } : BADGES[item.status];
}

function NowReading({ current, enabled, blocked, listening, elsewhere, onReadHere, onSkip }) {
  if (!enabled) {
    return (
      <EmptyCard icon="power" title="Reading is paused">
        Turn on the switch at the top to read comments aloud again.
      </EmptyCard>
    );
  }
  if (elsewhere && listening) {
    return (
      <EmptyCard icon="volume" title="Another tab is reading">
        Only one Pulse tab reads at a time, so nothing is said twice.
        <span className="mt-3 block">
          <Button label="Read in this tab" icon="volume" variant="primary" onClick={onReadHere} />
        </span>
      </EmptyCard>
    );
  }
  // Any click on the page turns the sound on; the button gives people something to press.
  if (blocked && listening) {
    return (
      <div role="alert">
        <EmptyCard icon="volume" title="The sound is off">
          Your browser mutes a reloaded page until you click it. New comments wait until then.
          <span className="mt-3 block">
            <Button label="Click to turn on the sound" icon="volume" variant="primary" />
          </span>
        </EmptyCard>
      </div>
    );
  }
  if (!current) {
    return listening ? (
      <EmptyCard icon="message" title="Waiting for comments">
        New comments are read the moment they arrive.
      </EmptyCard>
    ) : (
      <EmptyCard icon="radio" title="Not connected yet">
        Type your TikTok username above and press Start. This tab can stay in the background while you stream.
      </EmptyCard>
    );
  }
  return (
    <div className="glow-card animate-enter rounded-card p-5 shadow-2xl shadow-accent/10" aria-live="polite">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-caption font-semibold tracking-wide text-accent uppercase">
          <SoundBars />
          Reading now
        </div>
        <Button label="Skip" icon="skip" size="sm" onClick={onSkip} />
      </div>
      <div className="flex gap-4">
        <Avatar name={current.name} large />
        <div className="min-w-0">
          <div className="truncate font-semibold">{current.name}</div>
          <p className="mt-1 text-lg leading-snug break-words">{current.text}</p>
        </div>
      </div>
    </div>
  );
}

export function ReaderView({ state, enabled, blocked, listening, elsewhere, onReadHere, onSkip, onClear }) {
  return (
    <div className="space-y-4">
      <NowReading
        current={state.current}
        enabled={enabled}
        blocked={blocked}
        listening={listening}
        elsewhere={elsewhere}
        onReadHere={onReadHere}
        onSkip={onSkip}
      />
      {state.queue.length > 0 && (
        <ListCard
          title="Up next"
          count={state.queue.length}
          action={<Button label="Clear" icon="trash" variant="ghost" size="sm" onClick={onClear} />}
        >
          {state.queue.map((item) => (
            <Row key={item.id} item={item} />
          ))}
        </ListCard>
      )}
      {state.history.length > 0 && (
        <ListCard title="Recent" count={state.history.length}>
          {state.history.map((item) => (
            <Row key={item.id} item={item} badge={badgeOf(item)} />
          ))}
        </ListCard>
      )}
    </div>
  );
}
