import { describe, expect, it } from 'vitest';
import { sanitizeSettings } from '../../shared/settings.js';
import { effectiveSettings } from './plan.js';

const chosen = sanitizeSettings({ voiceName: 'Samantha', rate: 1.5, volume: 0.5, blockedWords: ['spam'] });

describe('effectiveSettings', () => {
  it('leaves a paid account’s choices alone', () => {
    expect(effectiveSettings(chosen, true)).toBe(chosen);
  });

  it('sets the paid choices aside on the free plan, and keeps the rest', () => {
    expect(effectiveSettings(chosen, false)).toMatchObject({
      voiceName: '',
      rate: 1,
      blockedWords: [],
      joinSound: false,
      volume: 0.5,
      skipLinks: true,
    });
  });
});
