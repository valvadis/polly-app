import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { CONTENT_URL, IMAGES_DIR, LISTEN_OPTIONS, PL_CLIPS, topicNameClip } from '../../src/config.js';
import { fileNameFor } from '../../src/content.js';
import { pickOptions } from '../../src/questions.js';
import type { Word } from '../../src/types.js';

async function readTopics(): Promise<{ id: string; words: Word[] }[]> {
  const content = JSON.parse(await readFile(join('dist', CONTENT_URL), 'utf8'));
  assert.ok(Array.isArray(content.topics) && content.topics.length > 0, 'W wydaniu brakuje tematów');
  return content.topics;
}

test('każde słowo z wydania daje pytanie z czterema różnymi obrazkami', async () => {
  for (const { id, words } of await readTopics()) {
    const dir = join('dist', IMAGES_DIR, id);
    // Porównanie nazw rozróżnia wielkość liter także na macOS.
    const entries = await readdir(dir, { withFileTypes: true });
    const files = new Set(entries.filter(entry => entry.isFile()).map(entry => entry.name));
    assert.ok(files.has('_topic.png'), `Brak ikony w ${dir}`);
    assert.ok(words.length >= LISTEN_OPTIONS, `Za mało odpowiedzi w temacie ${id}`);

    for (const word of words) {
      const options = pickOptions(word, words, LISTEN_OPTIONS, () => 0.5);
      const images = options.map(option => `${fileNameFor(option.en)}.png`);
      assert.equal(new Set(images).size, LISTEN_OPTIONS, `Niepełny zestaw obrazków dla ${id}/${word.en}`);
      for (const image of images) assert.ok(files.has(image), `Brak pliku ${dir}/${image}`);
    }
  }
});

test('nagrania polskich poleceń, pochwał i nazw tematów są w wydaniu', async () => {
  const topics = await readTopics();
  const clips = [
    PL_CLIPS.listenIntro, PL_CLIPS.speakIntro, PL_CLIPS.tryAgain,
    ...PL_CLIPS.praises,
    ...topics.map(topic => topicNameClip(topic.id)),
  ];
  for (const clip of clips) {
    const file = join('dist', decodeURIComponent(clip));
    const info = await stat(file);
    assert.ok(info.isFile() && info.size > 0, `Brak nagrania w ${file}`);
  }
});
