// Sounds for things that happen on the LIVE besides comments.
import { LIMITS } from '../../shared/settings.js';
import { Button } from '../../shared/ui/Button.jsx';
import { SliderRow, ToggleRow } from '../../shared/ui/Fields.jsx';
import { Section } from '../../shared/ui/Layout.jsx';
import { Locked } from '../../shared/ui/Locked.jsx';

const percent = (v) => `${Math.round(v * 100)}%`;

export function AlertSettings({ settings, change, onTest, lock }) {
  return (
    <div className="space-y-4">
      <Section title="Join requests">
        <Locked {...lock}>
          <ToggleRow
            label="Play a sound"
            hint="When someone asks to join your LIVE as a guest"
            checked={settings.joinSound}
            onChange={(joinSound) => change({ joinSound })}
          />
          <SliderRow
            label="Sound volume"
            value={settings.joinSoundVolume}
            {...LIMITS.joinSoundVolume}
            format={percent}
            onChange={(joinSoundVolume) => change({ joinSoundVolume })}
          />
          <div className="py-3">
            <Button label="Try it" icon="play" variant="primary" onClick={onTest} />
          </div>
        </Locked>
      </Section>
    </div>
  );
}
