// Czysta logika etapu słuchania: bez DOM i bez API przeglądarki.
// Losowość podawana z zewnątrz (rng), żeby dało się ją testować.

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

// Słowa do kolejnych pytań. Przy co najmniej `count` słowach: losowe, bez powtórzeń.
// Przy mniejszej liczbie: kolejne przetasowane komplety wszystkich słów,
// bez tego samego słowa dwa razy z rzędu (także na styku kompletów).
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

// Obrazki do wyboru: poprawne słowo i (count - 1) innych słów z tematu, w losowej kolejności.
export function pickOptions<T extends Word>(word: T, words: readonly T[], count: number, rng = Math.random) {
  const others = shuffle(words.filter((w) => !same(w, word)), rng).slice(0, count - 1);
  return shuffle([word, ...others], rng);
}

// Obrazki do nazwania w etapie mówienia: różne słowa z całego tematu,
// `count` albo tyle, ile temat ma słów, jeśli ma ich mniej.
export function pickSpeakWords<T>(words: readonly T[], count: number, rng = Math.random) {
  return shuffle(words, rng).slice(0, count);
}

interface ListeningOptions {
  questions: number;
  options: number;
  rng?: () => number;
}

// Przebieg etapu słuchania: zawsze `questions` pytań. Zła odpowiedź niczego nie dokłada,
// bo dziecko klika do skutku w tym samym pytaniu.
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
    if (!word) throw new Error('Brak kolejnego pytania.');
    return { word, options: pickOptions(word, this.words, this.optionCount, this.rng) };
  }
}
