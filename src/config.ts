// Stałe gry. Rodzic może je zmienić, edytując ten plik.

// Parametry lekcji (docs/SPEC.md, „Wymagania”).
export const LISTEN_OPTIONS = 4;
export const LISTEN_QUESTIONS = 10;
export const SPEAK_PICTURES = 5;

// Walidacja treści: temat z mniejszą liczbą słów z obrazkami nie pojawia się w menu.
export const MIN_WORDS_PER_TOPIC = 4;

export const CONTENT_URL = 'content.json';
export const IMAGES_DIR = 'images';

// Preferowane głosy przeglądarki w kolejności wyboru. Dodatkowe głosy można pobrać w systemie.
export const VOICES = {
  pl: {
    lang: 'pl-PL',
    rate: 1,
    preferred: ['Zosia', 'Ewa'],
  },
  en: {
    lang: 'en-GB',
    rate: 0.85,
    preferred: ['Daniel', 'Kate', 'Serena', 'Arthur', 'Martha', 'Samantha'],
  },
};

// Ile najdłużej czekać na listę głosów przeglądarki.
export const VOICES_WAIT_MS = 4000;

// Opóźnienie czytania nazwy tematu po najechaniu kursorem,
// żeby szybki przejazd po kafelkach nie szatkował mowy.
export const HOVER_SPEAK_DELAY_MS = 200;

// Rozpoznawanie mowy w etapie mówienia.
export const RECOGNITION = {
  lang: 'en-GB',
  maxAlternatives: 5,
  // Tyle ciszy od startu nasłuchu liczy się jako nieudana próba.
  silenceMs: 6000,
  // Twardy limit jednej próby.
  maxMs: 12000,
  // Zabezpieczenie, gdy przeglądarka w ogóle nie zacznie słuchać (np. niezamknięte okno zgody).
  neverStartedMs: 60000,
};

// Ile najdłużej czekać na obrazki tematu przed pierwszym pytaniem lekcji.
// Zwykle są już pobrane (zaczynają się pobierać po najechaniu na kafelek).
export const TOPIC_PRELOAD_WAIT_MS = 2000;

// Po pokazaniu nowego pytania obrazki odblokowują się z tym opóźnieniem,
// żeby rozpędzone kliknięcie nie trafiło od razu w nowe pytanie.
export const ANSWER_ARM_DELAY_MS = 300;

export const PL_TEXTS = {
  listenIntro: 'Posłuchaj i kliknij obrazek.',
  speakIntro: 'Powiedz po angielsku, co to jest.',
  tryAgain: 'Powiedz jeszcze raz.',
  praises: ['Brawo!', 'Świetnie!', 'Super!', 'Doskonale!', 'Bardzo dobrze!'],
};
