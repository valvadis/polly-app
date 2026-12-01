# Polly

[![HTML](https://img.shields.io/badge/HTML-5-E34F26?logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS](https://img.shields.io/badge/CSS-3-1572B6?logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES_modules-F7DF1E?logo=javascript&logoColor=222)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules)
[![No build step](https://img.shields.io/badge/build-none-brightgreen)](#run-locally)

Polly is a small, child-friendly game for practising familiar English vocabulary. Children listen to a word and choose its picture, then practise saying words aloud. It is a static website built with plain HTML, CSS, and JavaScript; there is no framework, build step, account, or database.

## Features

- Two practice stages: listening with four picture choices for ten questions, followed by speaking with up to five different words.
- English pronunciation through the browser's speech synthesis, with recorded Polish instructions and topic names.
- Optional speech recognition with gentle retries; speaking is skipped when microphone or speech recognition is unavailable.
- Responsive mouse and touch controls for desktop and mobile screens.
- Vocabulary and pictures managed in `content.json` and `images/`; no code changes are needed to add a word.
- No scores, accounts, or saved progress.

## Run locally

You need PHP or Python 3. No dependencies need to be installed.

From the project directory, start a local web server:

```bash
php -S localhost:8000
```

Or use Python:

```bash
python3 -m http.server 8000
```

Open <http://localhost:8000/> in your browser. Do not open `index.html` directly: the game fetches `content.json` and uses browser modules, which require a web server.

Microphone and speech recognition features require browser support and permission. Microphone access requires HTTPS on a deployed site; localhost is treated as a secure origin by modern browsers. Speech recognition may also require an internet connection, depending on the browser.

## Content

Edit `content.json` to add or change topics and words. Add a matching square PNG for each word at `images/<topic-id>/<word>.png`, and a topic icon at `images/<topic-id>/_topic.png`. Word image filenames use lowercase English words, with spaces replaced by hyphens. A topic needs an icon and at least four words with images to appear in the game.

See the [game specification (in Polish)](SPEC.md#treści) for `accept` entries and image requirements. Image and audio attributions are listed in [CREDITS.md](CREDITS.md).

## Optional checks

```bash
node tests/run.js
for f in js/*.js; do node --check "$f" || exit 1; done
python3 -m json.tool content.json > /dev/null
```

## Browser support

The game is designed for Chrome on macOS and mobile browsers. Speech recognition availability varies by browser; on iPhone, speaking practice requires Safari. A deployed version should be served over HTTPS.
