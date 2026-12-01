// Rozszerzenia WebKit używane warunkowo na urządzeniach Apple.
interface Window {
  webkitAudioContext?: typeof AudioContext;
}
interface Navigator {
  audioSession?: { type: 'auto' | 'playback' };
}
