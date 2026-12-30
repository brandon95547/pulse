// Keeps the line of comments and reads them aloud, one at a time.
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { detectLanguage } from './language.js';
import { clearQueue, emptyState, finish, halt, hold, receive, startNext } from './queue.js';
import { createSpeaker } from './speaker.js';
import { useTurn } from './useTurn.js';
import { voiceFor } from './voiceFor.js';

let counter = 0;

function reducer(state, action) {
  switch (action.type) {
    case 'receive':
      return receive(state, action.comment, action.settings, action);
    case 'next':
      return startNext(state);
    case 'finish':
      return finish(state, action.id, action.status);
    case 'hold':
      return hold(state, action.id);
    case 'halt':
      return halt(state);
    case 'clear':
      return clearQueue(state);
    default:
      return state;
  }
}

export function useReader(settings, voices) {
  const [state, dispatch] = useReducer(reducer, undefined, emptyState);
  const [speaker] = useState(createSpeaker);
  // The newest settings, for callbacks that outlive a render.
  const latest = useRef(settings);
  useEffect(() => {
    latest.current = settings;
  }, [settings]);

  // Only one open page reads.
  const { turn, takeOver } = useTurn();
  const elsewhere = turn === 'other';
  const latestElsewhere = useRef(elsewhere);

  const voiceOf = useCallback(
    (s, lang) => {
      const chosen = voices.find((v) => v.name === s.voiceName);
      const voice = s.matchLanguage ? voiceFor(voices, lang, chosen) : chosen;
      return { voice, rate: s.rate, pitch: s.pitch, volume: s.volume };
    },
    [voices],
  );

  // After a reload the browser stays silent until the page is clicked. A page nobody
  // has clicked yet is 'checking', then 'on' or 'off'.
  const [sound, setSound] = useState(() => (navigator.userActivation?.hasBeenActive === false ? 'checking' : 'on'));
  useEffect(() => {
    if (sound !== 'checking') return;
    speaker.probe((blocked) => setSound((now) => (now === 'checking' ? (blocked ? 'off' : 'on') : now)));
  }, [sound, speaker]);
  useEffect(() => {
    if (sound === 'on') return;
    const unblock = () => {
      speaker.unlock();
      setSound('on');
    };
    document.addEventListener('click', unblock);
    return () => document.removeEventListener('click', unblock);
  }, [sound, speaker]);

  // Something waiting and nothing being read: take the next one.
  const reading = Boolean(state.current);
  const waiting = state.queue.length;
  useEffect(() => {
    if (settings.enabled && turn === 'mine' && sound === 'on' && !reading && waiting) dispatch({ type: 'next' });
  }, [settings.enabled, turn, sound, reading, waiting]);

  // A new current comment: say it.
  const currentId = state.current?.id;
  const currentText = state.current?.spoken;
  const currentLang = state.current?.lang;
  useEffect(() => {
    if (!currentId) return;
    speaker.speak(currentText, voiceOf(latest.current, currentLang), (status) => {
      if (status === 'blocked') {
        setSound('off');
        dispatch({ type: 'hold', id: currentId });
      } else dispatch({ type: 'finish', id: currentId, status });
    });
  }, [currentId, currentText, currentLang, voiceOf, speaker]);

  /** Silence the current comment and empty the line. */
  const stop = useCallback(() => {
    dispatch({ type: 'halt' });
    speaker.stop();
  }, [speaker]);

  // Another page reads now: stop here too. A page that never had the turn has said
  // nothing, and cancelling would spoil the check for a muted browser.
  const hadTurn = useRef(false);
  useEffect(() => {
    latestElsewhere.current = elsewhere;
    if (elsewhere && hadTurn.current) stop();
    hadTurn.current = turn === 'mine';
  }, [turn, elsewhere, stop]);

  // Turned off: the same as Stop.
  useEffect(() => {
    if (!settings.enabled) stop();
  }, [settings.enabled, stop]);

  const add = useCallback((comment) => {
    counter += 1;
    dispatch({
      type: 'receive',
      comment,
      settings: latest.current,
      elsewhere: latestElsewhere.current,
      id: `c${counter}`,
      now: Date.now(),
    });
  }, []);

  const skip = useCallback(() => {
    if (currentId) dispatch({ type: 'finish', id: currentId, status: 'skipped' });
    speaker.stop();
  }, [currentId, speaker]);

  const clear = useCallback(() => dispatch({ type: 'clear' }), []);
  /** Read a sample now; the line waits behind it. */
  const test = useCallback(
    (text) => {
      speaker.unlock();
      speaker.speak(text, voiceOf(latest.current, detectLanguage(text)), () => {});
    },
    [voiceOf, speaker],
  );

  return { state, blocked: sound === 'off', elsewhere, takeOver, add, skip, stop, clear, test, unlock: speaker.unlock };
}
