import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../shared/settings.js';
import { REASONS, review, speakable, truncate } from './filters.js';

const settings = (patch = {}) => ({ ...DEFAULT_SETTINGS, ...patch });
const say = (text, user = 'Sam', patch) => review({ user, text }, settings(patch));

describe('speakable', () => {
  it('turns fancy letters into plain ones', () => {
    expect(speakable('𝓡𝓸𝓭𝓰𝓮𝓻')).toBe('Rodger');
  });

  it('leaves emoji out unless asked to read them', () => {
    expect(speakable('so funny 😂😂')).toBe('so funny');
    expect(speakable('so funny 😂', { readEmoji: true })).toBe('so funny 😂');
  });

  it('shortens stretched words and punctuation', () => {
    expect(speakable('hiiiiiii!!!!!! sooooo good???')).toBe('hii! soo good?');
  });
});

describe('truncate', () => {
  it('cuts at a word boundary', () => {
    expect(truncate('one two three four', 12)).toBe('one two');
    expect(truncate('short', 12)).toBe('short');
  });
});

describe('review', () => {
  it('reads the comment alone, and says who wrote it only when asked', () => {
    expect(say('hello there').spoken).toBe('hello there');
    expect(say('hello there', 'Sam', { readNames: true }).spoken).toBe('Sam says hello there');
  });

  it('calls a name with no letters "Someone"', () => {
    expect(say('hello', '🔥🔥', { readNames: true }).spoken).toBe('Someone says hello');
  });

  it('skips links', () => {
    expect(say('go to https://spam.example now').skip).toBe(REASONS.link);
    expect(say('follow me at www.spam.net').skip).toBe(REASONS.link);
    expect(say('visit cheapcoins.shop').skip).toBe(REASONS.link);
    expect(say('visit cheapcoins.shop', 'Sam', { skipLinks: false }).skip).toBeUndefined();
  });

  it('knows country endings, and word-like endings that have a path', () => {
    for (const text of [
      'visit example.de',
      'EXAMPLE.FR!',
      'shop.example.co.uk has it',
      'linktr.ee/sam',
      't.me/sam',
      'discord.gg/abc123',
      'bit.ly/3xyz',
      'see example.co/sale',
    ]) {
      expect(say(text).skip, text).toBe(REASONS.link);
    }
  });

  it('reads two words that are only missing a space after the dot', () => {
    for (const text of [
      'hi.me too',
      'so.co ol',
      'ok.so what now',
      'nice.it was fun',
      'we are going.live tonight',
      'bien.très bien',
      'hello.there friend',
    ]) {
      expect(say(text).skip, text).toBeUndefined();
    }
  });

  it('does not take an ordinary sentence for a link', () => {
    expect(say('ok. so cool').skip).toBeUndefined();
  });

  it('skips emoji-only comments', () => {
    expect(say('😂😂😂').skip).toBe(REASONS.emojiOnly);
    expect(say('❤️', 'Sam', { readEmoji: true, skipEmojiOnly: false }).spoken).toBe('❤️');
  });

  it('skips comments shorter than the setting', () => {
    expect(say('k').skip).toBe(REASONS.tooShort);
    expect(say('ok').skip).toBeUndefined();
  });

  it('skips blocked words as whole words, in any case', () => {
    const blocked = { blockedWords: ['spam', 'buy now'] };
    expect(say('this is SPAM', 'Sam', blocked).skip).toBe(REASONS.blockedWord);
    expect(say('please Buy Now!', 'Sam', blocked).skip).toBe(REASONS.blockedWord);
    expect(say('spammer here', 'Sam', blocked).skip).toBeUndefined();
  });

  it('skips blocked names, as shown or as plain letters', () => {
    expect(say('hi', 'Troll', { blockedUsers: ['troll'] }).skip).toBe(REASONS.blockedUser);
    expect(say('hi', '𝓡𝓸𝓭𝓰𝓮𝓻', { blockedUsers: ['Rodger'] }).skip).toBe(REASONS.blockedUser);
  });

  it('cuts long comments', () => {
    const long = 'word '.repeat(100);
    expect(say(long, 'Sam', { readNames: false, maxChars: 40 }).spoken.length).toBeLessThanOrEqual(40);
  });
});
