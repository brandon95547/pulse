// The reader's settings: their defaults, their limits, and where they are kept
// (this browser's localStorage).
import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'pulse:settings';
// Version 2 reads one-character answers by default. Settings saved before it still
// carry the old default of 2 characters.
const STORAGE_VERSION = 2;

export const DEFAULT_SETTINGS = Object.freeze({
  username: '',
  enabled: true,
  voiceName: '',
  matchLanguage: true,
  rate: 1,
  pitch: 1,
  volume: 1,
  readNames: false,
  readEmoji: false,
  skipLinks: true,
  skipEmojiOnly: true,
  minChars: 1,
  maxChars: 200,
  maxQueue: 8,
  blockedWords: [],
  blockedUsers: [],
  joinSound: true,
  joinSoundVolume: 1,
});

/** The range each number may take, as the panel's sliders offer it. */
export const LIMITS = Object.freeze({
  rate: { min: 0.5, max: 2, step: 0.05 },
  pitch: { min: 0, max: 2, step: 0.05 },
  volume: { min: 0, max: 1, step: 0.05 },
  joinSoundVolume: { min: 0, max: 1, step: 0.05 },
  minChars: { min: 0, max: 20, step: 1 },
  maxChars: { min: 40, max: 500, step: 10 },
  maxQueue: { min: 1, max: 30, step: 1 },
});

const MAX_LIST = 200;
const MAX_ENTRY = 60;

function clamp(value, { min, max }, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function cleanList(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const entry of list) {
    if (typeof entry !== 'string') continue;
    const value = entry.trim().slice(0, MAX_ENTRY);
    if (value && !out.some((v) => v.toLowerCase() === value.toLowerCase())) out.push(value);
    if (out.length >= MAX_LIST) break;
  }
  return out;
}

/** Fill in defaults and keep every value within its limits. */
export function sanitizeSettings(input) {
  const raw = input && typeof input === 'object' ? input : {};
  const s = { ...DEFAULT_SETTINGS };
  for (const key of ['enabled', 'matchLanguage', 'readNames', 'readEmoji', 'skipLinks', 'skipEmojiOnly', 'joinSound']) {
    if (typeof raw[key] === 'boolean') s[key] = raw[key];
  }
  if (typeof raw.voiceName === 'string') s.voiceName = raw.voiceName.slice(0, 200);
  if (typeof raw.username === 'string') s.username = raw.username.trim().slice(0, 100);
  for (const [key, range] of Object.entries(LIMITS)) {
    s[key] = clamp(raw[key] ?? DEFAULT_SETTINGS[key], range, DEFAULT_SETTINGS[key]);
  }
  s.blockedWords = cleanList(raw.blockedWords);
  s.blockedUsers = cleanList(raw.blockedUsers);
  return s;
}

/** Bring settings saved by an earlier version up to date. */
export function migrateSettings(raw) {
  if (!raw || typeof raw !== 'object' || raw.settingsVersion === STORAGE_VERSION) return raw;
  return {
    ...raw,
    // 2 was the old default; any other number was chosen and stays.
    minChars: raw.minChars === 2 ? DEFAULT_SETTINGS.minChars : raw.minChars,
    settingsVersion: STORAGE_VERSION,
  };
}

function load() {
  try {
    return sanitizeSettings(migrateSettings(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')));
  } catch {
    return sanitizeSettings();
  }
}

/** [settings, change]: change({ rate: 1.2 }) merges, checks and saves. */
export function useSettings() {
  const [settings, setSettings] = useState(load);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...settings, settingsVersion: STORAGE_VERSION }));
    } catch (error) {
      console.warn('Pulse: settings could not be saved in this browser', error);
    }
  }, [settings]);
  const change = useCallback((patch) => setSettings((s) => sanitizeSettings({ ...s, ...patch })), []);
  return [settings, change];
}
