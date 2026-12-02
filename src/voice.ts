// Synteza polskich komunikatów i angielskich słów. Nowy komunikat przerywa poprzedni w całości.

import { VOICES, VOICES_WAIT_MS } from './config.js';
import { IS_IOS } from './audio.js';
import { debugLog } from './debug.js';
import { pickVoice } from './voice-selection.js';

const synth = window.speechSynthesis;
type Language = keyof typeof VOICES;
const languages = ['pl', 'en'] as const;
const chosen: Record<Language, SpeechSynthesisVoice | null> = { pl: null, en: null };

// Numer bieżącej wypowiedzi. Każda nowa wypowiedź go zwiększa,
// więc starsze (przerwane) wiedzą, że mają się zakończyć.
let current = 0;

// Chrome potrafi odśmiecić wypowiedź w trakcie i zgubić jej zdarzenie końca,
// dlatego trzymamy referencje do czasu zakończenia.
const alive = new Set<SpeechSynthesisUtterance>();

if (synth) {
  if (synth.speaking || synth.pending) synth.cancel();
  window.addEventListener('pagehide', stopSpeaking);
}

// Lista głosów przychodzi asynchronicznie i porcjami: Chrome najpierw podaje
// głosy sieciowe, a systemowe dokłada później (warianty Enhanced bywają w osobnej porcji).
// Czekamy na oba języki i ustabilizowanie się listy, najdalej do VOICES_WAIT_MS.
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

// Pusta lista z przeglądarki (np. na Androidzie) pozwala zdać się na język wypowiedzi.
export async function initVoices(): Promise<Language[] | null> {
  if (!synth) return null;
  const choose = (list: SpeechSynthesisVoice[]) => {
    chosen.en = pickVoice(list, VOICES.en);
    chosen.pl = pickVoice(list, VOICES.pl);
    const fallback = list.length ? '(brak)' : '(domyślny systemowy)';
    debugLog('Głos polski:', chosen.pl?.name ?? fallback, '| głos angielski:', chosen.en?.name ?? fallback);
  };
  const first = await waitForVoiceList();
  choose(first);
  // Gdy Chrome dołoży głosy później (np. wariant Enhanced), wybieramy jeszcze raz.
  synth.addEventListener('voiceschanged', () => choose(synth.getVoices()));
  return first.length ? languages.filter((lang) => !chosen[lang]) : [];
}

// --- iPhone (WebKit) --------------------------------------------------------------

// Na iPhonie (każda przeglądarka to tam WebKit) synteza mowy ruszy później tylko wtedy,
// gdy pierwsza wypowiedź padła w geście użytkownika. W Chrome na komputerze i Androidzie
// tego nie robimy: natychmiastowe przerwanie takiej wypowiedzi potrafiło zawiesić syntezę.
let unlocking: Promise<void> | null = null;

// Wywołać w obsłudze dotknięcia/kliknięcia Start.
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

// Przerywa bieżącą wypowiedź.
// Chrome potrafi zawiesić syntezę, gdy cancel() trafia w wypowiedź tuż po jej rozpoczęciu,
// więc nie wołamy cancel(), kiedy nic nie jest mówione ani nie czeka w kolejce.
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

    // Zdarzenie końca nie zawsze przychodzi, więc zegar awaryjny kończy czekanie.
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
      // „interrupted” i „canceled” to zwykłe przerwanie przez nową wypowiedź; resztę zgłaszamy w konsoli.
      if (event.error !== 'interrupted' && event.error !== 'canceled') {
        console.warn(`Synteza mowy nie zadziałała (${event.error}) dla: "${text}", głos: ${u.voice?.name || 'domyślny'}`);
      }
      finish();
    };
    synth.speak(u);
  });
}

// Każda część komunikatu jest czytana we wskazanym języku.
// Zwraca true, jeśli komunikat zabrzmiał do końca, a false, jeśli go przerwano.
export async function say(parts: SpeechPart[]) {
  stopSpeaking();
  const id = current;
  // Podczas odblokowywania iPhone'a kolejne dotknięcia mogą już zmienić wybrany temat.
  if (unlocking) await unlocking;
  for (const part of parts) {
    if (id !== current) return false;
    if (synth) await speakOne(part, id);
  }
  return id === current;
}
