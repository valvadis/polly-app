import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileNameFor, loadContent } from '../../src/content.js';

test('a multiword phrase maps to a lowercase, hyphenated picture filename', () => {
  assert.equal(fileNameFor('  Dining   Room '), 'dining-room');
});

test('invalid dictionary JSON reports the content filename to the parent', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('{'));
  await assert.rejects(loadContent(), /content\.json.*błąd składni/);
});

test('a dictionary without a topics array reports the missing field to the parent', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ topics: {} }));
  await assert.rejects(loadContent(), /brakuje listy "topics"/);
});
