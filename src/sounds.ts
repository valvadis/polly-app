// Efekty dźwiękowe (pliki audio, niezależne od mowy), odtwarzane przez Web Audio (audio.js).

import { playAudio, preloadAudio } from './audio.js';

// AAC w kontenerze .m4a: kilka KB na plik.
const FILES = {
  success: 'sounds/success.m4a',
  mistake: 'sounds/mistake.m4a',
  finish: 'sounds/finish.m4a',
};

preloadAudio(Object.values(FILES));

// Odtwarzania w toku; stopSounds() kończy je wszystkie.
const playing = new Set<ReturnType<typeof playAudio>>();

// Odtwarza efekt. Zwraca true po zakończeniu (także gdy pliku nie da się odtworzyć,
// bo gra ma iść dalej), a false, jeśli przerwało go stopSounds().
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
