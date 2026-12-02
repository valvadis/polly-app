// A lesson runs through listening, speaking (when a microphone is available), and the End screen before
// returning to the menu. Home pauses the lesson for confirmation. Leaving cancels all pending work.

import type { ScreenName, Topic } from './types.js';
import { PL_TEXTS, TOPIC_PRELOAD_WAIT_MS } from './config.js';
import { say, stopSpeaking } from './voice.js';
import { playSound, stopSounds } from './sounds.js';
import { runListening } from './listening.js';
import { runSpeaking } from './speaking.js';
import { hideProgress } from './progress.js';
import { preloadTopic } from './content.js';

export class Cancelled extends Error {}

// One lesson shares an abort signal and pauses while the exit dialog is open.
export class LessonRun {
  private readonly controller = new AbortController();
  paused = false;
  private pauseCount = 0;
  private resumeWaiters: Array<() => void> = [];
  // Restore the current prompt after the child dismisses the exit dialog.
  onResume: (() => void) | null = null;
  // Interrupt active input, such as microphone recognition, when the lesson pauses.
  onPause: (() => void) | null = null;

  get cancelled() {
    return this.controller.signal.aborted;
  }

  check() {
    if (this.cancelled) throw new Cancelled();
  }

  // Wait for the callback passed to setup() to resolve the operation. Leaving the lesson aborts the wait.
  waitFor<T>(setup: (done: (value: T) => void) => void): Promise<T> {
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

  wait(ms: number) {
    return this.waitFor<void>((done) => setTimeout(done, ms));
  }

  waitUnpaused() {
    if (!this.paused) return Promise.resolve(this.check());
    return this.waitFor<void>((done) => this.resumeWaiters.push(done));
  }

  // Replay a speech or sound step interrupted by the exit dialog so the child hears it after resuming.
  async step(action: () => Promise<boolean>) {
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

const overlay = document.getElementById('confirm-exit')!;
let show: (screen: ScreenName) => void = () => {};
let run: LessonRun | null = null;
let lastPraise: string | null = null;

export function initLesson(options: { show: (screen: ScreenName) => void }) {
  show = options.show;
  document.getElementById('exit-continue')!.addEventListener('click', () => {
    overlay.hidden = true;
    run?.resume();
  });
  document.getElementById('exit-leave')!.addEventListener('click', () => {
    overlay.hidden = true;
    leaveLesson();
  });
}

export async function startLesson(topic: Topic) {
  run?.cancel();
  const current = new LessonRun();
  run = current;
  try {
    // Hovering over the tile usually preloads the pictures. Limit the wait if they are still loading.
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

async function runEnd(current: LessonRun) {
  hideProgress();
  show('end');
  const options = PL_TEXTS.praises.filter((p) => p !== lastPraise);
  const praise = options[Math.floor(Math.random() * options.length)];
  lastPraise = praise;
  await current.step(() => say([{ text: praise, lang: 'pl' }]));
  await current.step(() => playSound('finish'));
  await current.wait(800);
}

// Pause the lesson while the exit dialog is open.
export function requestExit() {
  if (!run || run.paused) return;
  run.pause();
  overlay.hidden = false;
}

// Return to the menu and discard the lesson.
export function leaveLesson() {
  run?.cancel();
  run = null;
  overlay.hidden = true;
  show('menu');
}
