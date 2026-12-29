// Plays the join-request sound when the setting is on.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createJoinSound } from './joinSound.js';

/** `silent`: another page is the one that sounds, so this one only tests. */
export function useJoinAlert(settings, silent = false) {
  const [sound] = useState(createJoinSound);
  const latest = useRef(settings);
  const muted = useRef(silent);
  useEffect(() => {
    latest.current = settings;
    muted.current = silent;
  }, [settings, silent]);

  const onJoinRequest = useCallback(() => {
    if (latest.current.joinSound && !muted.current) sound.play(latest.current.joinSoundVolume);
  }, [sound]);

  const test = useCallback(() => sound.play(latest.current.joinSoundVolume), [sound]);

  return { onJoinRequest, test };
}
