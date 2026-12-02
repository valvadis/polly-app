// Synthesize Polish prompts and English words. A new message interrupts the whole previous one.

import { VOICES, VOICES_WAIT_MS } from './config.js';
import { IS_IOS } from './audio.js';
import { debugLog } from './debug.js';
import { pickVoice } from './voice-selection.js';

const synth = window.speechSynthesis;
type Language = keyof typeof VOICES;
const languages = ['pl', 'en'] as const;
const chosen: Record<Language, SpeechSynthesisVoice | null> = { pl: null, en: null };

// Each new message advances this counter so interrupted messages can discard their remaining words.
let current = 0;

// Chrome can collect an utterance during playback and lose its end event. Keep a reference until it finishes.
const alive = new Set<SpeechSynthesisUtterance>();

if (synth) {
  if (synth.speaking || synth.pending) synth.cancel();
  window.addEventListener('pagehide', stopSpeaking);
}

// Chrome supplies voices in batches. Network voices can arrive before local voices, with Enhanced voices
// in a later batch. Wait for both languages and a stable list, up to VOICES_WAIT_MS.
function waitForVoiceList(): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    const deadline = Date.now() + VOICES_WAIT_MS;
    let lastCount = -1;
    let stableSince = Date.now();
    const check = () => {
      const list = synth.getVoices();
      if (list.length !== lastCount) {
        lastCount = list.length;
        stableSince = Date.now();
      }
      const complete = languages.every((lang) => pickVoice(list, VOICES[lang]));
      const stableFor = Date.now() - stableSince;
      const settled = complete && stableFor >= 500;
      if (settled || Date.now() >= deadline) {
        synth.removeEventListener('voiceschanged', check);
        clearInterval(timer);
        resolve(list);
      }
    };
    const timer = setInterval(check, 250);
    synth.addEventListener('voiceschanged', check);
    check();
  });
}

// An empty list (for example, on Android) lets the system choose a voice from the utterance language.
export async function initVoices(): Promise<Language[] | null> {
  if (!synth) return null;
  const choose = (list: SpeechSynthesisVoice[]) => {
    chosen.en = pickVoice(list, VOICES.en);
    chosen.pl = pickVoice(list, VOICES.pl);
    const fallback = list.length ? '(unavailable)' : '(system default)';
    debugLog('Polish voice:', chosen.pl?.name ?? fallback, '| English voice:', chosen.en?.name ?? fallback);
  };
  const first = await waitForVoiceList();
  choose(first);
  // Refresh the selection if Chrome supplies more voices, such as an Enhanced variant.
  synth.addEventListener('voiceschanged', () => choose(synth.getVoices()));
  return first.length ? languages.filter((lang) => !chosen[lang]) : [];
}

// --- iPhone (WebKit) --------------------------------------------------------------

// On iPhone, WebKit needs the first utterance to start during a user gesture. Skip this step in Chrome
// on desktop and Android because immediately cancelling the silent utterance can stall synthesis.
let unlocking: Promise<void> | null = null;

// Call from the Start tap or click handler.
export function unlockSpeech() {
  if (!IS_IOS || !synth || unlocking) return;
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  unlocking = new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      unlocking = null;
      alive.delete(u);
      resolve();
    };
    const timer = setTimeout(done, 2000);
    u.onend = done;
    u.onerror = done;
  });
  alive.add(u);
  synth.speak(u);
}

// Interrupt the current message. Only cancel speech when it is active or pending. An unnecessary
// cancel() just as an utterance starts can stall Chrome's synthesizer.
export function stopSpeaking() {
  current += 1;
  if (synth && !unlocking && (synth.speaking || synth.pending)) synth.cancel();
}

type SpeechPart = { text: string; lang: Language };

function speakOne({ text, lang }: SpeechPart, id: number): Promise<void> {
  return new Promise((resolve) => {
    const settings = VOICES[lang];
    const u = new SpeechSynthesisUtterance(text);
    u.voice = chosen[lang];
    u.lang = (u.voice?.lang || settings.lang).replace('_', '-');
    u.rate = settings.rate;
    alive.add(u);

    // Some browsers miss the end event. Bound the wait with a timer.
    const fallback = setTimeout(finish, 3000 + text.length * 200);
    const poll = setInterval(() => { if (id !== current) finish(); }, 100);
    function finish() {
      clearTimeout(fallback);
      clearInterval(poll);
      alive.delete(u);
      resolve();
    }
    u.onend = finish;
    u.onerror = (event) => {
      // A new message can interrupt or cancel the previous one. Report other errors.
      if (event.error !== 'interrupted' && event.error !== 'canceled') {
        console.warn(`Speech synthesis failed (${event.error}) for "${text}" with voice ${u.voice?.name || '(system default)'}.`);
      }
      finish();
    };
    synth.speak(u);
  });
}

// Read each part in its specified language. Return true when the whole message finishes or false if interrupted.
export async function say(parts: SpeechPart[]) {
  stopSpeaking();
  const id = current;
  // While speech unlocks on iPhone, another tap may select a different topic.
  if (unlocking) await unlocking;
  for (const part of parts) {
    if (id !== current) return false;
    if (synth) await speakOne(part, id);
  }
  return id === current;
}
