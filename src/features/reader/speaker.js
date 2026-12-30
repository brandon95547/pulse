// Speaks one sentence at a time with the browser's own voices (speechSynthesis).

const NEVER_STARTED_MS = 30000;
const PROBE_MS = 1500;

/**
 * speak(text, voice, onDone): onDone('spoken' | 'skipped' | 'error' | 'blocked') is
 * called exactly once, even when Chrome forgets to say the sentence ended.
 * 'blocked' means the browser won't let the page speak until it is clicked.
 */
export function createSpeaker(synth = window.speechSynthesis) {
  let utterance = null; // kept so Chrome doesn't drop it, and its events, early

  function speak(text, { voice, rate, pitch, volume }, onDone) {
    const u = new SpeechSynthesisUtterance(text);
    if (voice) Object.assign(u, { voice, lang: voice.lang });
    Object.assign(u, { rate, pitch, volume });

    let finished = false;
    let watchdog = setTimeout(() => done('error'), NEVER_STARTED_MS);
    function done(status) {
      if (finished) return;
      finished = true;
      clearTimeout(watchdog);
      if (utterance === u) utterance = null;
      onDone(status);
    }
    u.onstart = () => {
      // A sentence never takes longer than this at the chosen speed.
      clearTimeout(watchdog);
      watchdog = setTimeout(() => done('spoken'), 5000 + (text.length * 200) / rate);
    };
    u.onend = () => done('spoken');
    u.onerror = (e) => {
      if (e.error === 'not-allowed') done('blocked');
      else done(e.error === 'interrupted' || e.error === 'canceled' ? 'skipped' : 'error');
    };

    utterance = u;
    synth.speak(u);
  }

  return {
    speak,
    stop: () => synth.cancel(),
    /** Called from a click, so the browser lets the page speak later on its own. */
    unlock: () => synth.speak(new SpeechSynthesisUtterance('')),
    /**
     * Says nothing, to find out on page load whether the browser is blocking speech:
     * onAnswer(blocked). Chrome reports an error; Safari on a phone reports nothing.
     */
    probe(onAnswer) {
      const u = new SpeechSynthesisUtterance('');
      const silence = setTimeout(() => onAnswer(true), PROBE_MS);
      const answer = (blocked) => {
        clearTimeout(silence);
        onAnswer(blocked);
      };
      u.onstart = u.onend = () => answer(false);
      u.onerror = (e) => answer(e.error === 'not-allowed');
      synth.speak(u);
    },
  };
}
