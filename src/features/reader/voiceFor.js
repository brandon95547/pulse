// The voice that reads a comment in a given language.

// Computers have no Haitian Creole voice. French is the closest: Creole spelling
// follows French sounds.
const STAND_INS = { ht: ['ht', 'fr'] };
// The usual region of a language that has several.
const REGIONS = { en: 'en-us', es: 'es-us', fr: 'fr-fr', pt: 'pt-br', zh: 'zh-cn' };
// Apple's character and joke voices, which are hard to follow.
const NOVELTY =
  /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Eddy|Flo|Good News|Grandma|Grandpa|Jester|Organ|Reed|Rocko|Sandy|Shelley|Superstar|Trinoids|Whisper|Wobble|Zarvox)\b/;

const tagOf = (lang) => lang.toLowerCase().replace('_', '-');
const baseOf = (lang) => tagOf(lang).split('-')[0];

function rank(voice, lang) {
  return (
    (NOVELTY.test(voice.name) ? 0 : 8) +
    (voice.default ? 4 : 0) +
    (tagOf(voice.lang) === REGIONS[lang] ? 2 : 0) +
    (voice.localService ? 1 : 0)
  );
}

/**
 * The voice for a comment in `lang`. The chosen voice stays when it speaks that
 * language, when the language isn't known, or when no voice on this computer does.
 * Undefined means the browser's default voice.
 */
export function voiceFor(voices, lang, chosen, browserLang = navigator.language) {
  if (!lang) return chosen;
  const wanted = STAND_INS[lang] ?? [lang];
  if (chosen && wanted.includes(baseOf(chosen.lang))) return chosen;
  if (!chosen && baseOf(browserLang) === lang) return undefined;
  for (const code of wanted) {
    const [best] = voices.filter((v) => baseOf(v.lang) === code).sort((a, b) => rank(b, code) - rank(a, code));
    if (best) return best;
  }
  return chosen;
}
