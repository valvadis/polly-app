# AGENTS.md

[Specyfikacja gry](docs/SPEC.md) określa, jak ma działać Polly. Przy zmianie wymagań zaktualizuj `docs/SPEC.md`.

Aktualizuj ten plik przy zmianach komend, struktury plików lub konwencji.

## Komendy

| Cel | Komenda |
|---|---|
| Instalacja narzędzi | `npm ci` (Node.js 22.12 lub nowszy) |
| Przebudowanie `dist/` | `npm run build` |
| Uruchomienie | `npm start` w katalogu projektu buduje grę i udostępnia `dist/` pod http://localhost:8000/ |
| Wszystkie testy automatyczne | `npm test` (buduje grę, sprawdza typy testów i uruchamia trzy zestawy) |
| Jeden zestaw testów | `npm run test:unit`, `npm run test:integration` lub `npm run test:architecture` |
| Sprawdzenie typów aplikacji i testów | `npm run typecheck` |
| Sprawdzenie składni `public/content.json` | `npm run check:content` |

Grę otwieraj zawsze przez serwer. Z `file://` nie działa pobieranie `content.json`, moduły ES ani mikrofon. Port trzymaj stały (8000), bo zgoda na mikrofon jest przypisana do adresu z portem. W DevTools włącz „Disable cache”, gdy podmieniasz obrazki.

## Mapa plików

Katalogiem głównym serwera jest wynik budowania w `dist/`. Na hosting wgrywaj jego zawartość wraz z ukrytym plikiem `.htaccess`. Importy w `src/*.ts` mają rozszerzenie `.js`, którego przeglądarka użyje po kompilacji.

```
public/favicon.svg, public/favicon.png, public/apple-touch-icon.png   ikona aplikacji (papuga z OpenMoji); tytuł karty: „Polly – angielski dla dzieci”
package.json, package-lock.json   polecenia npm i wersje narzędzi
tsconfig.json  ścisłe sprawdzanie typów przez tsc
vite.config.ts   budowanie strony z src/ i public/ do dist/ oraz lokalny serwer na porcie 8000
src/types.d.ts, src/browser.d.ts   typy treści gry i rozszerzeń przeglądarki
README.md      angielski opis projektu, uruchomienie lokalne i funkcje
docs/SPEC.md   cel projektu i wymagania gry
docs/E2E.md    scenariusze do przejścia w Chrome
public/index.html     cztery ekrany dziecka (Start, Menu, Lekcja, Koniec) jako <section>; ikony SVG w <symbol>
public/style.css      cały wygląd: rozmiary w zmiennych CSS (komputer w :root, telefon w media queries na końcu pliku), układ bez przewijania
public/content.json   JEDYNY plik treści: tematy, słowa, `accept`
public/images/<id tematu>/_topic.png    ikona tematu w menu
public/images/<id tematu>/<słowo>.png   obrazek słowa
public/CREDITS.md     źródła i licencje grafik i efektów dźwiękowych
public/.htaccess      (serwer Apache) każe przeglądarce sprawdzać przy każdym otwarciu, czy HTML/JS/CSS/JSON się zmieniły; bez tego po wgraniu nowej wersji gra potrafi działać na starych plikach z pamięci podręcznej
src/config.ts   parametry lekcji, ustawienia obu głosów, opóźnienia i teksty polskich komunikatów (PL_TEXTS)
src/main.ts     rozruch, ekran Start (z komunikatami dla rodzica), menu, nawigacja domkiem
src/content.ts  pobranie content.json bez cache (loadContent), walidacja tematów zapytaniami HEAD (validateTopics), doczytywanie obrazków (preloadImages, preloadTopic)
src/audio.ts    odtwarzanie plików dźwiękowych przez Web Audio: unlockAudio() w kliknięciu Start, preloadAudio(), playAudio(), sesja audio iPhone'a
src/voice.ts    synteza polska i angielska, oczekiwanie na głosy, odblokowanie na iPhonie i przerywanie komunikatów
src/voice-selection.ts   wybór głosu dla danego języka z listy udostępnionej przez przeglądarkę
src/sounds.ts   efekty dźwiękowe: playSound(), stopSounds() (przez audio.ts)
src/progress.ts pasek postępu etapu lekcji z liczbą słów, które zostały
src/lesson.ts   przebieg lekcji (słuchanie → mówienie → koniec → menu), LessonRun, potwierdzenie wyjścia
src/listening.ts  słuchanie na ekranie: 4 obrazki, głośnik, blokada, podświetlenie
src/speaking.ts   mówienie na ekranie: obrazek, mikrofon, dwie próby, pominięcie bez mikrofonu
src/recognition.ts  jedna próba nasłuchu (SpeechRecognition) → heard / silence / unavailable / stopped; recognitionProblem() mówi, czy mówienie trzeba pominąć
src/debug.ts    narzędzie deweloperskie: debugLog() pisze do konsoli, a z ?debug w adresie także na dole ekranu (telefon nie ma konsoli)
src/questions.ts  CZYSTA logika: kolejka 10 pytań słuchania, dobór opcji i obrazków do mówienia
src/matching.ts   CZYSTA logika: czy wypowiedź zawiera oczekiwane słowo (normalizacja, przedimki, `accept`)
public/sounds/        success.m4a, mistake.m4a, finish.m4a (własne, wygenerowane tony; AAC, kilka KB na plik)
tests/unit/           reguły losowania, rozpoznane słowa, obsługa słownika i wybór głosu w izolacji
tests/integration/    współpraca konfiguracji i logiki pytań z plikami w dist/
tests/architecture/   niezależność logiki pytań i dopasowania od API przeglądarki
tests/tsconfig.json   sprawdzanie typów testów uruchamianych przez node:test i tsx
```

## Konwencje niewidoczne z kodu

- **Nic spoza [wymagań gry](docs/SPEC.md#wymagania).** Dodajemy tylko obsługę błędów i narzędzia deweloperskie, nazwane wprost jako takie. Nie ma poziomów trudności, ekranu ustawień ani wejścia rodzica: rodzic edytuje tylko pliki w `public/` (`content.json`, `images/`), a parametry w `src/config.ts`.
- **Kolejka mowy:** jedna reakcja gry (np. polecenie i słowo) to jeden komunikat `say([...])`, odtwarzany po kolei. Następny komunikat przerywa go w całości. Efekty dźwiękowe tej reguły nie podlegają.
- **Dźwięk z plików idzie przez Web Audio** (`audio.ts`), nie przez elementy `<audio>`: jeden `AudioContext` odblokowany w kliknięciu Start gra potem wszystko, także na iPhonie. Na iPhonie sesja audio jest ustawiana na `playback` (dźwięk także w trybie cichym), a `recognition.ts` przełącza ją na `auto` na czas nasłuchu, bo `playback` nie dopuszcza mikrofonu.
- **Odblokowanie w kliknięciu Start.** Kliknięcie zawsze wywołuje `unlockAudio()`. Na iPhonie `unlockSpeech()` dodatkowo odblokowuje syntezę cichą wypowiedzią. Jeśli dziecko zdąży dotknąć kilku kafelków w tym czasie, gra czyta nazwę ostatniego wybranego tematu. W Chrome na komputerze i Androidzie pomijamy cichą wypowiedź. Wywołuj `speechSynthesis.cancel()` przy przerywaniu mowy, bo zbędne wywołania potrafią zawiesić syntezę.
- **Układ responsywny:** rozmiary zmieniaj przez zmienne CSS, nie przez nowe sztywne piksele. Wewnątrz ekranu używaj jednostek `cqw` / `cqh` / `cqmin` (ekran `.screen` jest kontenerem) zamiast `vw` / `vh`, bo na telefonie pasek adresu zmienia wysokość okna. `:hover` tylko w `@media (hover: hover)`, bo na ekranie dotykowym „przykleja się” po dotknięciu.
- **Dotyk a myszka:** `main.ts` zapamiętuje rodzaj ostatniego wskaźnika (`pointerdown`); kafelki tematów działają dwuetapowo tylko dla dotyku.
- **Dostępność głosów.** Przy pustej liście głosów (np. na Androidzie) gra przekazuje syntezatorowi język wypowiedzi, `pl-PL` lub `en-GB`. Gdy lista zawiera głosy, ekran Start wskazuje rodzicowi, którego z wymaganych języków brakuje.
- **Każde czekanie w lekcji idzie przez `LessonRun`** (`run.wait`, `run.waitFor`, `run.step`). Dzięki temu „wyjdź” przerywa wszystko naraz i z porzuconej lekcji nic się już nie odzywa. Reakcje gry (wypowiedź, efekt) to `run.step(...)`: przerwane potwierdzeniem wyjścia, powtarzają się po „graj dalej”. Czekając na kliknięcie, ustaw `run.onResume` (np. powtórzenie słowa).
- **Ładowanie:** przy starcie nie pobieramy obrazków słów. Istnienie obrazka sprawdza zapytanie HEAD (z powrotem do `new Image()`, gdy serwer go nie obsługuje). Obrazki tematu pobiera `preloadTopic()` po najechaniu na kafelek, a lekcja czeka na nie najwyżej `TOPIC_PRELOAD_WAIT_MS`. Moduły JS są wymienione w `index.html` jako `modulepreload`: nowy moduł dopisz też tam.
- **Czysta logika** (`questions.ts`, `matching.ts`) działa bez DOM i API przeglądarki. Funkcje losujące dostają `rng` z zewnątrz. Reguły takie jak „nigdy dwa razy z rzędu” sprawdzamy w `tests/unit/`, a zależności tych modułów w `tests/architecture/`.
- **Wybór głosu.** Dla każdego języka gra wybiera preferowany głos z `src/config.ts` (np. Zosia lub Daniel), potem głos systemowy, a na końcu sieciowy. Preferuje kolejno warianty Premium, Enhanced i podstawowy. Chrome podaje głosy porcjami, więc gra czeka na oba języki do `VOICES_WAIT_MS` i aktualizuje wybór po `voiceschanged`.
- **Treść wypowiedzi.** W `say([...])` każda część ma pola `text` i `lang` (`pl` lub `en`). Teksty poleceń, prośby o powtórzenie i pochwał zmieniaj w `PL_TEXTS` w `src/config.ts`. W menu syntezator czyta `name_pl` z `public/content.json`.
- **Rozpoznawanie mowy:** każda próba (`listenOnce()`) to nowa instancja `SpeechRecognition`. Na czas nasłuchu ustaw `run.onPause`, żeby potwierdzenie wyjścia go przerywało. Konsola wypisuje „Rozpoznane warianty: [...]” dla każdej próby; z tych wpisów buduje się listy `accept` w `content.json`.
- **Mówienie bez mikrofonu:** brak API albo błąd z grupy „niedostępne” (`not-allowed`, `service-not-allowed`, `audio-capture`, `network`, `language-not-supported`) pomija resztę mówienia bez komunikatu dla dziecka. Po `not-allowed` i `service-not-allowed` kolejne lekcje pomijają mówienie od razu, aż do odświeżenia strony.
- **iPhone: rozpoznawanie mowy tylko w Safari.** W Chrome i innych przeglądarkach na iOS konstruktor istnieje, ale nasłuch od razu kończy się `service-not-allowed`, bez pytania o zgodę (https://bugs.webkit.org/show_bug.cgi?id=239816). Samo sprawdzenie, czy `webkitSpeechRecognition` istnieje, niczego więc nie dowodzi; `recognition.ts` rozpoznaje te przeglądarki po User-Agencie. W Safari wymaga włączonego dyktowania (Ustawienia → Ogólne → Klawiatura).
- **Diagnostyka na telefonie.** Adres z dopiskiem `?debug` pokazuje na ekranie oba wybrane głosy, powód pominięcia mówienia i rozpoznane warianty. Aby pokazać komunikat na ekranie, wypisz go przez `debugLog()`.
- **Nazwy plików obrazków:** słowo `en` małymi literami, spacje zamienione na myślniki, tylko `.png`. Hosting rozróżnia wielkość liter, a macOS nie, więc błąd wychodzi dopiero po publikacji.
- **Grafiki:** OpenMoji (CC BY-SA 4.0), część przerobiona albo dorysowana w ich stylu (lista w `public/CREDITS.md`). Każde nowe źródło i każdą przeróbkę dopisz do `public/CREDITS.md`.
- **Spójność obrazków:** obrazki w jednym temacie muszą do siebie pasować (ta sama perspektywa, kontur 2 px, paleta OpenMoji, podobna wielkość obiektu w kadrze) i nie mogą być łatwe do pomylenia, bo w słuchaniu dowolne 4 obrazki tematu trafiają razem. Nowe obrazki rysuj jako SVG `viewBox="0 0 72 72"`, renderuj do PNG 618×618 z przezroczystym tłem i zanim je dodasz, porównaj na arkuszu z resztą tematu. Zwierzęta są rysowane z boku, w całej postaci, **bez oczu, nosa i pyska** (tak jak oryginały OpenMoji: sylwetka, kontur 2 px, 1–3 płaskie kolory, cień w ciemniejszym odcieniu); nie dodawaj im twarzy z kreskówki. Gdy OpenMoji nie ma zwierzęcia w całej postaci, najpierw poszukaj w nim podobnego zwierzęcia i przerób je (chomik powstał z bobra 1F9AB: usunięty ogon, inne kolory, większe ucho); własny rysunek od zera to ostateczność, bo trudno trafić w ich kreskę.
- **Język:** interfejs, komentarze i komunikaty po polsku; identyfikatory w kodzie po angielsku.

## Definicja ukończenia

Praca jest skończona, gdy:

1. `npm test` kończy się bez błędów, a typy i `public/content.json` przechodzą sprawdzenia z sekcji „Komendy”.
2. Gra otwarta przez serwer w Chrome nie ma błędów w konsoli, a zmienione zachowanie sprawdzono w prawdziwej przeglądarce. Dźwięku i mikrofonu nie da się sprawdzić bez oka i ucha: jeśli ich nie sprawdzono, mówimy to wprost.
3. Przy oknie 1280×700 nie ma przewijania, a cele mają co najmniej 150 px. Po zmianie układu: w emulacji telefonu (360×640, 640×360, 390×844, 844×390) nic nie wychodzi poza ekran i nic na siebie nie nachodzi.
4. Nie przybyło nic spoza [wymagań gry](docs/SPEC.md#wymagania) (poza obsługą błędów i narzędziami deweloperskimi), a Local Storage jest pusty.
5. Nowe grafiki i dźwięki mają źródło w `public/CREDITS.md`.
6. Wymagania są aktualne w [docs/SPEC.md](docs/SPEC.md), a mapa plików, komendy i konwencje w `AGENTS.md`.
7. Przed zgłoszeniem zakończenia zadania uruchom `npm run build` po ostatniej zmianie. Sprawdź, czy polecenie zakończyło się pomyślnie, i zostaw aktualny `dist/` gotowy do publikacji.

Scenariusze do samodzielnego przeprowadzenia w Chrome opisuje [docs/E2E.md](docs/E2E.md).

## Do sprawdzenia ręcznie

- Mówienie na prawdziwym mikrofonie z dziećmi.
- Dostrojenie `accept` do tego, co rozpoznawanie zwraca dla głosów dzieci (wpisy „Rozpoznane warianty” w konsoli).
- Ocena brzmienia i tempa polskich komunikatów oraz angielskiej wymowy na ucho.
- Na prawdziwym iPhonie i telefonie z Androidem sprawdź oba głosy, efekty dźwiękowe (na iPhonie także w trybie cichym) oraz układ przy pasku adresu i wycięciu ekranu. Właściciel potwierdził, że Chrome na iPhonie pomija mówienie z powodu braku rozpoznawania mowy. Mówienie w Safari na iPhonie i w Chrome na Androidzie wymaga sprawdzenia.
