# Polly

[![HTML](https://img.shields.io/badge/HTML-5-E34F26?logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS](https://img.shields.io/badge/CSS-3-1572B6?logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

Polly is a small, child-friendly game for practising familiar English vocabulary. Children listen to a word and choose its picture, then practise saying words aloud. The game is a static website written in HTML, CSS, and TypeScript.

## Features

- Two practice stages: listening with four picture choices for ten questions, followed by speaking with up to five different words.
- English pronunciation through the browser's speech synthesis, with recorded Polish instructions and topic names.
- Optional speech recognition with gentle retries; speaking is skipped when microphone or speech recognition is unavailable.
- Responsive mouse and touch controls for desktop and mobile screens.
- Vocabulary and pictures managed in `public/content.json` and `public/images/`; no code changes are needed to add a word.
- No scores, accounts, or saved progress.

## Run locally

Use Node.js 22 or later with npm to build the game, and PHP or Python 3 to serve it. From the project directory, run the following commands.

```bash
npm ci
npm run build
php -S localhost:8000 -t dist
```

Open <http://localhost:8000/>. To serve the same build with Python, use `python3 -m http.server 8000 --directory dist`.

Edit the TypeScript modules in `src/` and the HTML, CSS, vocabulary, and media in `public/`. Run `npm run build` after edits, then refresh your browser.

Microphone and speech recognition features require browser support and permission. Microphone access requires HTTPS on a deployed site; localhost is treated as a secure origin by modern browsers. Speech recognition may also require an internet connection, depending on the browser.

For deployment, set the web root to `dist/` or upload its contents, including `.htaccess`, to your static host.

## Tests

Run `npm test` to build the game, type-check the tests, and run all three suites. To run one suite, use the corresponding command below.

| Suite | What it checks | Command |
|---|---|---|
| Unit | Word matching, question selection, and dictionary error handling | `npm run test:unit` |
| Integration | Questions generated from the shipped dictionary have matching pictures, and configured Polish recordings are present in the build | `npm run test:integration` |
| Architecture | Question selection and word matching compile using only standard ECMAScript types | `npm run test:architecture` |

Use `npm run typecheck` to check the application and test types. Browser scenarios are documented in the [E2E guide (in Polish)](docs/E2E.md).

## Content

Edit `public/content.json` to add or change topics and words. Add a matching square PNG for each word at `public/images/<topic-id>/<word>.png`, and a topic icon at `public/images/<topic-id>/_topic.png`. Word image filenames use lowercase English words, with spaces replaced by hyphens. A topic needs an icon and at least four words with images to appear in the game.

See the [game specification (in Polish)](docs/SPEC.md#treści) for `accept` entries and image requirements. Image and audio attributions are listed in [CREDITS.md](public/CREDITS.md).

## Browser support

The game is designed for Chrome on macOS and mobile browsers. Speech recognition availability varies by browser; on iPhone, speaking practice requires Safari. A deployed version should be served over HTTPS.
