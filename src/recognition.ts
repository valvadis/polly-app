// One Web Speech API recognition attempt produces one outcome.

import { RECOGNITION } from './config.js';
import { setAudioSession, IS_IOS } from './audio.js';
import { debugLog } from './debug.js';

export type RecognitionOutcome =
  | { status: 'heard'; alternatives: string[] }
  | { status: 'unavailable'; reason: string }
  | { status: 'stopped' | 'silence' };

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

// On iPhone and iPad, recognition works in Safari. Other browsers can expose the constructor
// but immediately return service-not-allowed without prompting for permission.
// https://bugs.webkit.org/show_bug.cgi?id=239816
const IOS_OTHER_BROWSER = IS_IOS && /(CriOS|FxiOS|EdgiOS|OPiOS|OPT|GSA|DuckDuckGo|YaBrowser)\//.test(navigator.userAgent);

// These errors make speaking practice unavailable for the current lesson.
const UNAVAILABLE = new Set(['not-allowed', 'service-not-allowed', 'audio-capture', 'network', 'language-not-supported']);
// A permission or service denial also suppresses the microphone in later lessons until the page reloads.
const PERMANENT = new Set(['not-allowed', 'service-not-allowed']);

let blocked: string | null = null;
if (!Recognition) blocked = 'This browser does not support speech recognition.';
else if (IOS_OTHER_BROWSER) blocked = 'Speech recognition on iPhone requires Safari.';

// Return the reason to skip speaking, or null if recognition can be attempted.
export function recognitionProblem() {
  return blocked;
}

// Start recognition in the microphone click handler. Call onListening() when the browser actually
// starts listening. The caller can stop the attempt and await its result. A heard result contains
// transcripts, silence means no usable result, unavailable indicates a microphone or service failure,
// and stopped means the game interrupted the attempt.
export function listenOnce({ onListening }: { onListening?: () => void } = {}) {
  let settle!: (outcome: RecognitionOutcome) => void;
  const result = new Promise<RecognitionOutcome>((resolve) => (settle = resolve));
  const alternatives: string[] = [];
  const timers: number[] = [];
  let done = false;
  let stoppedByGame = false;

  const finish = (value: RecognitionOutcome) => {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    setAudioSession('playback'); // Restore iPhone sound in silent mode after listening.
    settle(value);
  };
  const later = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));

  if (!Recognition) {
    finish({ status: 'unavailable', reason: 'SpeechRecognition is unavailable in this browser.' });
    return { stop() {}, result };
  }

  const rec = new Recognition();
  rec.lang = RECOGNITION.lang;
  rec.maxAlternatives = RECOGNITION.maxAlternatives;
  rec.interimResults = false;
  rec.continuous = false;

  let listening = false;
  let heardSpeech = false;
  const onStarted = () => {
    if (listening) return;
    listening = true;
    onListening?.();
    // Measure silence from the moment the browser actually starts listening.
    later(RECOGNITION.silenceMs, () => {
      if (!heardSpeech) abortAs({ status: 'silence' });
    });
    // At the hard limit, stop listening and evaluate any results already received.
    later(RECOGNITION.maxMs, () => {
      try { rec.stop(); } catch { /* Recognition may already have stopped. */ }
      later(2000, () => finish(collected()));
    });
  };

  const collected = (): RecognitionOutcome => (alternatives.length ? { status: 'heard', alternatives } : { status: 'silence' });
  const abortAs = (value: RecognitionOutcome) => {
    try { rec.abort(); } catch { /* Recognition may already have stopped. */ }
    finish(value);
  };

  rec.onstart = onStarted;
  rec.onaudiostart = onStarted;
  rec.onspeechstart = () => { heardSpeech = true; };
  rec.onresult = (event) => {
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      for (let j = 0; j < res.length; j++) alternatives.push(res[j].transcript);
    }
  };
  rec.onerror = (event) => {
    debugLog('Speech recognition error:', event.error, event.message || '');
    if (PERMANENT.has(event.error)) blocked = `Speech recognition error: ${event.error}`;
    if (UNAVAILABLE.has(event.error)) finish({ status: 'unavailable', reason: event.error });
    else if (event.error === 'aborted' && stoppedByGame) finish({ status: 'stopped' });
    else finish(collected());
  };
  rec.onend = () => {
    debugLog('Recognized alternatives:', JSON.stringify(alternatives));
    finish(stoppedByGame ? { status: 'stopped' } : collected());
  };

  try {
    setAudioSession('auto'); // The iPhone playback session blocks microphone input.
    rec.start();
  } catch (err) {
    finish({ status: 'unavailable', reason: `start(): ${err instanceof Error ? err.message : String(err)}` });
  }
  // Handle browsers that never start or finish recognition.
  later(RECOGNITION.neverStartedMs, () => {
    if (!listening) abortAs({ status: 'silence' });
  });

  return {
    stop() {
      stoppedByGame = true;
      abortAs({ status: 'stopped' });
    },
    result,
  };
}
