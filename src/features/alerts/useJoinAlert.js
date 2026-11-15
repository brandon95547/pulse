// Plays the join-request sound when the setting is on.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createJoinSound } from './joinSound.js';

export function useJoinAlert(settings) {
  const [sound] = useState(createJoinSound);
  const latest = useRef(settings);
  useEffect(() => {
    latest.current = settings;
  }, [settings]);

  const onJoinRequest = useCallback(() => {
    if (latest.current.joinSound) sound.play(latest.current.joinSoundVolume);
  }, [sound]);

  const test = useCallback(() => sound.play(latest.current.joinSoundVolume), [sound]);

  return { onJoinRequest, test };
}
