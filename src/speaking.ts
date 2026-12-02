// Speaking practice. Show a picture for the child to name and give gentle feedback when recognition fails.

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

// The microphone is idle when clickable, listening during input, and busy during feedback.
function setMic(state: 'idle' | 'listening' | 'busy') {
  mic.dataset.state = state;
  mic.disabled = state !== 'idle';
}

// Finish after all pictures, or immediately if speech recognition is unavailable.
export async function runSpeaking(topic: Topic, run: LessonRun) {
  const problem = recognitionProblem();
  if (problem) {
    debugLog('Skipping speaking practice:', problem);
    return;
  }
  const words = pickSpeakWords(topic.words, SPEAK_PICTURES);
  box.hidden = false;
  setMic('busy');
  try {
    for (const [index, word] of words.entries()) {
      const pronunciation = { text: word.en, lang: 'en' } as const;
      picture.src = word.image;
      // Reveal the caption after an accepted answer or a second unsuccessful attempt.
      caption.textContent = word.en;
      caption.classList.remove('shown');
      setProgress(index, words.length);
      let failures = 0;

      // Give the Polish instruction only for the first picture.
      if (index === 0) say([{ text: PL_TEXTS.speakIntro, lang: 'pl' }]);

      for (;;) {
        await run.waitUnpaused();
        setMic('idle');
        // Start recognition during the microphone click gesture.
        const attempt = await run.waitFor<ReturnType<typeof listenOnce>>((done) => {
          mic.onclick = () => {
            if (mic.disabled) return;
            mic.onclick = null;
            stopSpeaking(); // Keep the microphone from picking up the game's speech.
            setMic('busy');
            done(listenOnce({ onListening: () => setMic('listening') }));
          };
        });
        // Opening the exit dialog or leaving the lesson stops recognition.
        run.onPause = () => attempt.stop();
        let outcome;
        try {
          outcome = await run.waitFor<RecognitionOutcome>((done) => attempt.result.then(done));
        } finally {
          run.onPause = null;
          if (run.cancelled) attempt.stop();
        }
        setMic('busy');

        if (outcome.status === 'stopped') continue; // Opening the exit dialog does not use up an attempt.
        if (outcome.status === 'unavailable') {
          debugLog('Skipping the rest of speaking practice:', outcome.reason);
          return;
        }
        if (outcome.status === 'heard' && isAccepted(word, outcome.alternatives)) {
          caption.classList.add('shown'); // Reveal the caption for an accepted answer.
          setProgress(index + 1, words.length);
          await run.step(() => playSound('success'));
          await run.step(() => say([pronunciation]));
          await run.wait(400);
          break;
        }
        failures += 1;
        await run.step(() => playSound('mistake'));
        if (failures < 2) {
          // Ask the child to try again without judging their pronunciation.
          await run.step(() => say([{ text: PL_TEXTS.tryAgain, lang: 'pl' }]));
          continue;
        }
        // After the second unsuccessful attempt, show the caption, pronounce the word, and move on.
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
