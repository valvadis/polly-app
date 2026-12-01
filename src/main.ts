// Rozruch gry, ekran Start, menu tematów i przełączanie ekranów.

import type { ScreenName, Topic } from './types.js';
import { HOVER_SPEAK_DELAY_MS, PL_CLIPS, topicNameClip } from './config.js';
import { loadContent, validateTopics, preloadTopic, ContentError, ValidationError } from './content.js';
import { initVoices, say, stopSpeaking, preloadClips, unlockSpeech } from './voice.js';
import { unlockAudio } from './audio.js';
import { initLesson, startLesson, requestExit, leaveLesson } from './lesson.js';

const screens = {
  start: document.getElementById('screen-start')!,
  menu: document.getElementById('screen-menu')!,
  lesson: document.getElementById('screen-lesson')!,
  end: document.getElementById('screen-end')!,
};
const startButton = document.getElementById('start-button')!;
const messagesBox = document.getElementById('parent-messages')!;
const tilesBox = document.getElementById('topic-tiles')!;

let currentScreen: ScreenName = 'start';
let topics: Topic[] = [];
let topicsReady = false; // sprawdzanie obrazków skończone, menu gotowe
let menuRequested = false; // kliknięto Start, zanim menu było gotowe
const parentMessages: string[] = [];

function show(name: ScreenName) {
  stopSpeaking();
  selectTile(null);
  for (const [key, el] of Object.entries(screens)) {
    el.classList.toggle('active', key === name);
  }
  currentScreen = name;
  if (name === 'menu') fitTiles();
}

// --- Komunikaty dla rodzica -------------------------------------------------

const VOICE_HELP =
  'Doinstaluj angielski głos w ustawieniach systemu (macOS: Ustawienia systemowe → Dostępność → ' +
  'Treść mówiona → Głos systemowy → Zarządzaj głosami; telefon: ustawienia zamiany tekstu na mowę). ' +
  'Potem odśwież stronę.';

function addParentMessages(messages: string[]) {
  parentMessages.push(...messages);
  messagesBox.replaceChildren(
    ...parentMessages.map((text) => {
      const box = document.createElement('div');
      box.className = 'parent-message';
      box.innerHTML = '<svg aria-hidden="true"><use href="#icon-warning"/></svg>';
      const p = document.createElement('p');
      p.style.margin = '0';
      p.textContent = text;
      box.append(p);
      return box;
    })
  );
  screens.start.dataset.state = 'error';
}

// --- Menu tematów -----------------------------------------------------------

function renderMenu() {
  tilesBox.replaceChildren(
    ...topics.map((topic) => {
      const tile = document.createElement('button');
      tile.className = 'tile';
      tile.setAttribute('aria-label', topic.namePl);

      const img = document.createElement('img');
      img.src = topic.icon;
      img.alt = '';
      img.draggable = false;

      const caption = document.createElement('span');
      caption.className = 'caption';
      caption.textContent = topic.namePl;

      tile.append(img, caption);

      // Myszka: nazwa tematu po najechaniu kursorem, kliknięcie zaczyna lekcję.
      let timer: number | undefined;
      tile.addEventListener('pointerenter', (event) => {
        if (event.pointerType !== 'mouse') return;
        preloadTopic(topic); // obrazki tematu pobierają się, zanim dziecko kliknie
        timer = setTimeout(() => say([{ clip: topicNameClip(topic.id) }]), HOVER_SPEAK_DELAY_MS);
      });
      tile.addEventListener('pointerleave', () => clearTimeout(timer));

      // Dotyk: pierwsze dotknięcie podświetla kafelek i czyta nazwę, drugie zaczyna lekcję.
      tile.addEventListener('click', () => {
        clearTimeout(timer);
        if (lastPointerType !== 'mouse' && selectedTile !== tile) {
          selectTile(tile);
          preloadTopic(topic);
          say([{ clip: topicNameClip(topic.id) }]);
          return;
        }
        startLesson(topic);
      });
      return tile;
    })
  );
}

// Rodzaj ostatniego wskaźnika (mouse / touch / pen): dotyk działa dwuetapowo.
let lastPointerType = 'mouse';
document.addEventListener('pointerdown', (event) => { lastPointerType = event.pointerType || 'mouse'; }, true);

let selectedTile: HTMLButtonElement | null = null;
function selectTile(tile: HTMLButtonElement | null) {
  selectedTile?.classList.remove('selected');
  selectedTile = tile;
  tile?.classList.add('selected');
}

// Dobiera rozmiar kafelka tak, by wszystkie tematy mieściły się bez przewijania.
// Najmniejszy rozmiar to --tile-min ze style.css (150 px na komputerze, mniej na telefonie).
function fitTiles() {
  const n = tilesBox.children.length;
  if (n === 0 || currentScreen !== 'menu') return;
  const style = getComputedStyle(tilesBox);
  const root = getComputedStyle(document.documentElement);
  const gap = parseFloat(root.getPropertyValue('--gap'));
  const caption = parseFloat(root.getPropertyValue('--caption'));
  const w = tilesBox.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const h = tilesBox.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);

  let best = 0;
  let bestCols = 1;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const byWidth = (w - gap * (cols - 1)) / cols;
    // Wysokość kafelka to jego szerokość plus podpis.
    const byHeight = (h - gap * (rows - 1)) / rows - caption;
    const size = Math.min(byWidth, byHeight);
    if (size > best) {
      best = size;
      bestCols = cols;
    }
  }
  // Zapas na powiększenie kafelka pod kursorem.
  const minTile = parseFloat(root.getPropertyValue('--tile-min')) || 150;
  const size = Math.max(minTile, Math.min(280, Math.floor(best * 0.94)));
  document.documentElement.style.setProperty('--tile', `${size}px`);
  document.documentElement.style.setProperty('--cols', String(bestCols));
}

window.addEventListener('resize', fitTiles);
window.addEventListener('orientationchange', () => setTimeout(fitTiles, 200));

// --- Nawigacja ----------------------------------------------------------------

// Domek (tylko w lekcji i na ekranie końca) prowadzi do menu tematów:
// z ekranu końca od razu, z lekcji po potwierdzeniu.
document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element) || !event.target.closest('[data-action="home"]')) return;
  if (currentScreen === 'lesson') requestExit();
  else if (currentScreen === 'end') leaveLesson();
});

initLesson({ show });

startButton.addEventListener('click', () => {
  // Kliknięcie Start to gest użytkownika: odblokowuje dźwięk (Web Audio) i, tylko na iPhonie, syntezę mowy.
  unlockAudio();
  unlockSpeech();
  if (topicsReady) {
    show('menu');
  } else {
    // Sprawdzanie obrazków jeszcze trwa: spinner, a menu pojawi się samo.
    menuRequested = true;
    screens.start.dataset.state = 'loading';
  }
});

// --- Rozruch ----------------------------------------------------------------

// Start czeka tylko na plik treści i głosy. Obrazki są sprawdzane w tle (zapytania HEAD),
// a menu pojawia się po kliknięciu Start, gdy sprawdzanie się skończy.
async function boot() {
  const messages = [];
  // Polskie nagrania są małe; wczytujemy je od razu, żeby zabrzmiały bez opóźnienia.
  preloadClips([PL_CLIPS.listenIntro, PL_CLIPS.speakIntro, PL_CLIPS.tryAgain, ...PL_CLIPS.praises]);
  const content = loadContent();
  content.then(validateTopics).then(onTopicsReady, onTopicsFailed);

  const [contentResult, voicesResult] = await Promise.allSettled([content, initVoices()]);

  if (contentResult.status === 'rejected') {
    const err = contentResult.reason;
    messages.push(err instanceof ContentError ? err.message : `Błąd wczytywania treści: ${err}`);
    console.error(err);
  }

  if (voicesResult.status === 'fulfilled') {
    if (!window.speechSynthesis) {
      messages.push('Ta przeglądarka nie obsługuje syntezy mowy. Użyj Chrome.');
    } else if (!voicesResult.value) {
      messages.push(`Brak angielskiego głosu w systemie. ${VOICE_HELP}`);
    }
  } else {
    messages.push(`Błąd syntezy mowy: ${voicesResult.reason}`);
    console.error(voicesResult.reason);
  }

  if (messages.length > 0) {
    addParentMessages(messages);
    return;
  }
  // Komunikat z walidacji mógł się pojawić wcześniej; wtedy nie pokazujemy przycisku Start.
  if (parentMessages.length === 0) screens.start.dataset.state = 'ready';
}

function onTopicsReady(validTopics: Topic[]) {
  topics = validTopics;
  preloadClips(topics.map((topic) => topicNameClip(topic.id)));
  renderMenu();
  topicsReady = true;
  if (menuRequested && parentMessages.length === 0) show('menu');
}

function onTopicsFailed(err: unknown) {
  // Błąd samego pliku treści zgłasza boot(); tu wynik sprawdzania obrazków albo nieoczekiwany błąd.
  if (err instanceof ContentError && !(err instanceof ValidationError)) return;
  console.error(err);
  addParentMessages([err instanceof ContentError ? err.message : `Błąd sprawdzania obrazków: ${err}`]);
}

boot();
