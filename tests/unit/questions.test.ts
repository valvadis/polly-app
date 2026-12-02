import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ListeningRound, pickOptions, pickQuestionWords, pickSpeakWords } from '../../src/questions.js';
import type { Word } from '../../src/types.js';

// Mulberry32 gives each test run a reproducible sequence.
function seeded(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const topic = (n: number): Word[] => Array.from({ length: n }, (_, i) => ({ en: `w${i}` }));
const SIZES = [4, 5, 7, 9, 10, 11, 20];
const RUNS = 1000;
const QUESTIONS = 10;
const OPTIONS = 4;

// Play through the listening stage and collect its questions.
function play(words: Word[], rng: () => number) {
  const round = new ListeningRound(words, { questions: QUESTIONS, options: OPTIONS, rng });
  const log = [];
  while (!round.done) {
    log.push(round.next());
    assert(log.length < 100, 'The listening stage never ends');
  }
  return log;
}

function checkOptions(log: ReturnType<typeof play>, words: Word[]) {
  for (const q of log) {
    const names = q.options.map((o) => o.en);
    assert(names.length === OPTIONS, `Expected ${OPTIONS} choices, got ${names.length}`);
    assert(new Set(names).size === OPTIONS, `Duplicate choices in ${names}`);
    assert(names.includes(q.word.en), 'The choices are missing the correct picture');
    assert(names.every((n) => words.some((w) => w.en === n)), 'A choice comes from another topic');
  }
}

function checkNoAdjacent(log: ReturnType<typeof play>) {
  for (let i = 1; i < log.length; i++) {
    assert(log[i].word.en !== log[i - 1].word.en, `Word "${log[i].word.en}" repeated at index ${i}`);
  }
}

test('listening has ten questions, four distinct choices from the topic, and no consecutive repeats', () => {
  for (const n of SIZES) {
    const words = topic(n);
    for (let s = 0; s < RUNS; s++) {
      const log = play(words, seeded(s));
      assert(log.length === QUESTIONS, `A topic of ${n} words produced ${log.length} questions`);
      checkOptions(log, words);
      checkNoAdjacent(log);
    }
  }
});

test('a topic with at least ten words yields ten distinct question words', () => {
  for (const n of [10, 11, 20]) {
    for (let s = 0; s < RUNS; s++) {
      const picked = pickQuestionWords(topic(n), QUESTIONS, seeded(s));
      assert(new Set(picked.map((w) => w.en)).size === QUESTIONS, `Repeated words in a topic of size ${n}`);
    }
  }
});

test('a topic with fewer than ten words uses every word at least once', () => {
  for (const n of [4, 5, 7, 9]) {
    for (let s = 0; s < RUNS; s++) {
      const picked = pickQuestionWords(topic(n), QUESTIONS, seeded(s));
      assert(new Set(picked.map((w) => w.en)).size === n, `Missing words in a topic of size ${n}`);
    }
  }
});

test('the choices cover the whole topic when it has exactly four words', () => {
  const words = topic(4);
  const opts = pickOptions(words[2], words, OPTIONS, seeded(1)).map((o) => o.en).sort();
  assert.deepEqual(opts, ['w0', 'w1', 'w2', 'w3']);
});

test('speaking uses five distinct words or all four in a four-word topic', () => {
  for (const n of [4, 5, 10]) {
    for (let s = 0; s < RUNS; s++) {
      const picked = pickSpeakWords(topic(n), 5, seeded(s)).map((w) => w.en);
      assert(picked.length === Math.min(n, 5), `A topic of ${n} words produced ${picked.length} pictures`);
      assert(new Set(picked).size === picked.length, `Repeated words in a topic of size ${n}`);
    }
  }
});
