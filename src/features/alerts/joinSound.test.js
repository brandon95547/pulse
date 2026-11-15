import { describe, expect, it, vi } from 'vitest';
import { createJoinSound } from './joinSound.js';

function fakePlayer({ blocked } = {}) {
  const made = [];
  class FakeAudio {
    constructor(url) {
      Object.assign(this, { url, volume: 1, currentTime: 5 });
      this.play = vi.fn(() => (blocked ? Promise.reject(new Error('NotAllowedError')) : Promise.resolve()));
      made.push(this);
    }
  }
  return { Player: FakeAudio, made };
}

describe('createJoinSound', () => {
  it('plays from the start at the chosen volume, with one player', async () => {
    const fake = fakePlayer();
    const sound = createJoinSound('/sounds/x.mp3', fake.Player);
    await sound.play(0.4);
    await sound.play(0.8);
    expect(fake.made).toHaveLength(1);
    const [audio] = fake.made;
    expect(audio).toMatchObject({ url: '/sounds/x.mp3', volume: 0.8, currentTime: 0 });
    expect(audio.play).toHaveBeenCalledTimes(2);
  });

  it('warns instead of failing when the browser blocks sound', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fake = fakePlayer({ blocked: true });
    await createJoinSound('/sounds/x.mp3', fake.Player).play(1);
    expect(warn).toHaveBeenCalled();
  });
});
