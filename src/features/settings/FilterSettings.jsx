// Which comments are left unread.
import { LIMITS } from '../../shared/settings.js';
import { ChipList, SliderRow, ToggleRow } from '../../shared/ui/Fields.jsx';
import { Section } from '../../shared/ui/Layout.jsx';
import { Locked } from '../../shared/ui/Locked.jsx';

const chars = (v) => `${v} ${v === 1 ? 'character' : 'characters'}`;

export function FilterSettings({ settings, change, lock }) {
  return (
    <div className="space-y-4">
      <Section title="Skip">
        <ToggleRow
          label="Skip links"
          hint="Comments with a web address aren’t read"
          checked={settings.skipLinks}
          onChange={(skipLinks) => change({ skipLinks })}
        />
        <ToggleRow
          label="Skip emoji-only comments"
          checked={settings.skipEmojiOnly}
          onChange={(skipEmojiOnly) => change({ skipEmojiOnly })}
        />
        <SliderRow
          label="Shortest comment read"
          value={settings.minChars}
          {...LIMITS.minChars}
          format={chars}
          onChange={(minChars) => change({ minChars })}
        />
        <p className="pb-3 text-caption text-faint">
          @names are left out before reading, so a comment that only tags someone isn’t read.
        </p>
      </Section>
      <Section title="Busy chat">
        <SliderRow
          label="Longest comment read"
          value={settings.maxChars}
          {...LIMITS.maxChars}
          format={chars}
          onChange={(maxChars) => change({ maxChars })}
        />
        <SliderRow
          label="Comments waiting, at most"
          value={settings.maxQueue}
          {...LIMITS.maxQueue}
          onChange={(maxQueue) => change({ maxQueue })}
        />
        <p className="pb-3 text-caption text-faint">
          When more are waiting, the oldest are dropped so the newest get read.
        </p>
      </Section>
      <Section title="Blocked">
        <Locked {...lock}>
          <ChipList
            label="Blocked words"
            hint="A comment with any of these isn’t read. Press Enter to add."
            placeholder="Add a word or phrase"
            values={settings.blockedWords}
            onChange={(blockedWords) => change({ blockedWords })}
          />
          <ChipList
            label="Blocked names"
            hint="Names as they show in the chat."
            placeholder="Add a name"
            values={settings.blockedUsers}
            onChange={(blockedUsers) => change({ blockedUsers })}
          />
        </Locked>
      </Section>
    </div>
  );
}
