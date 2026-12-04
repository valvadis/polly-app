# Polly

[![HTML](https://img.shields.io/badge/HTML-5-E34F26?logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS](https://img.shields.io/badge/CSS-3-1572B6?logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

Polly is a small, child-friendly game for practising familiar English vocabulary. Children listen to a word and choose its picture, then practise saying words aloud. The game is a static website written in HTML, CSS, and TypeScript.

## Features

- Two practice stages: listening with four picture choices for ten questions, followed by speaking with up to five different words.
- The browser reads topic names, instructions, retry prompts, and praise in Polish. It pronounces the vocabulary words in English.
- Optional speech recognition with gentle retries; speaking is skipped when microphone or speech recognition is unavailable.
- Responsive mouse and touch controls for desktop and mobile screens.
- Vocabulary and pictures managed in `public/content.json` and `public/images/`; no code changes are needed to add a word.
- No scores, accounts, or saved progress.

## Run locally

Use Node.js 22.12 or later with npm. Run these commands from the project directory.

```bash
npm ci
npm start
```

`npm start` builds the game and serves `dist/` locally. Open <http://localhost:8000/>.

Edit the TypeScript modules in `src/` and the HTML, CSS, vocabulary, and media in `public/`. Run `npm run build` after edits, then refresh your browser.

Microphone and speech recognition features require browser support and permission. Microphone access requires HTTPS on a deployed site; localhost is treated as a secure origin by modern browsers. Speech recognition may also require an internet connection, depending on the browser.

For deployment, set the web root to `dist/` or upload its contents, including `.htaccess`, to your static host.

## Tests

Run `npm test` to build the game, type-check the tests, and run all three suites. To run one suite, use the corresponding command below.

| Suite | What it checks | Command |
|---|---|---|
| Unit | Word matching, question selection, dictionary error handling, and Polish and English voice selection | `npm run test:unit` |
| Integration | Questions from the shipped dictionary have matching pictures, and each topic has a name for the Polish voice to read | `npm run test:integration` |
| Architecture | Question selection and word matching compile using only standard ECMAScript types | `npm run test:architecture` |

Use `npm run typecheck` to check the application and test types. Run `npm run lint` to check application, test, and configuration files with ESLint. Browser scenarios are documented in the [E2E guide](docs/E2E.md).

GitHub Actions runs the content check, type check, lint, all three test suites, and production build on every push and pull request. It also supports manual runs. Successful runs keep a downloadable `polly-dist` artifact for seven days.

## Content

Edit `public/content.json` to add or change topics and words. The game reads each topic's `name_pl` aloud in the menu. Add a matching square PNG for each word at `public/images/<topic-id>/<word>.png`, and a topic icon at `public/images/<topic-id>/_topic.png`. Word image filenames use lowercase English words, with spaces replaced by hyphens. A topic needs an icon and at least four words with images to appear in the game.

See the [content requirements](docs/SPEC.md#content) for `accept` entries and images. Image and audio attributions are listed in [CREDITS.md](public/CREDITS.md).

Run `npm run check:content` to check the JSON syntax after editing the dictionary.

## Browser support

The game is designed for Chrome on macOS and mobile browsers. If the start screen reports a missing Polish or English voice, install a voice for that language in the device's speech settings and reload the page. Speech recognition availability varies by browser. On iPhone, speaking practice requires Safari. A deployed version should be served over HTTPS.
