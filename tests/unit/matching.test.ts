import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isAccepted, tokens } from '../../src/matching.js';

test('normalization lowercases words, removes punctuation and articles, and splits hyphenated words', () => {
  assert.deepEqual(tokens('The Apple!'), ['apple']);
  assert.deepEqual(tokens("It's an ice-cream."), ['its', 'ice', 'cream']);
});

type MatchCase = [word: string, accept: string[] | undefined, alternatives: string[], expected: boolean];

const MATCH_CASES: MatchCase[] = [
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

test('recognized alternatives match whole words and accepted phrases', () => {
  for (const [en, accept, alts, expected] of MATCH_CASES) {
    const got = isAccepted({ en, accept }, alts);
    assert.equal(got, expected, `Matching "${en}" against ${JSON.stringify(alts)}`);
  }
});
