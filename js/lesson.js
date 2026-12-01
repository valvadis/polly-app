// Przebieg lekcji: słuchanie → mówienie (pomijane bez mikrofonu) → ekran końca → menu.
// Wyjście domkiem: potwierdzenie obrazkowe, lekcja wstrzymana; „wyjdź” przerywa wszystko naraz.

import { PL_CLIPS, TOPIC_PRELOAD_WAIT_MS } from './config.js';
import { say, stopSpeaking } from './voice.js';
import { playSound, stopSounds } from './sounds.js';
import { runListening } from './listening.js';
import { runSpeaking } from './speaking.js';
import { hideProgress } from './progress.js';
import { preloadTopic } from './content.js';

export class Cancelled extends Error {}

// Jeden przebieg lekcji: wspólny sygnał przerwania i wstrzymanie na czas potwierdzenia wyjścia.
export class LessonRun {
  constructor() {
    this.controller = new AbortController();
    this.paused = false;
    this.pauseCount = 0;
    this.resumeWaiters = [];
    // Co zrobić po powrocie z potwierdzenia (np. powtórzyć bieżące słowo).
    this.onResume = null;
    // Co przerwać przy wstrzymaniu (np. trwający nasłuch mikrofonu).
    this.onPause = null;
  }

  get cancelled() {
    return this.controller.signal.aborted;
  }

  check() {
    if (this.cancelled) throw new Cancelled();
  }

  // Czeka na wywołanie `resolve` przez kod podpięty w `setup(resolve)`; przerywa się przy wyjściu.
  waitFor(setup) {
    this.check();
    return new Promise((resolve, reject) => {
      const onAbort = () => reject(new Cancelled());
      this.controller.signal.addEventListener('abort', onAbort, { once: true });
      setup((value) => {
        this.controller.signal.removeEventListener('abort', onAbort);
        resolve(value);
      });
    });
  }

  wait(ms) {
    return this.waitFor((done) => setTimeout(done, ms));
  }

  waitUnpaused() {
    if (!this.paused) return Promise.resolve(this.check());
    return this.waitFor((done) => this.resumeWaiters.push(done));
  }

  // Krok reakcji gry (wypowiedź albo efekt). Przerwany przez wstrzymanie,
  // powtarza się po powrocie, żeby dziecko nie przegapiło reakcji.
  async step(action) {
    for (;;) {
      await this.waitUnpaused();
      const before = this.pauseCount;
      const ok = await action();
      this.check();
      if (ok || this.pauseCount === before) return ok;
    }
  }

  pause() {
    this.paused = true;
    this.pauseCount += 1;
    stopSpeaking();
    stopSounds();
    this.onPause?.();
  }

  resume() {
    this.paused = false;
    const waiters = this.resumeWaiters.splice(0);
    waiters.forEach((done) => done());
    this.onResume?.();
  }

  cancel() {
    this.controller.abort();
    stopSpeaking();
    stopSounds();
  }
}

const overlay = document.getElementById('confirm-exit');
let show = () => {};
let run = null;
let lastPraise = null;

export function initLesson(options) {
  show = options.show;
  document.getElementById('exit-continue').addEventListener('click', () => {
    overlay.hidden = true;
    run?.resume();
  });
  document.getElementById('exit-leave').addEventListener('click', () => {
    overlay.hidden = true;
    leaveLesson();
  });
}

export async function startLesson(topic) {
  run?.cancel();
  const current = new LessonRun();
  run = current;
  try {
    // Obrazki tematu: zwykle już pobrane po najechaniu na kafelek; czekamy najwyżej chwilę.
    await Promise.race([preloadTopic(topic), new Promise((done) => setTimeout(done, TOPIC_PRELOAD_WAIT_MS))]);
    current.check();
    show('lesson');
    await runListening(topic, current);
    await runSpeaking(topic, current);
    await runEnd(current);
    show('menu');
  } catch (err) {
    if (!(err instanceof Cancelled)) throw err;
  } finally {
    hideProgress();
    if (run === current) run = null;
  }
}

async function runEnd(current) {
  hideProgress();
  show('end');
  const options = PL_CLIPS.praises.filter((p) => p !== lastPraise);
  const praise = options[Math.floor(Math.random() * options.length)];
  lastPraise = praise;
  await current.step(() => say([{ clip: praise }]));
  await current.step(() => playSound('finish'));
  await current.wait(800);
}

// Domek w trakcie lekcji: potwierdzenie i wstrzymanie.
export function requestExit() {
  if (!run || run.paused) return;
  run.pause();
  overlay.hidden = false;
}

// Wyjście bez zapisywania czegokolwiek, powrót do menu.
export function leaveLesson() {
  run?.cancel();
  run = null;
  overlay.hidden = true;
  show('menu');
}
