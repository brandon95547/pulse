import { describe, expect, it } from 'vitest';
import { normalizeUsername } from './username.js';

describe('normalizeUsername', () => {
  it('takes a name with or without @', () => {
    expect(normalizeUsername('yourname')).toBe('yourname');
    expect(normalizeUsername('  @your.name_1 ')).toBe('your.name_1');
  });

  it('takes a pasted profile or LIVE link', () => {
    expect(normalizeUsername('https://www.tiktok.com/@yourname/live')).toBe('yourname');
    expect(normalizeUsername('tiktok.com/@yourname?lang=en')).toBe('yourname');
  });

  it('refuses anything that is not a username', () => {
    for (const bad of ['', '@', 'a', 'has space', 'semi;colon', 'x'.repeat(25), null, 42]) {
      expect(normalizeUsername(bad)).toBe('');
    }
  });
});
