// What the paid plan adds, in one place. The free plan reads comments with the computer's
// own voice and the basic filters.
import { DEFAULT_SETTINGS } from '../../shared/settings.js';

const PAID_SETTINGS = ['voiceName', 'rate', 'pitch', 'blockedWords', 'blockedUsers'];

export const PAID_FEATURES = [
  'Any voice on your computer, with its speed and pitch',
  'Blocked words and names',
  'A sound when someone asks to join your LIVE',
];

/** The settings Pulse acts on. Saved choices are kept, and come back with the paid plan. */
export function effectiveSettings(settings, paid) {
  if (paid) return settings;
  const free = Object.fromEntries(PAID_SETTINGS.map((key) => [key, DEFAULT_SETTINGS[key]]));
  return { ...settings, ...free, joinSound: false };
}
