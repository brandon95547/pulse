// The sound played when someone asks to join the LIVE as a guest.

import { BASE } from '../../shared/env.js';

export const JOIN_SOUND_URL = `${BASE}sounds/join-request.mp3`;

/** play(volume) starts the sound from the top, even if it is already playing. */
export function createJoinSound(url = JOIN_SOUND_URL, Player = Audio) {
  let audio = null;
  return {
    play(volume) {
      audio ??= new Player(url);
      audio.volume = volume;
      audio.currentTime = 0;
      return Promise.resolve(audio.play()).catch((error) => {
        // The browser blocks sound until the page has been clicked once.
        console.warn('Pulse: the join-request sound could not play', error);
      });
    },
  };
}
