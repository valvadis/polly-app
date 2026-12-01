// Wczytanie pliku treści, sprawdzenie, które słowa i tematy mają obrazki,
// oraz doczytywanie obrazków dopiero wtedy, gdy są potrzebne.

import type { Topic } from './types.js';
import { CONTENT_URL, IMAGES_DIR, MIN_WORDS_PER_TOPIC } from './config.js';

export class ContentError extends Error {}

// Plik treści jest poprawny, ale żaden temat nie przechodzi sprawdzenia obrazków.
export class ValidationError extends ContentError {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

// Nazwa pliku ze słowa: małe litery, spacje zamienione na myślniki.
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

// Czy obrazek istnieje: zapytanie HEAD zwraca same nagłówki, bez pobierania obrazka.
// Gdy serwer nie obsługuje HEAD (np. 405) albo zawiedzie sieć, sprawdzamy, ładując obrazek.
async function imageExists(url: string) {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    if (response.ok) return true;
    if (response.status === 404 || response.status === 410) return false;
  } catch {
    // niżej: sprawdzenie przez załadowanie obrazka
  }
  return loadImage(url);
}

// Doczytywanie obrazków: każdy adres pobieramy raz, a obiekty Image trzymamy,
// żeby przeglądarka nie wyrzuciła ich z pamięci. Zwraca listę: true = obrazek wczytany.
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

// Obrazki jednego tematu: pobierane przy najechaniu na kafelek albo na starcie lekcji.
export function preloadTopic(topic: Topic) {
  return preloadImages(topic.words.map((word) => word.image));
}

async function fetchContent(): Promise<unknown> {
  let response;
  try {
    // Plik treści zawsze z sieci, żeby dopisane słowa były widoczne od razu.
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

// Pobiera i sprawdza plik treści (bez obrazków).
export async function loadContent(): Promise<{ topics: unknown[] }> {
  const data = await fetchContent();
  if (!isRecord(data) || !Array.isArray(data.topics)) {
    throw new ContentError(`W pliku ${CONTENT_URL} brakuje listy "topics".`);
  }
  return { topics: data.topics };
}

// Zwraca tematy gotowe do gry: tylko słowa z obrazkami
// i tylko tematy z ikoną oraz co najmniej MIN_WORDS_PER_TOPIC słowami.
// Istnienie obrazków sprawdza zapytaniami HEAD, więc niczego jeszcze nie pobiera.
export async function validateTopics(data: { topics: unknown[] }): Promise<Topic[]> {
  const checks = data.topics.map(async (topic, index) => {
    if (!isRecord(topic) || typeof topic.id !== 'string' || typeof topic.name_pl !== 'string' || !Array.isArray(topic.words)) {
      console.warn(`Temat nr ${index + 1}: brak "id", "name_pl" albo "words", pomijam.`);
      return null;
    }
    const dir = `${IMAGES_DIR}/${encodeURIComponent(topic.id)}`;
    const icon = `${dir}/_topic.png`;

    const wordChecks = topic.words.map(async (word: unknown) => {
      if (!isRecord(word) || typeof word.en !== 'string' || !word.en.trim()) {
        console.warn(`Temat "${topic.id}": słowo bez pola "en", pomijam.`);
        return null;
      }
      const image = `${dir}/${encodeURIComponent(fileNameFor(word.en))}.png`;
      if (!(await imageExists(image))) {
        console.warn(`Temat "${topic.id}": brak obrazka ${image}, pomijam słowo "${word.en}".`);
        return null;
      }
      const accept = Array.isArray(word.accept) ? word.accept.filter((a) => typeof a === 'string') : [];
      return { en: word.en.trim(), accept, image };
    });

    // Ikonę sprawdzamy, od razu ją pobierając: i tak będzie potrzebna w menu.
    const iconCheck = preloadImages([icon]).then(([ok]) => ok);
    const [hasIcon, ...words] = await Promise.all([iconCheck, ...wordChecks]);
    const playable = words.filter(value => value !== null);

    if (!hasIcon) {
      console.warn(`Temat "${topic.id}": brak ikony ${icon}, temat ukryty.`);
      return null;
    }
    if (playable.length < MIN_WORDS_PER_TOPIC) {
      console.warn(`Temat "${topic.id}": tylko ${playable.length} słów z obrazkami, temat ukryty.`);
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
