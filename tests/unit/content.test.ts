import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileNameFor, loadContent } from '../../src/content.js';

test('nazwa pliku obrazka dla słowa złożonego', () => {
  assert.equal(fileNameFor('  Dining   Room '), 'dining-room');
});

test('błąd składni słownika daje komunikat o pliku treści', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('{'));
  await assert.rejects(loadContent(), /content\.json.*błąd składni/);
});

test('słownik bez tablicy tematów daje komunikat o brakującym polu', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ topics: {} }));
  await assert.rejects(loadContent(), /brakuje listy "topics"/);
});
