// Etap lekcji „słyszysz, klikasz” na ekranie.

import type { Topic, PictureWord } from './types.js';
import type { LessonRun } from './lesson.js';
import { LISTEN_OPTIONS, LISTEN_QUESTIONS, ANSWER_ARM_DELAY_MS, PL_TEXTS } from './config.js';
import { ListeningRound } from './questions.js';
import { say, stopSpeaking } from './voice.js';
import { playSound } from './sounds.js';
import { setProgress } from './progress.js';

const box = document.getElementById('listening')!;
const speaker = document.querySelector<HTMLButtonElement>('#speaker')!;
const answers = document.getElementById('answers')!;

let locked = true;
let currentWord: PictureWord | null = null;

function setLocked(value: boolean) {
  locked = value;
  answers.classList.toggle('locked', value);
  speaker.disabled = value;
}

// Głośnik powtarza słowo bez limitu; nowa wypowiedź przerywa poprzednią, więc nic się nie kolejkuje.
speaker.addEventListener('click', () => {
  if (!locked && currentWord) say([{ text: currentWord.en, lang: 'en' }]);
});

function renderOptions(options: PictureWord[]) {
  const buttons = options.map((word) => {
    const button = document.createElement('button');
    button.className = 'answer';
    button.setAttribute('aria-label', word.en);
    const img = document.createElement('img');
    img.src = word.image;
    img.alt = '';
    img.draggable = false;
    const caption = document.createElement('span');
    caption.className = 'word-caption';
    caption.textContent = word.en;
    button.append(img, caption);
    return button;
  });
  answers.replaceChildren(...buttons);
  return buttons;
}

export async function runListening(topic: Topic, run: LessonRun) {
  const round = new ListeningRound(topic.words, { questions: LISTEN_QUESTIONS, options: LISTEN_OPTIONS });
  box.hidden = false;
  let first = true;
  let answered = 0;
  const showProgress = () => setProgress(answered, round.total);
  try {
    while (!round.done) {
      await run.waitUnpaused();
      const question = round.next();
      showProgress();
      const word = question.word;
      const pronunciation = { text: word.en, lang: 'en' } as const;
      currentWord = word;
      setLocked(true);
      const buttons = renderOptions(question.options);
      const correctButton = buttons[question.options.indexOf(word)];

      // Polskie polecenie tylko przed pierwszym pytaniem; potem od razu angielskie słowo.
      say(first ? [{ text: PL_TEXTS.listenIntro, lang: 'pl' }, pronunciation] : [pronunciation]);
      first = false;
      run.onResume = () => say([pronunciation]);

      // Krótka chwila przed odblokowaniem, żeby rozpędzone kliknięcie nie trafiło w nowe pytanie.
      await run.wait(ANSWER_ARM_DELAY_MS);

      // Dziecko klika do skutku: po złej odpowiedzi gra powtarza słowo i czeka dalej.
      for (;;) {
        setLocked(false);
        run.onResume = () => say([pronunciation]);
        const chosen = await run.waitFor<HTMLButtonElement>((done) => {
          for (const b of buttons) b.onclick = () => !locked && done(b);
        });

        // Blokada do końca reakcji gry.
        setLocked(true);
        run.onResume = null;
        stopSpeaking();

        if (chosen === correctButton) {
          correctButton.classList.add('correct');
          answered += 1;
          showProgress();
          await run.step(() => playSound('success'));
          await run.wait(400);
          break;
        }
        await run.step(() => playSound('mistake'));
        await run.step(() => say([pronunciation]));
      }
    }
  } finally {
    run.onResume = null;
    currentWord = null;
    setLocked(true);
    box.hidden = true;
  }
}
