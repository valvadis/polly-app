# End-to-end scenarios in Chrome

Run `npm start` from the project directory to build the site and start the local server. Begin each scenario in a fresh Chrome session at <http://localhost:8000/>. On desktop, set the viewport to 1280×700. Click visible controls and wait until they are ready, for example until the speaker button becomes enabled for a question. After each scenario, check the console for errors and confirm that the game's Local Storage is empty.

For automation, use the Chrome DevTools Protocol (CDP). Before navigating, register the code below with `Page.addScriptToEvaluateOnNewDocument`. The empty voice list lets the test observe the language the game assigns to each utterance. To find the correct answer picture, use the most recent `en-GB` utterance. When a scenario calls for clicking Start, wait for `#screen-start[data-state="ready"]` first.

```js
window.utterances = [];
speechSynthesis.getVoices = () => [];
speechSynthesis.speak = utterance => {
  window.utterances.push({ text: utterance.text, lang: utterance.lang });
  setTimeout(() => utterance.dispatchEvent(new Event('end')), 0);
};
```

## 1. Recover from a mistake and finish without speech recognition

1. Before loading the game, set `window.SpeechRecognition` and `window.webkitSpeechRecognition` to `undefined`. Click Start and hover over a topic tile. Wait for a `pl-PL` utterance matching the topic's `name_pl`, then click the tile.
2. Check that the `pl-PL` instruction “Posłuchaj i kliknij obrazek.” is followed by an `en-GB` word. The counter should show 10 and there should be four distinct pictures with captions. Record the word and captions, then click a picture with a different caption.
3. Wait for the game to repeat the word and enable the answers. Verify that the word, the four pictures, and the counter match their values before the mistake.
4. Choose the correct picture. For each remaining question, check the counter as it goes from 9 to 1 and click the caption matching the current English word.
5. After the tenth correct answer, expect the End screen, one `pl-PL` utterance from `PL_TEXTS.praises`, and an automatic return to the menu. The microphone should stay hidden throughout the lesson.

## 2. Resume and leave a lesson

1. Click Start, choose a topic, and answer the first question correctly. When the counter shows 9, record the word and the four captions.
2. Click Home. Expect a confirmation dialog with two buttons. Choose the continue button (`#exit-continue`, accessible name “Graj dalej”). The dialog should close and the lesson should resume with the same word, the same answers, and a count of 9.
3. Click Home again and choose the exit button (`#exit-leave`, accessible name “Wyjdź”). Expect the topic menu. Open the same topic and verify that the new lesson starts at 10.

## 3. Choose a topic by touch

1. Before opening the game, emulate a 360×640 phone with touch enabled. Tap the controls. In CDP, use `Input.dispatchTouchEvent`.
2. Tap Start, then tap a topic tile. The menu should stay visible, the tile should be highlighted, and the synthesizer should receive its Polish name.
3. Tap another tile. The highlight should move to it and its name should appear in `utterances` with the language `pl-PL`.
4. Tap that same tile again. Check that the lesson opens with the counter at 10 and four visible pictures arranged in a 2×2 grid.

In a separate session emulating an iPhone, delay the `end` event for the silent unlock utterance (a single space) by one second. During that second, tap two different tiles in succession. Once speech unlocks, only the second topic name should appear in `utterances`.

## 4. Interrupt a Polish instruction

1. In the speech stub, delay the `end` event for “Posłuchaj i kliknij obrazek.” by two seconds. Start a lesson.
2. Click the speaker as soon as it becomes enabled. The game should send the English word to the synthesizer immediately.
3. After the two seconds have elapsed, verify that `utterances` contains exactly one English utterance. The pending word from the interrupted instruction should have been discarded.

## 5. Start with one required voice missing

1. Before loading the game, set `speechSynthesis.getVoices = () => [{ lang: 'en-GB', name: 'Daniel', localService: true }]` in the CDP setup script.
2. Wait for `#screen-start[data-state="error"]`. The message to the parent should identify Polish as the missing voice.
3. Repeat in a fresh session with a single `pl-PL` voice named “Zosia”. The message should now identify English as the missing voice.
