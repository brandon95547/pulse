// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, migrateSettings, sanitizeSettings, useSettings } from './settings.js';

afterEach(() => localStorage.clear());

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

  it('reads one-character answers by default', () => {
    expect(DEFAULT_SETTINGS.minChars).toBe(1);
  });
});

describe('migrateSettings', () => {
  it('moves the old default of 2 characters to the new default', () => {
    expect(sanitizeSettings(migrateSettings({ minChars: 2 })).minChars).toBe(1);
  });

  it('keeps a length someone chose', () => {
    expect(sanitizeSettings(migrateSettings({ minChars: 5 })).minChars).toBe(5);
    expect(sanitizeSettings(migrateSettings({ minChars: 0 })).minChars).toBe(0);
  });

  it('keeps 2 characters once chosen after the change', () => {
    localStorage.setItem('pulse:settings', JSON.stringify({ minChars: 2 }));
    const first = renderHook(() => useSettings());
    expect(first.result.current[0].minChars).toBe(1);

    act(() => first.result.current[1]({ minChars: 2 }));
    first.unmount();

    const second = renderHook(() => useSettings());
    expect(second.result.current[0].minChars).toBe(2);
    second.unmount();
  });
});
