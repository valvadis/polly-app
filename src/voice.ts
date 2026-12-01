// Mowa gry: angielskie słowa z syntezy mowy przeglądarki, polskie komunikaty z nagrań.
// Jeden komunikat może łączyć jedno i drugie; nowy komunikat przerywa poprzedni w całości.

import { VOICES, VOICES_WAIT_MS } from './config.js';
import { playAudio, preloadAudio, IS_IOS } from './audio.js';
import { debugLog } from './debug.js';

const synth = window.speechSynthesis;
const chosen: { en: SpeechSynthesisVoice | null } = { en: null };

// Numer bieżącej wypowiedzi. Każda nowa wypowiedź go zwiększa,
// więc starsze (przerwane) wiedzą, że mają się zakończyć.
let current = 0;

// Chrome potrafi odśmiecić wypowiedź w trakcie i zgubić jej zdarzenie końca,
// dlatego trzymamy referencje do czasu zakończenia.
const alive = new Set<SpeechSynthesisUtterance>();

if (synth) {
  synth.cancel();
  window.addEventListener('pagehide', () => synth.cancel());
}

const hasPreferred = (list: SpeechSynthesisVoice[], { preferred }: typeof VOICES.en) => list.some((v) => preferred.some((name) => v.name.startsWith(name)));

// Lista głosów przychodzi asynchronicznie i porcjami: Chrome najpierw podaje
// głosy sieciowe, a systemowe dokłada później (warianty Enhanced bywają w osobnej porcji).
// Czekamy, aż lista przestanie się zmieniać: 0,5 s, gdy jest już preferowany głos angielski,
// albo 1 s w przeciwnym razie.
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
      const complete = hasPreferred(list, VOICES.en);
      const stableFor = Date.now() - stableSince;
      const settled = list.length > 0 && stableFor >= (complete ? 500 : 1000);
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

function pickVoice(list: SpeechSynthesisVoice[], { lang, preferred }: typeof VOICES.en) {
  const prefix = lang.split('-')[0].toLowerCase();
  const inLang = list.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(prefix));
  // Przy kilku wariantach tego samego głosu bierzemy najlepszy: Premium, potem Enhanced, potem zwykły.
  const quality = (v: SpeechSynthesisVoice) => (/premium/i.test(v.name) ? 2 : /enhanced|rozszerzon/i.test(v.name) ? 1 : 0);
  for (const name of preferred) {
    const matches = inLang.filter((v) => v.name.startsWith(name)).sort((a, b) => quality(b) - quality(a));
    if (matches.length) return matches[0];
  }
  const exact = (v: SpeechSynthesisVoice) => v.lang.replace('_', '-').toLowerCase() === lang.toLowerCase();
  return (
    inLang.find((v) => exact(v) && v.localService) ||
    inLang.find((v) => v.localService) ||
    inLang.find(exact) ||
    inLang[0] ||
    null
  );
}

// Czeka na listę głosów i wybiera głos angielski. Zwraca false tylko wtedy, gdy przeglądarka
// podała listę głosów i nie ma na niej angielskiego. Pusta lista (bywa tak na Androidzie)
// nie blokuje gry: wypowiedzi dostają wtedy sam język, a głos dobiera system.
export async function initVoices() {
  if (!synth) return false;
  const choose = (list: SpeechSynthesisVoice[]) => {
    chosen.en = pickVoice(list, VOICES.en);
    debugLog('Głos angielski:', chosen.en?.name ?? '(domyślny systemowy)');
  };
  const first = await waitForVoiceList();
  choose(first);
  // Gdy Chrome dołoży głosy później (np. wariant Enhanced), wybieramy jeszcze raz.
  synth.addEventListener('voiceschanged', () => {
    const list = synth.getVoices();
    const en = list.length ? pickVoice(list, VOICES.en) : null;
    if (en && en.name !== chosen.en?.name) choose(list);
  });
  return Boolean(chosen.en) || first.length === 0;
}

// --- Nagrania (polskie komunikaty) ---------------------------------------------

let playingClip: ReturnType<typeof playAudio> | null = null; // uchwyt playAudio() bieżącego nagrania

// Pobiera nagrania z wyprzedzeniem, żeby zabrzmiały bez opóźnienia.
export function preloadClips(urls: string[]) {
  preloadAudio(urls);
}

async function playClip(url: string, id: number) {
  if (id !== current) return;
  const handle = playAudio(url);
  playingClip = handle;
  await handle.done;
  if (playingClip === handle) playingClip = null;
}

// --- iPhone (WebKit) --------------------------------------------------------------

// Na iPhonie (każda przeglądarka to tam WebKit) synteza mowy ruszy później tylko wtedy,
// gdy pierwsza wypowiedź padła w geście użytkownika. W Chrome na komputerze i Androidzie
// tego nie robimy: natychmiastowe przerwanie takiej wypowiedzi potrafiło zawiesić syntezę.
let unlocking = false; // trwa cicha wypowiedź odblokowująca: nie przerywać jej cancel()

// Wywołać w obsłudze dotknięcia/kliknięcia Start.
export function unlockSpeech() {
  if (!IS_IOS || !synth) return;
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  unlocking = true;
  const done = () => {
    unlocking = false;
    alive.delete(u);
  };
  u.onend = done;
  u.onerror = done;
  setTimeout(done, 2000);
  alive.add(u);
  synth.speak(u);
}

// Przerywa bieżącą wypowiedź.
// Chrome potrafi zawiesić syntezę, gdy cancel() trafia w wypowiedź tuż po jej rozpoczęciu,
// więc nie wołamy cancel(), kiedy nic nie jest mówione ani nie czeka w kolejce.
export function stopSpeaking() {
  current += 1;
  if (synth && !unlocking && (synth.speaking || synth.pending)) synth.cancel();
  if (playingClip) {
    playingClip.stop();
    playingClip = null;
  }
}

function speakOne(text: string, id: number): Promise<void> {
  return new Promise((resolve) => {
    const settings = VOICES.en;
    const u = new SpeechSynthesisUtterance(text);
    u.voice = chosen.en;
    u.lang = chosen.en?.lang || settings.lang;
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

// Odtwarza po kolei części jako jeden komunikat: { clip: url } to polskie nagranie,
// { text } to angielskie słowo z syntezy. Nowy komunikat przerywa poprzedni w całości.
// Zwraca true, jeśli komunikat zabrzmiał do końca, a false, jeśli go przerwano.
export async function say(parts: ({ clip: string } | { text: string; lang?: string })[]) {
  stopSpeaking();
  const id = current;
  for (const part of parts) {
    if (id !== current) return false;
    if ('clip' in part) await playClip(part.clip, id);
    else if (synth) await speakOne(part.text, id);
  }
  return id === current;
}
