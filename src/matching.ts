// Czysta logika oceny wypowiedzi w etapie mówienia: bez DOM i bez API przeglądarki.
//
// Odpowiedź jest uznana, jeśli oczekiwane słowo (albo któryś zapis z `accept`)
// występuje jako całe wyrazy w którymkolwiek wariancie rozpoznania.
// Wielkość liter, interpunkcja, przedimki (a, an, the) i dodatkowe słowa są ignorowane.

import type { Word } from './types.js';
const ARTICLES = new Set(['a', 'an', 'the']);

// Tekst → lista wyrazów: małe litery, bez interpunkcji, myślnik jak spacja, bez przedimków.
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

// word: { en, accept: [] }, alternatives: lista tekstów z rozpoznawania mowy.
export function isAccepted(word: Word, alternatives: string[]) {
  const expected = [word.en, ...(word.accept || [])].map(tokens).filter((t) => t.length > 0);
  return alternatives.some((alt) => {
    const heard = tokens(alt);
    return expected.some((exp) => containsSequence(heard, exp));
  });
}
