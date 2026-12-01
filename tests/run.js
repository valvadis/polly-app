// Testy czystej logiki gry (narzędzie deweloperskie). Uruchomienie: npm test

import { ListeningRound, pickQuestionWords, pickOptions, pickSpeakWords } from '../dist/js/questions.js';
import { isAccepted, tokens } from '../dist/js/matching.js';
import { fileNameFor } from '../dist/js/content.js';

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (err) {
    results.push({ name, ok: false, error: err.message });
  }
}
function assert(condition, message) {
  if (!condition) throw new Error(message);
}

// Powtarzalna losowość: mulberry32.
function seeded(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const topic = (n) => Array.from({ length: n }, (_, i) => ({ en: `w${i}` }));
const SIZES = [4, 5, 7, 9, 10, 11, 20];
const RUNS = 1000;
const QUESTIONS = 10;
const OPTIONS = 4;

// Rozgrywa cały etap i zwraca listę pytań.
function play(words, rng) {
  const round = new ListeningRound(words, { questions: QUESTIONS, options: OPTIONS, rng });
  const log = [];
  while (!round.done) {
    log.push(round.next());
    assert(log.length < 100, 'etap się nie kończy');
  }
  return log;
}

function checkOptions(log, words) {
  for (const q of log) {
    const names = q.options.map((o) => o.en);
    assert(names.length === OPTIONS, `opcji jest ${names.length}, a ma być ${OPTIONS}`);
    assert(new Set(names).size === OPTIONS, `powtórzone opcje: ${names}`);
    assert(names.includes(q.word.en), 'wśród opcji brak poprawnego obrazka');
    assert(names.every((n) => words.some((w) => w.en === n)), 'opcja spoza tematu');
  }
}

function checkNoAdjacent(log) {
  for (let i = 1; i < log.length; i++) {
    assert(log[i].word.en !== log[i - 1].word.en, `słowo ${log[i].word.en} dwa razy z rzędu (pozycja ${i})`);
  }
}

test('zawsze 10 pytań, 4 różne opcje z tematu, nigdy to samo słowo z rzędu', () => {
  for (const n of SIZES) {
    const words = topic(n);
    for (let s = 0; s < RUNS; s++) {
      const log = play(words, seeded(s));
      assert(log.length === QUESTIONS, `temat ${n} słów: ${log.length} pytań`);
      checkOptions(log, words);
      checkNoAdjacent(log);
    }
  }
});

test('temat z co najmniej 10 słowami: 10 różnych słów', () => {
  for (const n of [10, 11, 20]) {
    for (let s = 0; s < RUNS; s++) {
      const picked = pickQuestionWords(topic(n), QUESTIONS, seeded(s));
      assert(new Set(picked.map((w) => w.en)).size === QUESTIONS, `temat ${n}: powtórzone słowa`);
    }
  }
});

test('temat z mniej niż 10 słowami: każde słowo pada co najmniej raz', () => {
  for (const n of [4, 5, 7, 9]) {
    for (let s = 0; s < RUNS; s++) {
      const picked = pickQuestionWords(topic(n), QUESTIONS, seeded(s));
      assert(new Set(picked.map((w) => w.en)).size === n, `temat ${n}: nie wszystkie słowa`);
    }
  }
});

test('opcje w temacie z dokładnie 4 słowami to cały temat', () => {
  const words = topic(4);
  const opts = pickOptions(words[2], words, OPTIONS, seeded(1)).map((o) => o.en).sort();
  assert(opts.join() === 'w0,w1,w2,w3', `opcje: ${opts}`);
});

test('mówienie: 5 różnych słów, a w temacie z 4 słowami cztery', () => {
  for (const n of [4, 5, 10]) {
    for (let s = 0; s < RUNS; s++) {
      const picked = pickSpeakWords(topic(n), 5, seeded(s)).map((w) => w.en);
      assert(picked.length === Math.min(n, 5), `temat ${n}: ${picked.length} obrazków`);
      assert(new Set(picked).size === picked.length, `temat ${n}: powtórzone słowa`);
    }
  }
});

test('normalizacja: małe litery, bez interpunkcji i przedimków, myślnik jak spacja', () => {
  assert(tokens('The Apple!').join() === 'apple', tokens('The Apple!').join());
  assert(tokens("It's an ice-cream.").join() === 'its,ice,cream', tokens("It's an ice-cream.").join());
});

test('nazwa pliku obrazka dla słowa złożonego', () => {
  const name = fileNameFor('  Dining   Room ');
  assert(name === 'dining-room', `nazwa pliku: ${name}`);
});

const MATCH_CASES = [
  // [słowo, accept, warianty rozpoznania, oczekiwany wynik]
  ['apple', [], ['apple'], true],
  ['apple', [], ['APPLE'], true],
  ['apple', [], ['an apple'], true],
  ['apple', [], ['the apple.'], true],
  ['apple', [], ['it is a red apple'], true],
  ['apple', [], ['Apple?'], true],
  ['apple', [], ['apples'], false],
  ['apple', ['apples'], ['apples'], true],
  ['apple', [], ['pineapple'], false],
  ['apple', [], ['banana', 'and apple'], true],
  ['apple', [], [], false],
  ['apple', [], [''], false],
  ['red', ['read'], ['bread'], false],
  ['red', ['read'], ['I read'], true],
  ['ten', ['10'], ['often'], false],
  ['ten', ['10'], ['10'], true],
  ['four', ['4', 'for'], ['for'], true],
  ['four', ['4', 'for'], ['4'], true],
  ['four', [], ['4'], false],
  ['four', ['4'], ['14'], false],
  ['pear', ['pair'], ['a pair'], true],
  ['pear', ['pair'], ['bear'], false],
  ['ice cream', [], ['ice cream'], true],
  ['ice cream', [], ['ice-cream'], true],
  ['ice cream', [], ['cream ice'], false],
  ['ice cream', [], ['ice'], false],
  ['living room', undefined, ['we are in the living room now'], true],
  ['living room', [], ['living', 'room'], false],
  ['living room', [], ['living in a room'], false],
];

test('dopasowanie wypowiedzi: tabela przypadków', () => {
  for (const [en, accept, alts, expected] of MATCH_CASES) {
    const got = isAccepted({ en, accept }, alts);
    assert(got === expected, `"${en}" przy ${JSON.stringify(alts)}: ${got}, a ma być ${expected}`);
  }
});

// --- Wyniki -----------------------------------------------------------------

const failed = results.filter((r) => !r.ok);
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name}${r.ok ? '' : ` — ${r.error}`}`);
console.log(failed.length ? `\nNiezaliczone: ${failed.length} z ${results.length}` : `\nWszystkie zaliczone (${results.length})`);
process.exitCode = failed.length ? 1 : 0;
