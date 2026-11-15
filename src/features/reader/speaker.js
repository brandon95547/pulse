// Speaks one sentence at a time with the browser's own voices (speechSynthesis).

const NEVER_STARTED_MS = 30000;

/**
 * speak(text, voice, onDone): onDone('spoken' | 'skipped' | 'error') is called
 * exactly once, even when Chrome forgets to say the sentence ended.
 */
export function createSpeaker(synth = window.speechSynthesis) {
  let utterance = null; // kept so Chrome doesn't drop it, and its events, early

  function speak(text, { voice, rate, pitch, volume }, onDone) {
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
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
    u.onerror = (e) => done(e.error === 'interrupted' || e.error === 'canceled' ? 'skipped' : 'error');

    utterance = u;
    synth.speak(u);
  }

  return {
    speak,
    stop: () => synth.cancel(),
    /** Called from a click, so the browser lets the page speak later on its own. */
    unlock: () => synth.speak(new SpeechSynthesisUtterance('')),
  };
}
