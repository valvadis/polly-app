// Play sound effects independently of speech through Web Audio (audio.ts).

import { playAudio, preloadAudio } from './audio.js';

// AAC in an .m4a container, a few KB per file.
const FILES = {
  success: 'sounds/success.m4a',
  mistake: 'sounds/mistake.m4a',
  finish: 'sounds/finish.m4a',
};

preloadAudio(Object.values(FILES));

// Track active effects so stopSounds() can stop all of them.
const playing = new Set<ReturnType<typeof playAudio>>();

// Return true when playback finishes or the file cannot be played, so the lesson can continue.
// Return false when stopSounds() interrupts the effect.
export async function playSound(name: keyof typeof FILES) {
  const handle = playAudio(FILES[name]);
  playing.add(handle);
  const ok = await handle.done;
  playing.delete(handle);
  return ok;
}

export function stopSounds() {
  for (const handle of [...playing]) handle.stop();
  playing.clear();
}
