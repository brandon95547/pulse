// Where the person types their @username and starts or stops listening.
import { useId } from 'react';
import { Button } from '../../shared/ui/Button.jsx';

const TONE = {
  idle: 'text-muted',
  connecting: 'text-muted',
  live: 'text-ok',
  reconnecting: 'text-warn',
  ended: 'text-warn',
  error: 'text-danger',
};

function message(status, offline, silent) {
  if (offline) return 'Can’t reach the app’s server. Is it still running?';
  if (status.message) return status.message;
  if (status.state === 'connecting') return `Connecting to @${status.username}…`;
  if (status.state === 'live') {
    if (silent) return `Connected to @${status.username}’s LIVE.`;
    return `Connected. New comments from @${status.username}’s LIVE are read aloud.`;
  }
  return 'Go LIVE on TikTok first, then type your username and press Start.';
}

export function ConnectCard({ status, offline, silent, username, onUsername, onStart, onStop }) {
  const id = useId();
  const busy = status.state === 'connecting';
  const on = busy || status.state === 'live' || status.state === 'reconnecting';
  const submit = (e) => {
    e.preventDefault();
    if (on) onStop();
    else if (username.trim()) onStart(username);
  };
  return (
    <form onSubmit={submit} className="animate-enter rounded-card border border-line bg-surface p-4 sm:p-5">
      <label htmlFor={id} className="mb-2 block font-semibold">
        TikTok username
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-base text-faint">@</span>
          <input
            id={id}
            type="text"
            value={username.replace(/^@/, '')}
            onChange={(e) => onUsername(e.target.value)}
            disabled={on}
            placeholder="yourname"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck="false"
            maxLength={100}
            className="h-12 w-full rounded-full border border-line bg-canvas pr-4 pl-9 text-base text-ink placeholder:text-faint focus:border-accent focus:outline-none disabled:opacity-60"
          />
        </div>
        <Button
          type="submit"
          size="lg"
          variant={on ? 'quiet' : 'primary'}
          icon={on ? 'stop' : 'play'}
          spinning={busy}
          label={busy ? 'Cancel' : on ? 'Stop' : 'Start'}
          disabled={!on && !username.trim()}
        />
      </div>
      <p className={`mt-3 text-caption ${offline ? 'text-danger' : TONE[status.state]}`} role="status">
        {message(status, offline, silent)}
      </p>
    </form>
  );
}
