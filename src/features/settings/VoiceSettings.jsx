// Which voice reads, how fast, how high, how loud, and what it says.
import { useMemo, useState } from 'react';
import { LIMITS } from '../../shared/settings.js';
import { Button } from '../../shared/ui/Button.jsx';
import { SelectRow, SliderRow, ToggleRow } from '../../shared/ui/Fields.jsx';
import { Section } from '../../shared/ui/Layout.jsx';
import { Locked } from '../../shared/ui/Locked.jsx';

const SAMPLE = 'Hey! Love the stream, greetings from Ohio.';
const languageNames = new Intl.DisplayNames(['en'], { type: 'language' });
const times = (v) => `${v.toFixed(2)}×`;
const percent = (v) => `${Math.round(v * 100)}%`;

// Says what happens to emoji-only comments, which the Filters tab can still skip.
function emojiHint({ readEmoji, skipEmojiOnly }) {
  if (!readEmoji) return 'Off: emoji are left out, so 😂 isn’t read as “face with tears of joy”';
  if (!skipEmojiOnly) return 'On: emoji are read, including comments that are only emoji';
  return 'On: emoji are read inside messages. To hear emoji-only comments too, turn off “Skip emoji-only comments” in Filters';
}

function languageOf(lang) {
  try {
    return lang ? languageNames.of(lang) : 'Other';
  } catch {
    return lang;
  }
}

/** Voices grouped by language, the person's own language first. */
function groupVoices(voices) {
  const mine = navigator.language.split('-')[0];
  const groups = new Map();
  for (const v of voices) {
    const key = languageOf(v.lang);
    if (!groups.has(key)) groups.set(key, { first: v.lang.startsWith(mine), voices: [] });
    groups.get(key).voices.push(v);
  }
  return [...groups.entries()]
    .sort(([a, ga], [b, gb]) => Number(gb.first) - Number(ga.first) || a.localeCompare(b))
    .map(([lang, g]) => [lang, g.voices.sort((a, b) => a.name.localeCompare(b.name))]);
}

export function VoiceSettings({ settings, change, voices, onTest, lock }) {
  const [sample, setSample] = useState(SAMPLE);
  const groups = useMemo(() => groupVoices(voices), [voices]);
  const play = () => onTest(sample.trim() || SAMPLE);
  return (
    <div className="space-y-4">
      <Section title="Voice">
        <Locked {...lock}>
          <SelectRow label="Voice" value={settings.voiceName} onChange={(voiceName) => change({ voiceName })}>
            <option value="">Browser’s default voice</option>
            {groups.map(([lang, list]) => (
              <optgroup key={lang} label={lang}>
                {list.map((v) => (
                  <option key={v.voiceURI} value={v.name}>
                    {v.localService ? v.name : `${v.name} (online)`}
                  </option>
                ))}
              </optgroup>
            ))}
          </SelectRow>
          <SliderRow
            label="Speed"
            value={settings.rate}
            {...LIMITS.rate}
            format={times}
            onChange={(rate) => change({ rate })}
          />
          <SliderRow
            label="Pitch"
            value={settings.pitch}
            {...LIMITS.pitch}
            format={times}
            onChange={(pitch) => change({ pitch })}
          />
        </Locked>
        <ToggleRow
          label="Match the comment’s language"
          hint="Another language gets its own voice, if this computer has one. Haitian Creole gets a French voice"
          checked={settings.matchLanguage}
          onChange={(matchLanguage) => change({ matchLanguage })}
        />
        <SliderRow
          label="Volume"
          value={settings.volume}
          {...LIMITS.volume}
          format={percent}
          onChange={(volume) => change({ volume })}
        />
        <div className="flex gap-2 py-3">
          <input
            type="text"
            value={sample}
            maxLength={300}
            aria-label="Sample sentence"
            onChange={(e) => setSample(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && play()}
            className="h-10 min-w-0 flex-1 rounded-full border border-line bg-canvas px-4 text-ink focus:border-accent focus:outline-none"
          />
          <Button label="Try it" icon="play" variant="primary" onClick={play} />
        </div>
      </Section>
      <Section title="What it says">
        <ToggleRow
          label="Say who wrote it"
          hint="“Sam says hello” instead of “hello”"
          checked={settings.readNames}
          onChange={(readNames) => change({ readNames })}
        />
        <ToggleRow
          label="Read emoji"
          hint={emojiHint(settings)}
          checked={settings.readEmoji}
          onChange={(readEmoji) => change({ readEmoji })}
        />
      </Section>
    </div>
  );
}
