import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, sanitizeSettings } from './settings.js';

describe('sanitizeSettings', () => {
  it('fills in defaults', () => {
    expect(sanitizeSettings(undefined)).toEqual(DEFAULT_SETTINGS);
  });

  it('keeps numbers within their limits', () => {
    const s = sanitizeSettings({ rate: 9, volume: -1, maxQueue: 'lots' });
    expect(s.rate).toBe(2);
    expect(s.volume).toBe(0);
    expect(s.maxQueue).toBe(DEFAULT_SETTINGS.maxQueue);
  });

  it('cleans word lists', () => {
    const s = sanitizeSettings({ blockedWords: [' spam ', 'SPAM', '', 7, 'x'.repeat(90)] });
    expect(s.blockedWords).toEqual(['spam', 'x'.repeat(60)]);
  });

  it('keeps the join-request sound settings', () => {
    expect(sanitizeSettings({ joinSound: false, joinSoundVolume: 3 })).toMatchObject({
      joinSound: false,
      joinSoundVolume: 1,
    });
  });

  it('ignores values of the wrong kind', () => {
    expect(sanitizeSettings({ enabled: 'no', voiceName: 3 })).toMatchObject({ enabled: true, voiceName: '' });
  });
});
