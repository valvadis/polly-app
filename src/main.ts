// Game startup, the Start screen, the topic menu, and screen navigation.

import type { ScreenName, Topic } from './types.js';
import { HOVER_SPEAK_DELAY_MS } from './config.js';
import { loadContent, validateTopics, preloadTopic, ContentError, ValidationError } from './content.js';
import { initVoices, say, stopSpeaking, unlockSpeech } from './voice.js';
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
let topicsReady = false; // Picture checks have finished and the menu is ready.
let menuRequested = false; // The child clicked Start before the menu was ready.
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

// Parent messages

const VOICE_HELP =
  'Doinstaluj brakujące głosy w ustawieniach systemu. Na Macu otwórz Dostępność → Treść mówiona → ' +
  'Głos systemowy → Zarządzaj głosami. Na telefonie otwórz ustawienia zamiany tekstu na mowę. ' +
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

// Topic menu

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
      const speakName = () => say([{ text: topic.namePl, lang: 'pl' }]);

      // Mouse hover announces the topic. A click starts the lesson.
      let timer: number | undefined;
      tile.addEventListener('pointerenter', (event) => {
        if (event.pointerType !== 'mouse') return;
        preloadTopic(topic); // Start fetching pictures before the child clicks.
        timer = setTimeout(speakName, HOVER_SPEAK_DELAY_MS);
      });
      tile.addEventListener('pointerleave', () => clearTimeout(timer));

      // The first tap selects and announces the topic. The second starts the lesson.
      tile.addEventListener('click', () => {
        clearTimeout(timer);
        if (lastPointerType !== 'mouse' && selectedTile !== tile) {
          selectTile(tile);
          preloadTopic(topic);
          speakName();
          return;
        }
        startLesson(topic);
      });
      return tile;
    })
  );
}

// Track the last pointer (mouse, touch, or pen) to distinguish a tap from a mouse click.
let lastPointerType = 'mouse';
document.addEventListener('pointerdown', (event) => { lastPointerType = event.pointerType || 'mouse'; }, true);

let selectedTile: HTMLButtonElement | null = null;
function selectTile(tile: HTMLButtonElement | null) {
  selectedTile?.classList.remove('selected');
  selectedTile = tile;
  tile?.classList.add('selected');
}

// Fit all topic tiles without scrolling. The lower bound is --tile-min from style.css
// (150 px on desktop, smaller on phones).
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
    // Tile height includes the square picture and its caption.
    const byHeight = (h - gap * (rows - 1)) / rows - caption;
    const size = Math.min(byWidth, byHeight);
    if (size > best) {
      best = size;
      bestCols = cols;
    }
  }
  // Leave room for the tile to grow on hover.
  const minTile = parseFloat(root.getPropertyValue('--tile-min')) || 150;
  const size = Math.max(minTile, Math.min(280, Math.floor(best * 0.94)));
  document.documentElement.style.setProperty('--tile', `${size}px`);
  document.documentElement.style.setProperty('--cols', String(bestCols));
}

window.addEventListener('resize', fitTiles);
window.addEventListener('orientationchange', () => setTimeout(fitTiles, 200));

// Navigation

// Home leads back to the topic menu. Leaving a lesson requires confirmation.
// From the End screen, the child can return immediately.
document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element) || !event.target.closest('[data-action="home"]')) return;
  if (currentScreen === 'lesson') requestExit();
  else if (currentScreen === 'end') leaveLesson();
});

initLesson({ show });

startButton.addEventListener('click', () => {
  // Use the Start gesture to unlock Web Audio and, on iPhone, speech synthesis.
  unlockAudio();
  unlockSpeech();
  if (topicsReady) {
    show('menu');
  } else {
    // Show the spinner until the picture checks finish, then open the menu.
    menuRequested = true;
    screens.start.dataset.state = 'loading';
  }
});

// Startup

// Enable Start once the dictionary and voices are ready. Check pictures in the background with HEAD
// requests and open the menu once the checks finish and the child has clicked Start.
async function boot() {
  const messages = [];
  const content = loadContent();
  content.then(validateTopics).then(onTopicsReady, onTopicsFailed);

  const [contentResult, voicesResult] = await Promise.allSettled([content, initVoices()]);

  if (contentResult.status === 'rejected') {
    const err = contentResult.reason;
    messages.push(err instanceof ContentError ? err.message : `Błąd wczytywania treści: ${err}`);
    console.error('Failed to load the dictionary.', err);
  }

  if (voicesResult.status === 'fulfilled') {
    const missing = voicesResult.value;
    if (missing === null) {
      messages.push('Ta przeglądarka nie obsługuje syntezy mowy. Użyj Chrome.');
    } else if (missing.length) {
      const names = missing.map((lang) => lang === 'pl' ? 'polskiego' : 'angielskiego');
      messages.push(`Brak głosu ${names.join(' i ')} w systemie. ${VOICE_HELP}`);
    }
  } else {
    messages.push(`Błąd syntezy mowy: ${voicesResult.reason}`);
    console.error('Failed to initialize speech synthesis.', voicesResult.reason);
  }

  if (messages.length > 0) {
    addParentMessages(messages);
    return;
  }
  // An earlier validation error takes precedence over showing the Start button.
  if (parentMessages.length === 0) screens.start.dataset.state = 'ready';
}

function onTopicsReady(validTopics: Topic[]) {
  topics = validTopics;
  renderMenu();
  topicsReady = true;
  if (menuRequested && parentMessages.length === 0) show('menu');
}

function onTopicsFailed(err: unknown) {
  // boot() reports dictionary errors. Handle picture validation and unexpected failures here.
  if (err instanceof ContentError && !(err instanceof ValidationError)) return;
  console.error('Failed to validate topic pictures.', err);
  addParentMessages([err instanceof ContentError ? err.message : `Błąd sprawdzania obrazków: ${err}`]);
}

boot();
