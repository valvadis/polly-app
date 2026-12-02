// Play sound effects through Web Audio. A single AudioContext unlocked on Start can play every effect,
// including on iPhone, where individual <audio> elements would each need a user gesture.

// The iPhone and iPad browsers supported by the game share WebKit's audio restrictions.
export const IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const Context = window.AudioContext || window.webkitAudioContext;
let ctx: AudioContext | null = null;
const raw = new Map<string, Promise<ArrayBuffer | null>>(); // Fetched audio bytes awaiting decoding.
const decoded = new Map<string, Promise<AudioBuffer | null>>(); // url → Promise<AudioBuffer | null>

function context() {
  if (!ctx && Context) ctx = new Context();
  return ctx;
}

// On iPhone (Safari 16.4+), playback works in silent mode and blocks microphone input.
// Recognition switches the session to auto while listening. Other browsers keep their default session.
export function setAudioSession(type: 'auto' | 'playback') {
  try {
    if (navigator.audioSession) navigator.audioSession.type = type;
  } catch {
    // Keep the default session if this browser does not support the requested type.
  }
}

// Call from the Start click or tap handler while the user gesture is active.
export function unlockAudio() {
  setAudioSession('playback');
  const c = context();
  if (!c) return;
  c.resume?.();
  // Starting a short, silent buffer during the gesture unlocks playback in WebKit.
  const source = c.createBufferSource();
  source.buffer = c.createBuffer(1, 1, 22050);
  source.connect(c.destination);
  source.start(0);
}

// Fetch the files ahead of time. Decoding can wait until an AudioContext is available.
export function preloadAudio(urls: string[]) {
  for (const url of urls) {
    if (!raw.has(url)) {
      raw.set(
        url,
        fetch(url)
          .then((response) => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return response.arrayBuffer();
          })
          .catch((err) => {
            console.warn(`Failed to load sound ${url}.`, err.message || err);
            return null;
          })
      );
    }
  }
}

function buffer(url: string) {
  if (!decoded.has(url)) {
    preloadAudio([url]);
    decoded.set(
      url,
      raw.get(url)!.then((data) => {
        const c = context();
        if (!data || !c) return null;
        // The callback form also works in older versions of Safari.
        return new Promise<AudioBuffer | null>((resolve) => {
          c.decodeAudioData(data, resolve, () => {
            console.warn(`Failed to decode sound ${url}.`);
            resolve(null);
          });
        });
      })
    );
  }
  return decoded.get(url)!;
}

// The done promise resolves to true when playback ends or the file cannot be played, so the lesson
// can continue. Calling stop() interrupts playback and resolves it to false.
export function playAudio(url: string) {
  let stopped = false;
  let source: AudioBufferSourceNode | null = null;
  let finish!: (ok: boolean) => void;
  const done = new Promise<boolean>((resolve) => {
    finish = resolve;
  });
  buffer(url).then((audioBuffer) => {
    const c = context();
    if (stopped) return;
    if (!audioBuffer || !c) {
      finish(true);
      return;
    }
    if (c.state === 'suspended') c.resume?.();
    source = c.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(c.destination);
    source.onended = () => finish(!stopped);
    source.start(0);
    // A suspended context can miss the end event. Limit how long the lesson waits for it.
    setTimeout(() => finish(!stopped), audioBuffer.duration * 1000 + 1500);
  });
  return {
    done,
    stop() {
      if (stopped) return;
      stopped = true;
      try {
        source?.stop();
      } catch {
        // The source has already stopped.
      }
      finish(false);
    },
  };
}
