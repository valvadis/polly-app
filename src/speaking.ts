// Etap lekcji „widzisz, mówisz” na ekranie.
// Ocena jest łagodna: gra nigdy nie mówi wprost, że dziecko powiedziało źle.

import type { Topic } from './types.js';
import type { LessonRun } from './lesson.js';
import type { RecognitionOutcome } from './recognition.js';
import { SPEAK_PICTURES, PL_TEXTS } from './config.js';
import { pickSpeakWords } from './questions.js';
import { isAccepted } from './matching.js';
import { listenOnce, recognitionProblem } from './recognition.js';
import { debugLog } from './debug.js';
import { say, stopSpeaking } from './voice.js';
import { playSound } from './sounds.js';
import { setProgress } from './progress.js';

const box = document.getElementById('speaking')!;
const picture = document.querySelector<HTMLImageElement>('#speak-picture')!;
const caption = document.getElementById('speak-caption')!;
const mic = document.querySelector<HTMLButtonElement>('#mic')!;

// Stan przycisku: 'idle' (można kliknąć), 'listening' (gra słucha), 'busy' (reakcja gry).
function setMic(state: 'idle' | 'listening' | 'busy') {
  mic.dataset.state = state;
  mic.disabled = state !== 'idle';
}

// Zwraca po przejściu wszystkich obrazków albo od razu, gdy mówienie jest niedostępne.
export async function runSpeaking(topic: Topic, run: LessonRun) {
  const problem = recognitionProblem();
  if (problem) {
    debugLog('Pomijam mówienie:', problem);
    return;
  }
  const words = pickSpeakWords(topic.words, SPEAK_PICTURES);
  box.hidden = false;
  setMic('busy');
  try {
    for (const [index, word] of words.entries()) {
      const pronunciation = { text: word.en, lang: 'en' } as const;
      picture.src = word.image;
      // Napis z nazwą pojawia się dopiero po dobrej odpowiedzi albo po drugiej nieudanej próbie.
      caption.textContent = word.en;
      caption.classList.remove('shown');
      setProgress(index, words.length);
      let failures = 0;

      // Polskie polecenie tylko przy pierwszym obrazku.
      if (index === 0) say([{ text: PL_TEXTS.speakIntro, lang: 'pl' }]);

      for (;;) {
        await run.waitUnpaused();
        setMic('idle');
        // Nasłuch startuje w obsłudze kliknięcia mikrofonu.
        const attempt = await run.waitFor<ReturnType<typeof listenOnce>>((done) => {
          mic.onclick = () => {
            if (mic.disabled) return;
            mic.onclick = null;
            stopSpeaking(); // mikrofon nie może słyszeć gry
            setMic('busy');
            done(listenOnce({ onListening: () => setMic('listening') }));
          };
        });
        // Wyjście albo potwierdzenie wyjścia przerywa nasłuch.
        run.onPause = () => attempt.stop();
        let outcome;
        try {
          outcome = await run.waitFor<RecognitionOutcome>((done) => attempt.result.then(done));
        } finally {
          run.onPause = null;
          if (run.cancelled) attempt.stop();
        }
        setMic('busy');

        if (outcome.status === 'stopped') continue; // potwierdzenie wyjścia: próba się nie liczy
        if (outcome.status === 'unavailable') {
          debugLog('Mówienie niedostępne:', outcome.reason, '— pomijam resztę etapu.');
          return;
        }
        if (outcome.status === 'heard' && isAccepted(word, outcome.alternatives)) {
          caption.classList.add('shown'); // napis po dobrej odpowiedzi
          setProgress(index + 1, words.length);
          await run.step(() => playSound('success'));
          await run.step(() => say([pronunciation]));
          await run.wait(400);
          break;
        }
        failures += 1;
        await run.step(() => playSound('mistake'));
        if (failures < 2) {
          // Neutralna prośba o powtórzenie.
          await run.step(() => say([{ text: PL_TEXTS.tryAgain, lang: 'pl' }]));
          continue;
        }
        // Druga nieudana próba: napis, wzorcowa wymowa i dalej.
        caption.classList.add('shown');
        setProgress(index + 1, words.length);
        await run.step(() => say([pronunciation]));
        await run.wait(600);
        break;
      }
    }
  } finally {
    mic.onclick = null;
    setMic('busy');
    box.hidden = true;
  }
}
