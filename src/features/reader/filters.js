// Decides whether a comment is read, and turns it into the sentence spoken.
// Pure functions, so every rule is tested without a browser.

import { detectLanguage } from './language.js';

// A bare name with one of these endings is a link: the common generic endings and
// the country codes that aren't also words people type.
const ENDINGS = `
  com net org info biz xyz app shop link icu vip
  ac ae af ag ai al ao aq ar au aw ax az ba bb bd bg bh bi bj bm bn br bs bt bw by bz ca cc
  cd cf cg ch ci ck cl cm cn cr cv cw cx cy cz de dj dk dm dz ec ee eg es et eu fi fj fk fm
  fo fr gb gd ge gh gi gl gn gp gq gr gt gu gw gy hk hn hr ht hu ie il io iq ir je jm jo jp
  ke kg kh kn kp kr kw ky kz lb lc li lk lr ls lt lu lv ly mc md mg mh mk ml mn mo mp mq mt
  mv mw mx mz nc nf ng ni nl np nr nu nz pe pf pg ph pk pl pn pr ps pt pw py qa ro rs ru rw
  sa sb sc sd se sg si sk sl sn sr ss sv sx sy sz tc td tf tg th tj tk tl tn tr tt tv tw tz
  ua ug uk uy uz va vc ve vg vi vn vu wf ws yt za zm zw
`;
// These are everyday words too ("hi.me too", "so.co ol"), so a comment only holds
// a link when a path follows: t.me/name.
const WORD_ENDINGS = `
  ad am an as at be bf cu do er ga gf gg gm gs hm id im in is it ki la ma me mm mr ms mu my
  na ne no om pa pm re sh so st to us ye
  art blog club co dev fun live news online page pro site space store tech top world website
`;
const oneOf = (list) => `(?:${list.trim().split(/\s+/).join('|')})`;
const LINK = new RegExp(
  `\\bhttps?://|\\bwww\\.|\\b[a-z0-9-]+\\.(?:${oneOf(ENDINGS)}(?![\\p{L}\\p{N}])|${oneOf(WORD_ENDINGS)}/\\S)`,
  'iu',
);
const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\p{Emoji_Modifier}|\u{FE0F}|\u{200D}|\u{20E3}/gu;
const ANY_EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
const WORDY = /[\p{L}\p{N}]/u;
// A tagged name, like @sam or @sam.smith_1. An email's @ follows letters, so it
// isn't a tag and stays.
const MENTION = /(^|[^\p{L}\p{N}_.])@[\p{L}\p{N}_]+(?:\.[\p{L}\p{N}_]+)*/gu;

// “Sam says hello”, in the comment's own language, so its voice can say it.
const SAYS = { ht: 'di', es: 'dice', fr: 'dit', pt: 'diz', it: 'dice', de: 'sagt', nl: 'zegt' };

/** The reasons a comment is skipped, as the panel shows them. */
export const REASONS = Object.freeze({
  blockedUser: 'Blocked name',
  blockedWord: 'Blocked word',
  link: 'Link',
  emojiOnly: 'Emoji only',
  mentionOnly: 'Mention only',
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

/**
 * Take @names out of a comment, along with the stray spaces and punctuation
 * they leave behind. Returns the cleaned text and whether any name was tagged.
 */
export function stripMentions(text) {
  let tagged = false;
  let out = text;
  for (;;) {
    // Again while the text changes, so "@a@b" is caught once "@a" is gone.
    const next = out.replace(MENTION, (_, before) => {
      tagged = true;
      return before;
    });
    if (next === out) break;
    out = next;
  }
  if (!tagged) return { text, tagged };
  return {
    text: out
      .replace(/\s+([,.;:!?])/gu, '$1')
      .replace(/^[\s,.;:!?~*_-]+/u, '')
      .replace(/\s+/g, ' ')
      .trim(),
    tagged,
  };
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
 * Returns { skip: reason } or { spoken, name, text, lang } ready for the voice.
 */
export function review({ user, text }, settings) {
  const name = speakable(user);
  const plainText = text.normalize('NFKC');

  const blocked = (u) => u.toLowerCase() === user.toLowerCase() || u.toLowerCase() === name.toLowerCase();
  if (settings.blockedUsers.some(blocked)) return { skip: REASONS.blockedUser };
  if (settings.blockedWords.some((w) => containsWord(plainText, w))) return { skip: REASONS.blockedWord };
  if (settings.skipLinks && LINK.test(plainText)) return { skip: REASONS.link };

  const untagged = stripMentions(plainText);
  if (untagged.tagged && !WORDY.test(untagged.text) && !ANY_EMOJI.test(untagged.text)) {
    return { skip: REASONS.mentionOnly };
  }

  const said = speakable(untagged.text, settings);
  if (!WORDY.test(said) && (settings.skipEmojiOnly || !said)) return { skip: REASONS.emojiOnly };
  if (said.length < settings.minChars) return { skip: REASONS.tooShort };

  const body = truncate(said, settings.maxChars);
  const speaker = WORDY.test(name) ? name : 'Someone';
  const lang = settings.matchLanguage ? detectLanguage(body) : null;
  // A language without its own word for "says" gets a pause instead of an English one.
  const says = !lang || lang === 'en' ? ' says' : SAYS[lang] ? ` ${SAYS[lang]}` : ':';
  return {
    name: speaker,
    text: body,
    lang,
    spoken: settings.readNames ? `${speaker}${says} ${body}` : body,
  };
}
