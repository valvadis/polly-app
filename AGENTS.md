# AGENTS.md

The [game specification](docs/SPEC.md) defines how Polly should work. Update it when a requirement changes. Update this file when commands, the file layout, or project conventions change.

## Language

Use English for repository documentation, source comments, identifiers, test descriptions, developer diagnostics, and commit messages. Use Polish when talking with the project owner in this chat.

The children and their parents use the game in Polish. Write instructions, topic names, praise, accessible labels, and parent-facing messages in Polish. Vocabulary words, picture captions for those words, and speech recognition use English. Quote localized text exactly when a specification or test depends on it.

## Commands

| Purpose | Command |
|---|---|
| Install development tools | `npm ci` (Node.js 22.12 or later) |
| Rebuild `dist/` | `npm run build` |
| Run locally | `npm start` from the project directory builds the game and serves `dist/` at <http://localhost:8000/> |
| Run all automated tests | `npm test` builds the game, type-checks the tests, and runs all three suites |
| Run one test suite | `npm run test:unit`, `npm run test:integration`, or `npm run test:architecture` |
| Check application and test types | `npm run typecheck` |
| Lint application, tests, and configuration | `npm run lint` |
| Check the syntax of `public/content.json` | `npm run check:content` |

GitHub Actions runs content validation, type checking, lint, each test suite, and the production build on pushes, pull requests, and manual dispatch. Successful builds are uploaded as the `polly-dist` artifact for seven days.

Always open the game through the server. A `file://` URL prevents the game from loading `content.json`, importing ES modules, and using the microphone. Keep port 8000 because microphone permission is tied to the origin, including its port. Enable **Disable cache** in DevTools when replacing images.

## File layout

The server root is `dist/`. Upload its contents, including the hidden `.htaccess` file, to the static host. Imports in `src/*.ts` use the `.js` extension that the browser will load after the build.

```text
public/favicon.svg, public/favicon.png, public/apple-touch-icon.png   OpenMoji parrot app icons. The tab title is “Polly – angielski dla dzieci”.
package.json, package-lock.json   npm commands and tool versions
eslint.config.js                  ESLint flat configuration for TypeScript
.github/workflows/ci.yml          GitHub Actions validation and build pipeline
tsconfig.json                     strict TypeScript checks
vite.config.ts                    builds src/ and public/ into dist/ and serves it locally on port 8000
src/types.d.ts, src/browser.d.ts   game content types and browser API extensions
README.md                         project overview, local setup, and features
docs/SPEC.md                      project purpose and game requirements
docs/E2E.md                       end-to-end scenarios to run in Chrome
public/index.html                 four screens (Start, Topic menu, Lesson, End) as <section> elements and SVG icons in <symbol> elements
public/style.css                  layout and sizing without scrolling. Desktop variables are in :root, with phone overrides at the end.
public/content.json               single source for topics, words, and accept entries
public/images/<topic-id>/_topic.png   topic icon in the menu
public/images/<topic-id>/<word>.png   word picture
public/images/fruits-and-vegetables/   shared fruit and vegetable pictures
public/images/human/                  family and body part pictures
public/images/school/                 school topic pictures
public/CREDITS.md                 image and sound effect sources and licenses
public/.htaccess                  tells Apache to have browsers revalidate HTML, JS, CSS, and JSON so they pick up a new release
src/config.ts                     lesson parameters, voice settings for both languages, delays, and Polish prompts (PL_TEXTS)
src/main.ts                       startup, parent messages on the Start screen, the topic menu, and Home navigation
src/content.ts                    fetches the uncached dictionary (loadContent), checks pictures with HEAD (validateTopics), and preloads images (preloadImages, preloadTopic)
src/audio.ts                      Web Audio playback, unlockAudio() on Start, preloadAudio(), playAudio(), and the iPhone audio session
src/voice.ts                      Polish and English speech synthesis, waiting for voices, unlocking speech on iPhone, and interrupting messages
src/voice-selection.ts            selects a voice for the requested language from the browser's list
src/sounds.ts                     plays and stops sound effects through audio.ts with playSound() and stopSounds()
src/progress.ts                   stage progress bar and number of words remaining
src/lesson.ts                     lesson flow from listening through speaking and the End screen back to the menu, LessonRun, and exit confirmation
src/listening.ts                  four answer pictures, the speaker button, input locking, and answer highlighting
src/speaking.ts                   picture, microphone button, two attempts, and skipping the stage when the microphone is unavailable
src/recognition.ts                one SpeechRecognition attempt returns heard, silence, unavailable, or stopped. recognitionProblem() reports when to skip speaking.
src/debug.ts                      debugLog() writes to the console and also to the screen when the URL contains ?debug, for troubleshooting on a phone
src/questions.ts                  pure logic for the ten listening questions, answer choices, and speaking pictures
src/matching.ts                   pure logic for matching a spoken response, including normalization, articles, and accept entries
public/sounds/                    success.m4a, mistake.m4a, and finish.m4a are original synthesized AAC tones, a few KB each
tests/unit/                       word selection, speech matching, dictionary handling, and voice selection in isolation
tests/integration/                configuration and question logic tested against the files in dist/
tests/architecture/               checks that question selection and matching are independent of browser APIs
tests/tsconfig.json               type-checks the tests run by node:test and tsx
```

## Project conventions

- **Scope.** Implement the [game requirements](docs/SPEC.md#requirements). The only additions are error handling and clearly identified developer tools. The game has one difficulty level. Parents manage `public/content.json`, `public/images/`, and the parameters in `src/config.ts`. There is no settings screen or parent area.
- **Speech queue.** Use one `say([...])` call per response, such as a Polish instruction followed by an English word. Its parts play in order. The next message interrupts the whole sequence. Sound effects play independently.
- **Audio files.** Play effects through the single Web Audio `AudioContext` in `audio.ts`, unlocked by the Start click. Individual `<audio>` elements would each need unlocking on iPhone. The iPhone audio session uses `playback` so sound works in silent mode. During recognition, `recognition.ts` switches it to `auto` to allow microphone input.
- **Unlocking on Start.** Always call `unlockAudio()` in the click handler. On iPhone, `unlockSpeech()` also plays a silent utterance. If the child taps several topics before it finishes, read only the last selected topic. Skip the silent utterance in Chrome on desktop and Android. Call `speechSynthesis.cancel()` only to interrupt speech because unnecessary calls can stall synthesis.
- **Responsive layout.** Adjust sizes through CSS variables. Each `.screen` is a size container. Size its contents with `cqw`, `cqh`, or `cqmin` because the phone's address bar changes the viewport height. Limit `:hover` to `@media (hover: hover)` to prevent it sticking after a tap.
- **Touch and mouse.** `main.ts` records the most recent pointer type on `pointerdown`. Touch uses two taps to select a topic and start its lesson. A mouse click starts it immediately.
- **Voice availability.** If the browser returns an empty list (as can happen on Android), pass `pl-PL` or `en-GB` with each utterance. If it returns a nonempty list missing a required language, the Start screen tells the parent which language is missing.
- **Lesson timing.** Use `LessonRun` for every wait through `run.wait`, `run.waitFor`, or `run.step`. Leaving cancels all pending work so an abandoned lesson stays silent. Wrap speech and sound effects in `run.step(...)` so a response interrupted by the exit dialog replays when the child continues. While waiting for input, set `run.onResume` to restore the prompt, for example by repeating the current word.
- **Loading.** At startup, check word pictures with HEAD requests. Fall back to `new Image()` on servers that do not support HEAD. Hovering over a topic starts fetching its pictures with `preloadTopic()`. A lesson waits at most `TOPIC_PRELOAD_WAIT_MS` for them. Add every new runtime module to the `modulepreload` links in `public/index.html`.
- **Pure logic.** Keep `questions.ts` and `matching.ts` independent of the DOM and browser APIs. Pass `rng` into functions that make random choices. Cover rules such as “never pick the same word twice in a row” in `tests/unit/`. Use `tests/architecture/` to check module dependencies.
- **Voice selection.** For each language, try the preferred names in `src/config.ts` (such as Zosia or Daniel), then a local voice, then a network voice. For variants of the same name, prefer Premium, then Enhanced, then the base voice. Chrome supplies voices in batches. Wait up to `VOICES_WAIT_MS` for both languages and update the selection on `voiceschanged`.
- **Spoken text.** Each part of `say([...])` has a `text` and a `lang` (`pl` or `en`). Edit the Polish instructions, retry prompt, and praise in `PL_TEXTS` in `src/config.ts`. The menu reads `name_pl` from `public/content.json`.
- **Speech recognition.** Each `listenOnce()` attempt creates a new `SpeechRecognition` instance. Set `run.onPause` so opening the exit dialog stops listening. Each attempt logs `Recognized alternatives: [...]`. Use these entries to maintain the `accept` lists in `content.json`.
- **Microphone unavailable.** A missing API or an error of `not-allowed`, `service-not-allowed`, `audio-capture`, `network`, or `language-not-supported` skips the rest of speaking without a message to the child. After `not-allowed` or `service-not-allowed`, later lessons skip speaking until the page reloads.
- **Speech recognition on iPhone.** Use it only in Safari. Other iOS browsers can expose `webkitSpeechRecognition` and immediately return `service-not-allowed` without requesting permission. `recognition.ts` identifies those browsers from the user agent. Safari requires dictation to be enabled in Settings → General → Keyboard. [WebKit issue 239816](https://bugs.webkit.org/show_bug.cgi?id=239816)
- **Phone diagnostics.** A URL with `?debug` shows the two selected voices, the reason for skipping speaking, and the recognized alternatives. Use `debugLog()` for messages that should also appear on screen.
- **Picture filenames.** Lowercase the English word, replace spaces with hyphens, and use the `.png` extension. File names on the host are case-sensitive even when the local macOS file system treats them as equivalent.
- **Artwork.** The game uses OpenMoji (CC BY-SA 4.0), including adaptations and original drawings in the same style. Record every new source and modification in [the credits](public/CREDITS.md).
- **Consistency within a topic.** Any four pictures from a topic can appear side by side. Make them easy to tell apart while matching their perspective, 2 px outline, OpenMoji palette, and subject size in the frame. Draw new artwork as SVG with `viewBox="0 0 72 72"`, render a 618×618 PNG on a transparent background, and compare it with the other pictures on a contact sheet before adding it. Draw animals in full-body side view, **without eyes, a nose, or a mouth**. Use a silhouette, one to three flat colors, and a darker shade for shadows. If OpenMoji lacks the full animal, adapt a similar one first. The hamster comes from the beaver (1F9AB), with the tail removed, new colors, and a larger ear. Draw from scratch only as a last resort.

## Definition of done

1. Run `npm test`, `npm run typecheck`, and `npm run check:content`. All must pass.
2. Open the served game in Chrome, check the console for errors, and verify changed behavior in the browser. Report whether sound was checked by ear and the microphone tested with real input.
3. At 1280×700, verify that the page fits without scrolling and that targets are at least 150 px. After a layout change, check 360×640, 640×360, 390×844, and 844×390 in phone emulation for overflow and overlaps.
4. Keep changes within the [game requirements](docs/SPEC.md#requirements), apart from error handling and developer tools. Confirm that Local Storage is empty.
5. Credit the sources of new artwork and sounds in [the credits](public/CREDITS.md).
6. Keep [the specification](docs/SPEC.md) current and update the file layout, commands, and conventions here.
7. **Run `npm run build` after the last edit and before reporting completion.** Confirm it succeeds and leave `dist/` ready to publish.

Use the [Chrome E2E scenarios](docs/E2E.md) for browser checks.

## Manual checks

- Try speaking practice with the children using a real microphone.
- Tune `accept` using the `Recognized alternatives` console entries for the children's voices.
- Listen to the Polish prompts and English pronunciation to assess the voice quality and pace.
- On a physical iPhone and Android phone, check both voices, the sound effects (including iPhone silent mode), and the layout around the address bar and display cutout. The owner confirmed that Chrome on iPhone skips speaking because recognition is unavailable there. Speaking in Safari on iPhone and Chrome on Android still needs testing.
