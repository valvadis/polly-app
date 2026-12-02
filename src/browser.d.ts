// Optional WebKit extensions used on Apple devices.
interface Window {
  webkitAudioContext?: typeof AudioContext;
}
interface Navigator {
  audioSession?: { type: 'auto' | 'playback' };
}
