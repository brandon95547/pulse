import { describe, expect, it } from 'vitest';
import { voiceFor } from './voiceFor.js';

const voice = (name, lang, more) => ({ name, lang, localService: true, default: false, ...more });
const sam = voice('Samantha', 'en-US', { default: true });
const eddy = voice('Eddy (French (France))', 'fr-FR');
const amelie = voice('Amélie', 'fr-CA');
const thomas = voice('Thomas', 'fr_FR');
const voices = [sam, eddy, amelie, thomas];
const pick = (lang, chosen) => voiceFor(voices, lang, chosen, 'en-US');

describe('voiceFor', () => {
  it('reads Haitian Creole with a French voice', () => {
    expect(pick('ht')).toBe(thomas);
    expect(pick('ht', sam)).toBe(thomas);
  });

  it('keeps a chosen voice that speaks the language', () => {
    expect(pick('fr', amelie)).toBe(amelie);
    expect(pick('en', sam)).toBe(sam);
  });

  it('keeps the chosen voice when the language is unknown or has no voice', () => {
    expect(pick(null, sam)).toBe(sam);
    expect(pick('ko', sam)).toBe(sam);
    expect(pick('en')).toBeUndefined();
  });
});
