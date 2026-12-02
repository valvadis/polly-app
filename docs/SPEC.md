# Polly game specification

## Project

Polly helps two boys review English vocabulary they have already learned at school and preschool. It supplements their lessons and introduces no new words. Both children use the same game and topics. They can play with a mouse and microphone without having to read. A parent starts the game and maintains the word lists and pictures by editing files outside the game.

Polly is a static site written in HTML, CSS, and TypeScript. The TypeScript compiler checks the types, and Vite builds the JavaScript modules for the browser. The game runs without a framework, application server, accounts, or database. It is tested regularly in Chrome on macOS. Target mobile browsers are Chrome on Android and Safari or Chrome on iPhone. Mobile layout and touch controls have been checked in Chrome emulation and still need verification on physical devices.

Game code lives in `src/` and editable assets in `public/`. Asset paths below are relative to `public/`. Run `npm run build` to produce the deployable site in `dist/`.

## Requirements

### Game flow and navigation

- The four screens are **Start**, **Topic menu**, **Lesson**, and **End**. Start has one large button. The menu shows a tile with an icon for each topic. A lesson starts with listening and continues with speaking. The End screen gives spoken praise, plays a cheerful sound, and automatically returns to the menu.
- The topic menu shows the tiles in this order: “Kolory”, “Liczby”, “Owoce i warzywa”, “Zwierzęta”, “Dom”, “Rodzina i ciało”, “Szkoła”, and “Przymiotniki”.
- The Home button appears on the Lesson and End screens and leads to the topic menu. Leaving a lesson requires confirmation through a picture-only dialog with no text or speech. Leaving discards the lesson. Reloading the page is the only way back to Start.
- With a mouse, hovering over a tile for 200 ms reads its topic name. Clicking starts the lesson immediately. On a touchscreen, the first tap highlights the tile and reads its name. A second tap on the same tile starts the lesson.
- There is one difficulty level. The parameters in `src/config.ts` specify ten listening questions with four picture choices each, followed by five speaking pictures.
- During the lesson, show a progress bar and a count of the words left in the current stage. The count can only decrease within that stage.

### Listening (hear the word and choose a picture)

- Say an English word and show four captioned pictures from the same topic. Exactly one is correct. Put the English caption below each picture.
- Give the Polish instruction “Posłuchaj i kliknij obrazek.” (“Listen and click the picture”) only before the first question. The child can click the large speaker button to repeat the English word as often as needed.
- After a correct answer, play the success sound, highlight the picture, and move to the next question.
- After an incorrect answer, play the mistake sound, repeat the word, and wait for the child to choose the correct picture. Allow as many attempts as needed without giving hints. The stage always has ten questions.
- In a topic with fewer than ten words, words repeat, but the same word never occurs twice in a row.
- After a click, lock the pictures until the game finishes its response. Unlock each new question after 300 ms.

### Speaking (see a picture and say the word)

- Give gentle feedback. Recognition of children's speech can be unreliable, so the game never tells a child they pronounced a word incorrectly.
- Show one picture at a time. Give the Polish instruction “Powiedz po angielsku, co to jest.” (“Say what this is in English”) only for the first picture. Choose five different words, or all four if the topic has four words.
- The child clicks the large microphone button and speaks. The button clearly indicates when the game is listening. A second attempt requires another click.
- Accept a response if any recognition alternative contains the expected word or an `accept` entry as a sequence of whole words. Ignore case, punctuation, articles (`a`, `an`, `the`), and surrounding words. Plural forms and digits count as alternative answers only when listed in `accept`.
- After an accepted response, play the success sound, pronounce the word in English, and move to the next picture.
- About six seconds of silence counts as an unsuccessful attempt. After the first unsuccessful attempt, play the mistake sound and say “Powiedz jeszcze raz.” (“Say it again”). After the second, play the mistake sound, pronounce the English word, and move on.
- Reveal the English caption under the picture only after an accepted response or a second unsuccessful attempt. Keep it hidden after the first unsuccessful attempt.
- If recognition or the microphone is unavailable, including partway through a stage, skip the remaining speaking pictures and show the usual End screen. Hide the microphone when unavailability is known in advance. This applies to iPhone browsers other than Safari (including Chrome, Firefox, and Edge), and after the user denies permission or the service refuses it during the same visit.

### Content

- The “Owoce i warzywa” (“Fruit and Vegetables”) topic draws from one shared list of fruit and vegetables, including `blueberries`, `pear`, `kiwi`, `peach`, `beans`, and `pumpkin`. Its tile shows an apple and a carrot.
- The “Zwierzęta” (“Animals”) topic includes `donkey`, `panda`, `chicken` (illustrated with a chick), `elephant`, `giraffe`, and `monkey`.
- The “Dom” (“House”) topic includes `house`, `clock`, `mirror`, and `bed`. The `bedroom`, `bathroom`, `living room`, `kitchen`, and `dining room` pictures show whole rooms in matching isometric cutaway views. The `bed` picture shows the furniture on its own.
- The “Przymiotniki” (“Adjectives”) topic includes the pairs `big` and `small`, `hard` and `soft`, `fast` and `slow`, `clean` and `dirty`, `long` and `short`, and `open` and `closed`. A stone illustrates `hard`, a sponge illustrates `soft`, a speeding red car illustrates `fast`, and a snail illustrates `slow`. The last three pairs use matching illustrations of a shirt, ribbon, or box, respectively.
- The “Rodzina i ciało” (“Family and Body”) topic draws from one shared list of family words, including `baby`, and body parts, including `hand`, `leg`, `arm`, `shoulder`, `head`, `hair`, `eyes`, `ears`, `belly`, `nose`, `mouth`, `teeth`, `foot`, `toes`, and `knee`.
- The “Szkoła” (“School”) topic includes `school`, `lesson`, `teacher`, `pupil`, `register` (the class attendance record), `book`, `pencil`, `ruler`, `crayon`, `pencil case`, `eraser`, `backpack`, `bicycle`, and `car`. The `teacher` picture shows a teacher holding a book, and the `lesson` picture shows a chalkboard on its own.
- All vocabulary and pictures live in `content.json` and `images/`. To add a word, add its entry and a matching PNG.

  ```json
  { "id": "fruits-and-vegetables", "name_pl": "Owoce i warzywa", "words": [ { "en": "pear", "accept": ["pair"] } ] }
  ```

- `accept` lists extra transcriptions that count as correct. Typical entries are homophones or digits returned by recognition, such as “pair”, “for”, and “4”.
- Store each word picture at `images/<topic-id>/<word>.png`, using lowercase letters and replacing spaces with hyphens. The topic icon is `images/<topic-id>/_topic.png`. Use square images with transparent backgrounds.
- Skip words with missing pictures. Hide topics that lack an icon or have fewer than four words with pictures.
- The browser reads the Polish topic name from `name_pl` in `content.json`.

### Audio

- The browser pronounces English words at a speech rate of 0.85, preferably using a British voice.
- The Polish browser voice reads the two instructions, the retry prompt, the topic names, and a random choice from five phrases of praise. Use the normal speech rate of 1.0.
- If a nonempty voice list lacks English or Polish, the Start screen tells the parent which language is missing. If the list is empty, the game starts and passes the language of each utterance to the browser.
- A new message interrupts the whole previous one, including an English word that was due to follow a Polish instruction.
- The success, mistake, and lesson completion sounds use separate audio files and play independently of speech. Once per lesson, the End screen gives praise, plays the completion sound, and returns to the menu, in that order.

### Interface

- A child can complete the game without reading or making precise mouse movements. Each control has a picture or icon. Text is supplementary.
- The game fits without scrolling in portrait and landscape.
- In desktop windows of 1024×640 or larger, targets are at least about 150 px with clear spacing between them.
- Use the phone layout when the window is narrower than 900 px or shorter than 600 px. Support phones from 360×640. The Home button is 64 px, the speaker 84 px, and the microphone 112 px. Answer pictures start at about 100 px and topic tiles at 88 px. In portrait, arrange the answers in a 2×2 grid and put the microphone below the speaking picture. In landscape, arrange the lesson controls and pictures in one row.
- Hovering enlarges a control or outlines it. A tap gives a slight pressed effect.
- Let the child play without a time limit, lives, points, or a loss screen.
- A seven-year-old should be able to complete a lesson independently, including speaking. A parent grants microphone permission once using Chrome's option to allow access on every visit.

### Technical requirements

- Use static hosting with HTTPS for microphone access in Chrome. To update content, edit the files in `public/`, rebuild, and upload the site.
- Fetch `content.json` at startup, bypassing the cache. Show Start once the content has loaded and voices have been checked. Check pictures in the background. If the child clicks Start before the checks finish, show a spinner. Show a parent-facing message for content errors, a missing voice, or a lack of playable topics.
- Keep Local Storage empty. The game stores no progress, scores, history, or settings in the browser.
- Use the Web Speech API for English recognition and request several alternatives. Chrome sends audio to a cloud service, so speaking practice needs an internet connection there. The game itself neither records nor stores audio.
- The site is public. Omit children's names and photos. Use original artwork and sounds or assets licensed for publication, and list their sources in [the credits](../public/CREDITS.md).
