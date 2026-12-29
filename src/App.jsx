// The page: the power switch, the LIVE connection, what's being read, and the settings.
import { useState } from 'react';
import { effectiveSettings } from './features/account/plan.js';
import { PlanSettings } from './features/account/PlanSettings.jsx';
import { useAccount } from './features/account/useAccount.js';
import { useJoinAlert } from './features/alerts/useJoinAlert.js';
import { ConnectCard } from './features/connect/ConnectCard.jsx';
import { useLiveFeed } from './features/connect/useLiveFeed.js';
import { ReaderView } from './features/reader/ReaderView.jsx';
import { useReader } from './features/reader/useReader.js';
import { useVoices } from './features/reader/useVoices.js';
import { AlertSettings } from './features/settings/AlertSettings.jsx';
import { FilterSettings } from './features/settings/FilterSettings.jsx';
import { VoiceSettings } from './features/settings/VoiceSettings.jsx';
import { HOSTED } from './shared/env.js';
import { useSettings } from './shared/settings.js';
import { Icon } from './shared/ui/Icon.jsx';
import { Tabs } from './shared/ui/Layout.jsx';
import { Switch } from './shared/ui/Switch.jsx';

const SETTING_TABS = [
  { id: 'voice', label: 'Voice', icon: 'volume' },
  { id: 'filters', label: 'Filters', icon: 'shield' },
  { id: 'alerts', label: 'Alerts', icon: 'bell' },
  ...(HOSTED ? [{ id: 'plan', label: 'Plan', icon: 'user' }] : []),
];

export default function App() {
  const [saved, change] = useSettings();
  const account = useAccount();
  const settings = effectiveSettings(saved, account.paid);
  const voices = useVoices();
  const reader = useReader(settings, voices);
  const joinAlert = useJoinAlert(settings, reader.elsewhere);
  const feed = useLiveFeed({ onComment: reader.add, onJoinRequest: joinAlert.onJoinRequest });
  const [tab, setTab] = useState('voice');
  // Still listening while a dropped connection is being brought back.
  const listening = ['live', 'reconnecting'].includes(feed.status.state);
  let readingLabel = settings.enabled ? 'Reading aloud' : 'Paused';
  if (settings.enabled && reader.blocked && listening) readingLabel = 'Sound off';

  if (settings.enabled && reader.elsewhere && listening) readingLabel = 'Reading in another tab';

  const lock = {
    locked: !account.paid,
    note: 'Part of the paid plan.',
    action: 'See the plan',
    onAction: () => setTab('plan'),
  };

  const start = (username) => {
    reader.unlock(); // this click lets the page speak from now on
    reader.takeOver(); // the page Start is pressed in is the one that reads
    reader.clear();
    feed.start(username);
  };

  const stop = async () => {
    reader.stop();
    await feed.stop();
    reader.stop(); // again, for comments that arrived while the server was stopping
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <header className="flex items-center gap-3 py-5">
        <div className="brand-mark grid size-11 shrink-0 place-items-center rounded-2xl text-white shadow-lg shadow-accent/25">
          <Icon name="volume" className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg leading-tight font-bold">Pulse</h1>
          <p className="text-caption text-muted">Reads your TikTok LIVE comments out loud</p>
        </div>
        <span className="hidden text-caption text-muted sm:block">{readingLabel}</span>
        <Switch
          large
          label="Read comments aloud"
          checked={settings.enabled}
          onChange={(enabled) => change({ enabled })}
        />
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <main className="space-y-4">
          <ConnectCard
            status={feed.status}
            offline={feed.offline}
            silent={reader.blocked || reader.elsewhere}
            username={settings.username}
            onUsername={(username) => change({ username })}
            onStart={start}
            onStop={stop}
          />
          <ReaderView
            state={reader.state}
            enabled={settings.enabled}
            blocked={reader.blocked}
            listening={listening}
            elsewhere={reader.elsewhere}
            onReadHere={reader.takeOver}
            onSkip={reader.skip}
            onClear={reader.clear}
          />
        </main>

        <aside className="space-y-4 lg:sticky lg:top-6" aria-label="Settings">
          <Tabs label="Settings" items={SETTING_TABS} value={tab} onChange={setTab} />
          <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {tab === 'voice' && (
              <VoiceSettings settings={settings} change={change} voices={voices} onTest={reader.test} lock={lock} />
            )}
            {tab === 'filters' && <FilterSettings settings={settings} change={change} lock={lock} />}
            {tab === 'alerts' && (
              <AlertSettings settings={settings} change={change} onTest={joinAlert.test} lock={lock} />
            )}
            {tab === 'plan' && <PlanSettings account={account} />}
          </div>
        </aside>
      </div>
    </div>
  );
}
