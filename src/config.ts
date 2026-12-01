// Stałe gry. Rodzic może je zmienić, edytując ten plik.

// Parametry lekcji (docs/SPEC.md, „Wymagania”).
export const LISTEN_OPTIONS = 4;
export const LISTEN_QUESTIONS = 10;
export const SPEAK_PICTURES = 5;

// Walidacja treści: temat z mniejszą liczbą słów z obrazkami nie pojawia się w menu.
export const MIN_WORDS_PER_TOPIC = 4;

export const CONTENT_URL = 'content.json';
export const IMAGES_DIR = 'images';

// Głos angielski (synteza mowy przeglądarki). Lepiej brzmią warianty „Enhanced” / „Premium”
// (do pobrania w macOS: Ustawienia systemowe → Dostępność → Treść mówiona → Głos systemowy →
// Zarządzaj głosami); gra wybiera je automatycznie. Gra bierze pierwszy dostępny głos z listy
// preferowanych nazw, a jeśli żadnego nie ma, dowolny angielski (najpierw systemowy, potem sieciowy).
// Po polsku gra nie używa syntezy: odtwarza nagrania z PL_CLIPS.
export const VOICES = {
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

// Polskie komunikaty: nagrania (stałe teksty), tworzone skryptem tools/record-polish.sh,
// w którym są też ich treści. Nazwa tematu: sounds/pl/topics/<id tematu>.m4a.
export const PL_CLIPS = {
  listenIntro: 'sounds/pl/listen-intro.m4a', // „Posłuchaj i kliknij obrazek.”
  speakIntro: 'sounds/pl/speak-intro.m4a', // „Powiedz po angielsku, co to jest.”
  tryAgain: 'sounds/pl/try-again.m4a', // „Powiedz jeszcze raz.”
  praises: [1, 2, 3, 4, 5].map((n) => `sounds/pl/praise-${n}.m4a`), // „Brawo!”, „Świetnie!”, „Super!”, „Doskonale!”, „Bardzo dobrze!”
};
export const topicNameClip = (topicId: string) => `sounds/pl/topics/${encodeURIComponent(topicId)}.m4a`;
