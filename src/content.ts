// Load the dictionary, check which words and topics have pictures, and fetch pictures when needed.

import type { Topic } from './types.js';
import { CONTENT_URL, IMAGES_DIR, MIN_WORDS_PER_TOPIC } from './config.js';

export class ContentError extends Error {}

// The dictionary is readable, but no topic passed picture validation.
export class ValidationError extends ContentError {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

// Word image filenames use lowercase letters and hyphens for spaces.
export function fileNameFor(word: string) {
  return word.trim().toLowerCase().replace(/\s+/g, '-');
}

function loadImage(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

// A HEAD request checks for the picture without downloading it. Try loading the image if HEAD
// is unsupported (for example, HTTP 405) or the request fails.
async function imageExists(url: string) {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    if (response.ok) return true;
    if (response.status === 404 || response.status === 410) return false;
  } catch {
    // Fall through to the image load.
  }
  return loadImage(url);
}

// Fetch each URL once and keep its Image in memory. Each result indicates whether that picture loaded.
const preloaded = new Map<string, { img: HTMLImageElement; ready: Promise<boolean> }>();

export function preloadImages(urls: string[]) {
  return Promise.all(
    urls.map((url) => {
      if (!preloaded.has(url)) {
        const img = new Image();
        img.src = url;
        preloaded.set(url, { img, ready: img.decode().then(() => true, () => false) });
      }
      return preloaded.get(url)!.ready;
    })
  );
}

// Start loading the topic's pictures on hover or when the lesson begins.
export function preloadTopic(topic: Topic) {
  return preloadImages(topic.words.map((word) => word.image));
}

async function fetchContent(): Promise<unknown> {
  let response;
  try {
    // Bypass the cache so newly added words are available right away.
    response = await fetch(CONTENT_URL, { cache: 'no-store' });
  } catch (err) {
    throw new ContentError(
      `Nie udało się pobrać pliku ${CONTENT_URL}. ` +
      'Grę trzeba otworzyć przez serwer (http://localhost albo https://), a nie bezpośrednio z dysku.'
    );
  }
  if (!response.ok) {
    throw new ContentError(`Nie udało się pobrać pliku ${CONTENT_URL} (błąd ${response.status}).`);
  }
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new ContentError(`Plik ${CONTENT_URL} ma błąd składni: ${err instanceof Error ? err.message : String(err)}`);
  }
}

// Check the dictionary structure before fetching any pictures.
export async function loadContent(): Promise<{ topics: unknown[] }> {
  const data = await fetchContent();
  if (!isRecord(data) || !Array.isArray(data.topics)) {
    throw new ContentError(`W pliku ${CONTENT_URL} brakuje listy "topics".`);
  }
  return { topics: data.topics };
}

// Validate word pictures with HEAD requests. A playable topic needs its icon and at least
// MIN_WORDS_PER_TOPIC words with pictures.
export async function validateTopics(data: { topics: unknown[] }): Promise<Topic[]> {
  const checks = data.topics.map(async (topic, index) => {
    if (!isRecord(topic) || typeof topic.id !== 'string' || typeof topic.name_pl !== 'string' || !Array.isArray(topic.words)) {
      console.warn(`Skipping topic #${index + 1} because "id", "name_pl", or "words" is missing or invalid.`);
      return null;
    }
    const dir = `${IMAGES_DIR}/${encodeURIComponent(topic.id)}`;
    const icon = `${dir}/_topic.png`;

    const wordChecks = topic.words.map(async (word: unknown) => {
      if (!isRecord(word) || typeof word.en !== 'string' || !word.en.trim()) {
        console.warn(`Skipping a word in topic "${topic.id}" because its "en" field is missing or empty.`);
        return null;
      }
      const image = `${dir}/${encodeURIComponent(fileNameFor(word.en))}.png`;
      if (!(await imageExists(image))) {
        console.warn(`Skipping "${word.en}" in topic "${topic.id}" because its picture is missing (${image}).`);
        return null;
      }
      const accept = Array.isArray(word.accept) ? word.accept.filter((a) => typeof a === 'string') : [];
      return { en: word.en.trim(), accept, image };
    });

    // Fetch the icon now to check it and have it ready for the menu.
    const iconCheck = preloadImages([icon]).then(([ok]) => ok);
    const [hasIcon, ...words] = await Promise.all([iconCheck, ...wordChecks]);
    const playable = words.filter(value => value !== null);

    if (!hasIcon) {
      console.warn(`Hiding topic "${topic.id}" because its icon is missing (${icon}).`);
      return null;
    }
    if (playable.length < MIN_WORDS_PER_TOPIC) {
      console.warn(`Hiding topic "${topic.id}" because only ${playable.length} words have pictures.`);
      return null;
    }
    return { id: topic.id, namePl: topic.name_pl, icon, words: playable };
  });

  const topics = (await Promise.all(checks)).filter(value => value !== null);
  if (topics.length === 0) {
    throw new ValidationError(
      `Żaden temat nie nadaje się do gry. Każdy temat potrzebuje ikony ${IMAGES_DIR}/<id>/_topic.png ` +
      `i co najmniej ${MIN_WORDS_PER_TOPIC} słów z obrazkami. Szczegóły w konsoli przeglądarki.`
    );
  }
  return topics;
}
