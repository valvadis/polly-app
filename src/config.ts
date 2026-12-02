// Parents can edit these settings to adjust the game.

// Lesson parameters from the Requirements section of docs/SPEC.md.
export const LISTEN_OPTIONS = 4;
export const LISTEN_QUESTIONS = 10;
export const SPEAK_PICTURES = 5;

// A topic needs at least this many words with pictures to appear in the menu.
export const MIN_WORDS_PER_TOPIC = 4;

export const CONTENT_URL = 'content.json';
export const IMAGES_DIR = 'images';

// Browser voices in order of preference. Additional voices can be installed in the operating system.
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

// Maximum wait for the browser to supply its list of voices.
export const VOICES_WAIT_MS = 4000;

// Delay the announcement so moving the pointer across several tiles does not interrupt speech repeatedly.
export const HOVER_SPEAK_DELAY_MS = 200;

// Speech recognition during speaking practice.
export const RECOGNITION = {
  lang: 'en-GB',
  maxAlternatives: 5,
  // Silence after listening starts counts as an unsuccessful attempt after this interval.
  silenceMs: 6000,
  // Maximum duration of a listening attempt.
  maxMs: 12000,
  // Allow for a browser that never starts listening, for example when a permission prompt stays open.
  neverStartedMs: 60000,
};

// Maximum wait for topic pictures before the first question. Hovering over the tile usually starts the load earlier.
export const TOPIC_PRELOAD_WAIT_MS = 2000;

// Delay enabling new answers so a second quick click cannot answer the next question.
export const ANSWER_ARM_DELAY_MS = 300;

export const PL_TEXTS = {
  listenIntro: 'Posłuchaj i kliknij obrazek.',
  speakIntro: 'Powiedz po angielsku, co to jest.',
  tryAgain: 'Powiedz jeszcze raz.',
  praises: ['Brawo!', 'Świetnie!', 'Super!', 'Doskonale!', 'Bardzo dobrze!'],
};
