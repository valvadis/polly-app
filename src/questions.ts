// Choose lesson words without using the DOM or browser APIs. Tests can pass a seeded rng.

import type { Word } from './types.js';
const same = (a: Word | undefined, b: Word | undefined) => a !== undefined && b !== undefined && a.en === b.en;

export function shuffle<T>(items: readonly T[], rng = Math.random) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Draw without replacement when the topic has at least count words. For smaller topics, shuffle
// all the words again for each pass and avoid adjacent repeats, including across passes.
export function pickQuestionWords<T extends Word>(words: readonly T[], count: number, rng = Math.random) {
  if (words.length >= count) return shuffle(words, rng).slice(0, count);
  const result: T[] = [];
  while (result.length < count) {
    const round = shuffle(words, rng);
    if (round.length > 1 && same(round[0], result[result.length - 1])) {
      [round[0], round[1]] = [round[1], round[0]];
    }
    result.push(...round);
  }
  return result.slice(0, count);
}

// Shuffle the correct word with count - 1 other words from the same topic.
export function pickOptions<T extends Word>(word: T, words: readonly T[], count: number, rng = Math.random) {
  const others = shuffle(words.filter((w) => !same(w, word)), rng).slice(0, count - 1);
  return shuffle([word, ...others], rng);
}

// Choose distinct words for speaking practice, up to count or the number of words in the topic.
export function pickSpeakWords<T>(words: readonly T[], count: number, rng = Math.random) {
  return shuffle(words, rng).slice(0, count);
}

interface ListeningOptions {
  questions: number;
  options: number;
  rng?: () => number;
}

// A listening stage has a fixed number of questions. After a mistake the child tries the same question again.
export class ListeningRound<T extends Word> {
  readonly total: number;
  private readonly queue: T[];
  private readonly optionCount: number;
  private readonly rng: () => number;

  constructor(private readonly words: readonly T[], { questions, options, rng = Math.random }: ListeningOptions) {
    this.optionCount = options;
    this.rng = rng;
    this.queue = pickQuestionWords(words, questions, rng);
    this.total = this.queue.length;
  }

  get done() {
    return this.queue.length === 0;
  }

  next() {
    const word = this.queue.shift();
    if (!word) throw new Error('No more questions in this round.');
    return { word, options: pickOptions(word, this.words, this.optionCount, this.rng) };
  }
}
