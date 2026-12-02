import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { CONTENT_URL, IMAGES_DIR, LISTEN_OPTIONS } from '../../src/config.js';
import { fileNameFor } from '../../src/content.js';
import { pickOptions } from '../../src/questions.js';
import type { Word } from '../../src/types.js';

async function readTopics(): Promise<{ id: string; name_pl: string; words: Word[] }[]> {
  const content = JSON.parse(await readFile(join('dist', CONTENT_URL), 'utf8'));
  assert.ok(Array.isArray(content.topics) && content.topics.length > 0, 'The built dictionary has no topics');
  return content.topics;
}

test('each word in the built dictionary produces a question with four distinct pictures', async () => {
  for (const { id, words } of await readTopics()) {
    const dir = join('dist', IMAGES_DIR, id);
    // Comparing directory entries keeps filename checks case-sensitive on macOS too.
    const entries = await readdir(dir, { withFileTypes: true });
    const files = new Set(entries.filter(entry => entry.isFile()).map(entry => entry.name));
    assert.ok(files.has('_topic.png'), `Missing topic icon in ${dir}`);
    assert.ok(words.length >= LISTEN_OPTIONS, `Too few answer choices in topic ${id}`);

    for (const word of words) {
      const options = pickOptions(word, words, LISTEN_OPTIONS, () => 0.5);
      const images = options.map(option => `${fileNameFor(option.en)}.png`);
      assert.equal(new Set(images).size, LISTEN_OPTIONS, `Incomplete set of pictures for ${id}/${word.en}`);
      for (const image of images) assert.ok(files.has(image), `Missing file ${dir}/${image}`);
    }
  }
});

test('each topic in the built dictionary has a name for the Polish voice to read', async () => {
  for (const topic of await readTopics()) {
    assert.match(topic.name_pl, /\S/, `Missing Polish name for topic ${topic.id}`);
  }
});
