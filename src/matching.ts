// Evaluate spoken answers independently of the DOM and browser APIs. Accept a recognition alternative
// that contains the expected word or an accept entry as a sequence of whole words. Ignore case,
// punctuation, articles (a, an, the), and surrounding words.

import type { Word } from './types.js';
const ARTICLES = new Set(['a', 'an', 'the']);

// Split into lowercase words, treating hyphens as spaces and removing punctuation and articles.
export function tokens(text: string) {
  return String(text)
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(' ')
    .filter((t) => t && !ARTICLES.has(t));
}

function containsSequence(haystack: string[], needle: string[]) {
  if (needle.length === 0 || needle.length > haystack.length) return false;
  for (let i = 0; i + needle.length <= haystack.length; i++) {
    if (needle.every((t, j) => haystack[i + j] === t)) return true;
  }
  return false;
}

// Check the expected English word and its accepted forms against the recognition alternatives.
export function isAccepted(word: Word, alternatives: string[]) {
  const expected = [word.en, ...(word.accept || [])].map(tokens).filter((t) => t.length > 0);
  return alternatives.some((alt) => {
    const heard = tokens(alt);
    return expected.some((exp) => containsSequence(heard, exp));
  });
}
