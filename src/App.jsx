// The page: the power switch, the LIVE connection, what's being read, and the settings.
import { useState } from 'react';
import { useJoinAlert } from './features/alerts/useJoinAlert.js';
import { ConnectCard } from './features/connect/ConnectCard.jsx';
import { useLiveFeed } from './features/connect/useLiveFeed.js';
import { ReaderView } from './features/reader/ReaderView.jsx';
import { useReader } from './features/reader/useReader.js';
import { useVoices } from './features/reader/useVoices.js';
import { AlertSettings } from './features/settings/AlertSettings.jsx';
import { FilterSettings } from './features/settings/FilterSettings.jsx';
import { VoiceSettings } from './features/settings/VoiceSettings.jsx';
import { useSettings } from './shared/settings.js';
import { Icon } from './shared/ui/Icon.jsx';
import { Tabs } from './shared/ui/Layout.jsx';
import { Switch } from './shared/ui/Switch.jsx';

const SETTING_TABS = [
  { id: 'voice', label: 'Voice', icon: 'volume' },
  { id: 'filters', label: 'Filters', icon: 'shield' },
  { id: 'alerts', label: 'Alerts', icon: 'bell' },
];

export default function App() {
  const [settings, change] = useSettings();
  const voices = useVoices();
  const reader = useReader(settings, voices);
  const joinAlert = useJoinAlert(settings);
  const feed = useLiveFeed({ onComment: reader.add, onJoinRequest: joinAlert.onJoinRequest });
  const [tab, setTab] = useState('voice');

  const start = (username) => {
    reader.unlock(); // this click lets the page speak from now on
    reader.clear();
    feed.start(username);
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
        <span className="hidden text-caption text-muted sm:block">{settings.enabled ? 'Reading aloud' : 'Paused'}</span>
        <Switch
          large
          label="Read comments aloud"
          checked={settings.enabled}
          onChange={(enabled) => change({ enabled })}
        />
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <main className="space-y-4">
          <ConnectCard
            status={feed.status}
            offline={feed.offline}
            username={settings.username}
            onUsername={(username) => change({ username })}
            onStart={start}
            onStop={feed.stop}
          />
          <ReaderView
            state={reader.state}
            enabled={settings.enabled}
            listening={feed.status.state === 'live'}
            onSkip={reader.skip}
            onClear={reader.clear}
          />
        </main>

        <aside className="space-y-4 lg:sticky lg:top-6" aria-label="Settings">
          <Tabs label="Settings" items={SETTING_TABS} value={tab} onChange={setTab} />
          <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {tab === 'voice' && (
              <VoiceSettings settings={settings} change={change} voices={voices} onTest={reader.test} />
            )}
            {tab === 'filters' && <FilterSettings settings={settings} change={change} />}
            {tab === 'alerts' && <AlertSettings settings={settings} change={change} onTest={joinAlert.test} />}
          </div>
        </aside>
      </div>
    </div>
  );
}
