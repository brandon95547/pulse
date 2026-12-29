// Decides whether a comment is read, and turns it into the sentence spoken.
// Pure functions, so every rule is tested without a browser.

const LINK = /\bhttps?:\/\/|\bwww\.|\b[a-z0-9-]+\.(com|net|org|io|gg|ly|me|co|tv|app|xyz|shop|link)\b/i;
const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\p{Emoji_Modifier}|\u{FE0F}|\u{200D}|\u{20E3}/gu;
const WORDY = /[\p{L}\p{N}]/u;

/** The reasons a comment is skipped, as the panel shows them. */
export const REASONS = Object.freeze({
  blockedUser: 'Blocked name',
  blockedWord: 'Blocked word',
  link: 'Link',
  emojiOnly: 'Emoji only',
  tooShort: 'Too short',
  repeat: 'Repeat',
  busy: 'Chat too busy',
  elsewhere: 'Another tab',
  paused: 'Paused',
});

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Text as a voice can read it: fancy Unicode letters (𝓡𝓸𝓭𝓰𝓮𝓻) become plain
 * ones, emoji go unless kept, and stretched words (sooooo, !!!!!) are shortened.
 */
export function speakable(text, { readEmoji = false } = {}) {
  let out = text.normalize('NFKC');
  if (!readEmoji) out = out.replace(EMOJI, ' ');
  return out
    .replace(/(\p{L})\1{2,}/gu, '$1$1')
    .replace(/([!?.,~*_-])\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Cut at a word boundary, at most `max` characters. */
export function truncate(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return (space > max / 2 ? cut.slice(0, space) : cut).trim();
}

function containsWord(text, word) {
  const w = word.trim();
  if (!w) return false;
  // A whole word, or a phrase, in any case.
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(w)}($|[^\\p{L}\\p{N}])`, 'iu').test(text);
}

/**
 * Review one comment against the settings.
 * Returns { skip: reason } or { spoken, name, text } ready for the voice.
 */
export function review({ user, text }, settings) {
  const name = speakable(user);
  const plainText = text.normalize('NFKC');

  const blocked = (u) => u.toLowerCase() === user.toLowerCase() || u.toLowerCase() === name.toLowerCase();
  if (settings.blockedUsers.some(blocked)) return { skip: REASONS.blockedUser };
  if (settings.blockedWords.some((w) => containsWord(plainText, w))) return { skip: REASONS.blockedWord };
  if (settings.skipLinks && LINK.test(plainText)) return { skip: REASONS.link };

  const said = speakable(text, settings);
  if (!WORDY.test(said) && (settings.skipEmojiOnly || !said)) return { skip: REASONS.emojiOnly };
  if (said.length < settings.minChars) return { skip: REASONS.tooShort };

  const body = truncate(said, settings.maxChars);
  const speaker = WORDY.test(name) ? name : 'Someone';
  return {
    name: speaker,
    text: body,
    spoken: settings.readNames ? `${speaker} says ${body}` : body,
  };
}
