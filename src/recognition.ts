// Rozpoznawanie mowy (Web Speech API): jedna próba nasłuchu z jednoznacznym wynikiem.

import { RECOGNITION } from './config.js';
import { setAudioSession, IS_IOS } from './audio.js';
import { debugLog } from './debug.js';

export type RecognitionOutcome =
  | { status: 'heard'; alternatives: string[] }
  | { status: 'unavailable'; reason: string }
  | { status: 'stopped' | 'silence' };

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

// Na iPhonie i iPadzie rozpoznawanie mowy działa tylko w Safari. Chrome, Firefox, Edge i inne
// przeglądarki mają tam konstruktor, ale nasłuch od razu kończy się błędem „service-not-allowed”,
// bez pytania o zgodę (ograniczenie WebKit: https://bugs.webkit.org/show_bug.cgi?id=239816).
const IOS_OTHER_BROWSER = IS_IOS && /(CriOS|FxiOS|EdgiOS|OPiOS|OPT|GSA|DuckDuckGo|YaBrowser)\//.test(navigator.userAgent);

// Błędy oznaczające, że mówienie w tej przeglądarce teraz nie zadziała.
const UNAVAILABLE = new Set(['not-allowed', 'service-not-allowed', 'audio-capture', 'network', 'language-not-supported']);
// Błędy, po których nie zadziała do końca wizyty (brak zgody albo usługi): kolejne lekcje
// pomijają mówienie od razu, zamiast pokazywać mikrofon i kończyć się po dotknięciu.
const PERMANENT = new Set(['not-allowed', 'service-not-allowed']);

let blocked: string | null = null;
if (!Recognition) blocked = 'przeglądarka nie ma rozpoznawania mowy';
else if (IOS_OTHER_BROWSER) blocked = 'na iPhonie rozpoznawanie mowy działa tylko w Safari';

// Powód, dla którego mówienie trzeba pominąć, albo null, gdy można próbować.
export function recognitionProblem() {
  return blocked;
}

// Rozpoczyna nasłuch (wołane w obsłudze kliknięcia mikrofonu).
// Zwraca { stop, result }, gdzie result to Promise z jednym z wyników:
//   { status: 'heard', alternatives: [...] }   coś rozpoznano
//   { status: 'silence' }                       cisza, brak wyniku albo nic sensownego
//   { status: 'unavailable', reason }           mikrofon lub usługa niedostępne
//   { status: 'stopped' }                       przerwane przez grę (stop())
// onListening() jest wołane, gdy przeglądarka faktycznie zaczęła słuchać.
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
    setAudioSession('playback'); // iPhone: po nasłuchu dźwięk znów gra także w trybie cichym
    settle(value);
  };
  const later = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));

  if (!Recognition) {
    finish({ status: 'unavailable', reason: 'brak SpeechRecognition w przeglądarce' });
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
    // Kilka sekund ciszy to nieudana próba; zegar liczy się od faktycznego startu nasłuchu.
    later(RECOGNITION.silenceMs, () => {
      if (!heardSpeech) abortAs({ status: 'silence' });
    });
    // Twardy limit jednej próby: kończymy nasłuch i oceniamy to, co już padło.
    later(RECOGNITION.maxMs, () => {
      try { rec.stop(); } catch {}
      later(2000, () => finish(collected()));
    });
  };

  const collected = (): RecognitionOutcome => (alternatives.length ? { status: 'heard', alternatives } : { status: 'silence' });
  const abortAs = (value: RecognitionOutcome) => {
    try { rec.abort(); } catch {}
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
    debugLog('Rozpoznawanie mowy, błąd:', event.error, event.message || '');
    if (PERMANENT.has(event.error)) blocked = `błąd rozpoznawania mowy: ${event.error}`;
    if (UNAVAILABLE.has(event.error)) finish({ status: 'unavailable', reason: event.error });
    else if (event.error === 'aborted' && stoppedByGame) finish({ status: 'stopped' });
    else finish(collected());
  };
  rec.onend = () => {
    debugLog('Rozpoznane warianty:', JSON.stringify(alternatives));
    finish(stoppedByGame ? { status: 'stopped' } : collected());
  };

  try {
    setAudioSession('auto'); // iPhone: sesja 'playback' nie dopuszcza mikrofonu
    rec.start();
  } catch (err) {
    finish({ status: 'unavailable', reason: `start(): ${err instanceof Error ? err.message : String(err)}` });
  }
  // Zabezpieczenie, gdyby przeglądarka nigdy nie zaczęła ani nie skończyła słuchać.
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
