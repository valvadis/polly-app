# AGENTS.md

Ten plik aktualizujemy przy każdej zmianie, która dotyka opisanych tu rzeczy: wymagań, komend, struktury plików albo konwencji. Sekcja „Wymagania” rozstrzyga spory o to, jak gra ma działać.

## Projekt

Gra do powtórek angielskiego słownictwa dla dwóch chłopców. Służy wyłącznie do powtórek słów, które poznali w szkole i przedszkolu; nie wprowadza nowych słów i nie zastępuje lekcji. Obaj korzystają z tej samej gry i tych samych tematów. Gra nie zakłada czytania; obsługa myszką i mikrofonem. Rodzic uruchamia grę, a poza nią utrzymuje listy słów i obrazki, edytując pliki.

Statyczna strona w czystym HTML/CSS/JS: bez frameworków, kroku budowania, serwera aplikacji, kont i bazy danych. Przeglądarki: Chrome na macOS (tu gra jest sprawdzana na bieżąco) oraz telefony: Chrome na Androidzie i Safari albo Chrome na iPhonie (układ i dotyk sprawdzone tylko w emulacji Chrome; na prawdziwych urządzeniach jeszcze nie).

## Wymagania

### Przebieg i nawigacja
- Cztery ekrany: **Start** (jeden duży przycisk) → **Menu tematów** (kafelki z ikoną tematu) → **Lekcja** (słuchanie, potem mówienie) → **Koniec** (pochwała głosem, wesoły dźwięk, automatyczny powrót do menu).
- Domek jest tylko w lekcji i na ekranie końca; prowadzi do menu. Z lekcji dopiero po potwierdzeniu obrazkowym (bez tekstu i głosu). Wyjście niczego nie zapisuje. Na ekran Start gra wraca tylko po odświeżeniu strony.
- Myszka: nazwa tematu pada po najechaniu na kafelek (po 200 ms), a kliknięcie od razu zaczyna lekcję. Dotyk: pierwsze dotknięcie kafelka podświetla go i odtwarza nazwę, drugie dotknięcie tego samego kafelka zaczyna lekcję.
- Jeden poziom trudności, parametry stałe (`js/config.js`): słuchanie 4 obrazki do wyboru i 10 pytań, mówienie 5 obrazków.
- Na ekranie lekcji pasek postępu i liczba słów do końca bieżącego etapu; licznik tylko maleje.

### Słuchanie („słyszysz, klikasz”)
- Gra wypowiada angielskie słowo i pokazuje 4 obrazki z tego samego tematu, dokładnie jeden poprawny. Pod każdym obrazkiem angielski podpis.
- Polskie polecenie („Posłuchaj i kliknij obrazek.”) tylko przed pierwszym pytaniem. Duży głośnik powtarza słowo bez limitu.
- Dobra odpowiedź: dźwięk sukcesu, podświetlenie, następne pytanie.
- Zła odpowiedź: dźwięk pomyłki, gra powtarza słowo i czeka, aż dziecko kliknie właściwy obrazek (do skutku, bez podpowiedzi). Zawsze 10 pytań; błąd niczego nie dokłada.
- Temat z mniej niż 10 słowami: słowa się powtarzają, ale nigdy dwa razy z rzędu.
- Po kliknięciu odpowiedzi obrazki są zablokowane do końca reakcji gry; nowe pytanie odblokowuje się po 300 ms.

### Mówienie („widzisz, mówisz”)
- Ocena celowo łagodna: rozpoznawanie mowy dzieci bywa zawodne, więc gra nigdy nie mówi wprost, że dziecko powiedziało źle.
- Jeden obrazek; polskie polecenie („Powiedz po angielsku, co to jest.”) tylko przy pierwszym. 5 różnych słów (4, gdy temat ma 4).
- Dziecko klika duży mikrofon (wyraźnie pokazuje, że gra słucha) i mówi. Druga próba wymaga ponownego kliknięcia.
- Uznanie: oczekiwane słowo (albo zapis z `accept`) występuje jako całe wyrazy w którymkolwiek wariancie rozpoznania. Wielkość liter, interpunkcja, przedimki (a, an, the) i dodatkowe słowa są ignorowane; liczba mnoga i cyfry tylko przez `accept`.
- Uznana odpowiedź: dźwięk sukcesu, wzorcowa wymowa, następny obrazek.
- Nieuznana próba (także ok. 6 s ciszy): dźwięk pomyłki i prośba „Powiedz jeszcze raz.”. Po drugiej: dźwięk pomyłki, gra wymawia słowo i idzie dalej.
- Angielski podpis pod obrazkiem pojawia się dopiero po uznanej odpowiedzi albo po drugiej nieudanej próbie (po pierwszej go nie ma).
- Brak rozpoznawania mowy albo mikrofonu (także awaria w trakcie) pomija (resztę) mówienia; lekcja kończy się zwykłym ekranem końca. Gdy z góry wiadomo, że mówienie nie zadziała, mikrofon w ogóle się nie pokazuje: na iPhonie w przeglądarce innej niż Safari (Chrome, Firefox, Edge) oraz po odmowie zgody albo usługi w tej samej wizycie.

### Treści
- Cała treść to `content.json` i `images/`. Dodanie słowa to jedna linijka w pliku i jeden PNG, bez zmian w kodzie:
  ```json
  { "id": "fruits", "name_pl": "Owoce", "words": [ { "en": "pear", "accept": ["pair"] } ] }
  ```
- `accept`: dodatkowe zapisy uznawane w mówieniu, głównie homofony i cyfry („pair”, „for”, „4”), które rozpoznawanie zwraca zamiast oczekiwanego słowa.
- Obrazki: `images/<id tematu>/<słowo>.png` (małe litery, spacje → myślniki), ikona tematu `images/<id tematu>/_topic.png`; kwadratowe, przezroczyste tło.
- Walidacja: słowo bez obrazka jest pomijane; temat bez ikony albo z mniej niż 4 słowami z obrazkami nie pojawia się w menu.
- Nazwa tematu jest odtwarzana z nagrania `sounds/pl/topics/<id tematu>.m4a`; nowy temat wymaga nagrania (`tools/record-polish.sh`).

### Dźwięk
- Angielskie słowa: synteza mowy przeglądarki, głos brytyjski, tempo 0,85. Brak angielskiego głosu → czytelny komunikat dla rodzica na ekranie Start zamiast ciszy.
- Polskie komunikaty (2 polecenia, prośba o powtórzenie, 5 losowanych pochwał, nazwy tematów) to nagrania w `sounds/pl/`; gra nie potrzebuje polskiego głosu.
- Nowa wypowiedź przerywa poprzednią (także nagranie); szybkie klikanie nie układa kolejki.
- Efekty (sukces, pomyłka, koniec lekcji) to osobne pliki audio, niezależne od mowy. Pochwała raz na lekcję, na ekranie końca: pochwała, dźwięk, powrót do menu.

### Interfejs
- Dziecko przechodzi całą grę bez czytania i bez precyzyjnych ruchów myszką. Każdy element ma obrazek lub ikonę; napisy tylko towarzyszą.
- Nic się nie przewija; gra działa pionowo i poziomo.
- Komputer (okno od 1024×640): cele co najmniej ok. 150 px z wyraźnymi odstępami.
- Telefon (okno węższe niż 900 px albo niższe niż 600 px, od 360×640): domek 64 px, głośnik 84 px, mikrofon 112 px, obrazki odpowiedzi od ok. 100 px, kafelki tematów od 88 px. Pionowo obrazki odpowiedzi są w układzie 2×2, a mikrofon pod obrazkiem; poziomo wszystko w jednym rzędzie.
- Element pod kursorem powiększa się albo dostaje obwódkę; przy dotyku lekko się wciska.
- Bez presji: brak limitu czasu, „żyć”, punktów i ekranu przegranej.
- Siedmiolatek przechodzi lekcję sam, łącznie z mówieniem; zgody na mikrofon udziela raz rodzic (w Chrome: „Zezwalaj przy każdej wizycie”).

### Technikalia
- Hosting statyczny z HTTPS (bez niego Chrome nie da mikrofonu). Aktualizacja treści = edycja pliku i ponowne wgranie.
- `content.json` pobierany przy starcie z pominięciem pamięci podręcznej. Start pojawia się po wczytaniu treści i głosu; obrazki są sprawdzane w tle, a kliknięcie Start przed końcem sprawdzania pokazuje spinner. Błąd treści, brak głosu albo brak tematów do gry → komunikat dla rodzica.
- Gra niczego nie zapisuje w przeglądarce (Local Storage pusty): brak postępów, wyników, historii i ustawień.
- Rozpoznawanie mowy: Web Speech API, angielski, kilka wariantów wyniku. Chrome wysyła dźwięk do chmury, więc bez internetu mówienie odpada. Sama gra niczego nie nagrywa ani nie przechowuje.
- Strona jest publiczna: żadnych zdjęć ani imion dzieci; obrazki i dźwięki tylko własne albo na licencji pozwalającej publikować (`CREDITS.md`).

## Komendy

| Cel | Komenda |
|---|---|
| Uruchomienie | `php -S localhost:8000` (albo `python3 -m http.server 8000`) w katalogu projektu, potem http://localhost:8000/ |
| Testy czystej logiki | `node tests/run.js` (kod wyjścia 1 przy błędzie) |
| Sprawdzenie składni JS (zamiast lintera) | `for f in js/*.js; do node --check "$f" || exit 1; done` |
| Sprawdzenie pliku treści | `python3 -m json.tool content.json > /dev/null` |
| Nagranie polskich komunikatów i nazw tematów (macOS) | `tools/record-polish.sh` |

Grę otwieraj zawsze przez serwer. Z `file://` nie działa pobieranie `content.json`, moduły ES ani mikrofon. Port trzymaj stały (8000), bo zgoda na mikrofon jest przypisana do adresu z portem. W DevTools włącz „Disable cache”, gdy podmieniasz obrazki.

## Mapa plików

```
favicon.svg, favicon.png, apple-touch-icon.png   ikona aplikacji (papuga z OpenMoji); tytuł karty: „Polly – angielski dla dzieci”
README.md      angielski opis projektu, uruchomienie lokalne i funkcje
index.html     cztery ekrany dziecka (Start, Menu, Lekcja, Koniec) jako <section>; ikony SVG w <symbol>
style.css      cały wygląd: rozmiary w zmiennych CSS (komputer w :root, telefon w media queries na końcu pliku), układ bez przewijania
content.json   JEDYNY plik treści: tematy, słowa, `accept`
images/<id tematu>/_topic.png    ikona tematu w menu
images/<id tematu>/<słowo>.png   obrazek słowa
CREDITS.md     źródła i licencje grafik i nagrań
.htaccess      (serwer Apache) każe przeglądarce sprawdzać przy każdym otwarciu, czy HTML/JS/CSS/JSON się zmieniły; bez tego po wgraniu nowej wersji gra potrafi działać na starych plikach z pamięci podręcznej
js/config.js   wszystkie stałe: parametry lekcji, głos angielski, tempo, opóźnienia, ścieżki polskich nagrań (PL_CLIPS)
js/main.js     rozruch, ekran Start (z komunikatami dla rodzica), menu, nawigacja domkiem
js/content.js  pobranie content.json bez cache (loadContent), walidacja tematów zapytaniami HEAD (validateTopics), doczytywanie obrazków (preloadImages, preloadTopic)
js/audio.js    odtwarzanie plików dźwiękowych przez Web Audio: unlockAudio() w kliknięciu Start, preloadAudio(), playAudio(), sesja audio iPhone'a
js/voice.js    mowa: synteza angielska (czekanie na głosy, wybór głosu, odblokowanie na iPhonie), polskie nagrania, say() przerywające poprzedni komunikat
js/sounds.js   efekty dźwiękowe: playSound(), stopSounds() (przez audio.js)
js/progress.js pasek postępu etapu lekcji z liczbą słów, które zostały
js/lesson.js   przebieg lekcji (słuchanie → mówienie → koniec → menu), LessonRun, potwierdzenie wyjścia
js/listening.js  słuchanie na ekranie: 4 obrazki, głośnik, blokada, podświetlenie
js/speaking.js   mówienie na ekranie: obrazek, mikrofon, dwie próby, pominięcie bez mikrofonu
js/recognition.js  jedna próba nasłuchu (SpeechRecognition) → heard / silence / unavailable / stopped; recognitionProblem() mówi, czy mówienie trzeba pominąć
js/debug.js    narzędzie deweloperskie: debugLog() pisze do konsoli, a z ?debug w adresie także na dole ekranu (telefon nie ma konsoli)
js/questions.js  CZYSTA logika: kolejka 10 pytań słuchania, dobór opcji i obrazków do mówienia
js/matching.js   CZYSTA logika: czy wypowiedź zawiera oczekiwane słowo (normalizacja, przedimki, `accept`)
sounds/        success.m4a, mistake.m4a, finish.m4a (własne, wygenerowane tony; AAC, kilka KB na plik)
sounds/pl/     polskie komunikaty (polecenia, prośba o powtórzenie, 5 pochwał) i topics/<id>.m4a (nazwy tematów)
tools/record-polish.sh   nagrywa sounds/pl/ otwartą syntezą Piper, głos „gosia”; tu są treści komunikatów (narzędzie, nie część gry; za pierwszym razem instaluje Pipera do ~/.cache/polly-piper)
tests/run.js   testy czystej logiki (narzędzie deweloperskie, uruchamiane w Node)
```

## Konwencje niewidoczne z kodu

- **Nic spoza „Wymagań”.** Dodajemy tylko obsługę błędów i narzędzia deweloperskie, nazwane wprost jako takie. Nie ma poziomów trudności, ekranu ustawień ani wejścia rodzica: rodzic edytuje tylko pliki (`content.json`, `images/`, `js/config.js`).
- **Kolejka mowy:** jedna reakcja gry (np. polecenie i słowo) to jeden komunikat `say([...])`, odtwarzany po kolei. Następny komunikat przerywa go w całości. Efekty dźwiękowe tej reguły nie podlegają.
- **Dźwięk z plików idzie przez Web Audio** (`audio.js`), nie przez elementy `<audio>`: jeden `AudioContext` odblokowany w kliknięciu Start gra potem wszystko, także na iPhonie. Na iPhonie sesja audio jest ustawiana na `playback` (dźwięk także w trybie cichym), a `recognition.js` przełącza ją na `auto` na czas nasłuchu, bo `playback` nie dopuszcza mikrofonu.
- **Odblokowanie w kliknięciu Start:** `unlockAudio()` zawsze, `unlockSpeech()` (cicha wypowiedź) tylko na iPhonie, gdzie synteza inaczej nie ruszy. W Chrome nie dodawaj takiej wypowiedzi i nie wołaj `speechSynthesis.cancel()` bez potrzeby: cancel() tuż po rozpoczęciu wypowiedzi potrafi zawiesić syntezę (gra wtedy milknie).
- **Układ responsywny:** rozmiary zmieniaj przez zmienne CSS, nie przez nowe sztywne piksele. Wewnątrz ekranu używaj jednostek `cqw` / `cqh` / `cqmin` (ekran `.screen` jest kontenerem) zamiast `vw` / `vh`, bo na telefonie pasek adresu zmienia wysokość okna. `:hover` tylko w `@media (hover: hover)`, bo na ekranie dotykowym „przykleja się” po dotknięciu.
- **Dotyk a myszka:** `main.js` zapamiętuje rodzaj ostatniego wskaźnika (`pointerdown`); kafelki tematów działają dwuetapowo tylko dla dotyku.
- **Pusta lista głosów** (bywa na Androidzie) nie blokuje gry: wypowiedź dostaje sam język `en-GB`. Komunikat o braku głosu pojawia się tylko, gdy lista jest, a angielskiego na niej nie ma.
- **Każde czekanie w lekcji idzie przez `LessonRun`** (`run.wait`, `run.waitFor`, `run.step`). Dzięki temu „wyjdź” przerywa wszystko naraz i z porzuconej lekcji nic się już nie odzywa. Reakcje gry (wypowiedź, efekt) to `run.step(...)`: przerwane potwierdzeniem wyjścia, powtarzają się po „graj dalej”. Czekając na kliknięcie, ustaw `run.onResume` (np. powtórzenie słowa).
- **Ładowanie:** przy starcie nie pobieramy obrazków słów. Istnienie obrazka sprawdza zapytanie HEAD (z powrotem do `new Image()`, gdy serwer go nie obsługuje). Obrazki tematu pobiera `preloadTopic()` po najechaniu na kafelek, a lekcja czeka na nie najwyżej `TOPIC_PRELOAD_WAIT_MS`. Moduły JS są wymienione w `index.html` jako `modulepreload`: nowy moduł dopisz też tam.
- **Czysta logika** (`questions.js`, `matching.js`) nie dotyka DOM ani API przeglądarki i dostaje `rng` z zewnątrz. Każdą regułę, której nie da się sprawdzić okiem (np. „nigdy dwa razy z rzędu”), pokrywa test w `tests/run.js`.
- **Mowa:** synteza przeglądarki tylko po angielsku: preferowane nazwy z `config.js` (Daniel…), potem dowolny głos systemowy, a na końcu sieciowy. Spośród wariantów tego samego głosu gra bierze najlepszy: Premium, potem Enhanced, potem zwykły. Chrome podaje listę głosów porcjami, więc `voice.js` czeka, aż lista przestanie się zmieniać, a na późniejsze `voiceschanged` wybiera głos jeszcze raz. Nowo zainstalowany głos Chrome widzi dopiero po pełnym zamknięciu (Cmd+Q).
- **Polskie komunikaty to nagrania**, nie synteza: `say([{ clip: url }, { text: 'word' }])` łączy nagranie i angielskie słowo w jeden komunikat, a nowy komunikat przerywa też nagranie. Zmiana tekstu komunikatu albo nowy temat: popraw `tools/record-polish.sh` lub `content.json` i uruchom skrypt. Brak nagrania nazwy tematu nie blokuje gry (temat jest po prostu cichy, a konsola to zgłasza).
- **Rozpoznawanie mowy:** każda próba (`listenOnce()`) to nowa instancja `SpeechRecognition`. Na czas nasłuchu ustaw `run.onPause`, żeby potwierdzenie wyjścia go przerywało. Konsola wypisuje „Rozpoznane warianty: [...]” dla każdej próby; z tych wpisów buduje się listy `accept` w `content.json`.
- **Mówienie bez mikrofonu:** brak API albo błąd z grupy „niedostępne” (`not-allowed`, `service-not-allowed`, `audio-capture`, `network`, `language-not-supported`) pomija resztę mówienia bez komunikatu dla dziecka. Po `not-allowed` i `service-not-allowed` kolejne lekcje pomijają mówienie od razu, aż do odświeżenia strony.
- **iPhone: rozpoznawanie mowy tylko w Safari.** W Chrome i innych przeglądarkach na iOS konstruktor istnieje, ale nasłuch od razu kończy się `service-not-allowed`, bez pytania o zgodę (https://bugs.webkit.org/show_bug.cgi?id=239816). Samo sprawdzenie, czy `webkitSpeechRecognition` istnieje, niczego więc nie dowodzi; `recognition.js` rozpoznaje te przeglądarki po User-Agencie. W Safari wymaga włączonego dyktowania (Ustawienia → Ogólne → Klawiatura).
- **Diagnostyka na telefonie:** adres z dopiskiem `?debug` pokazuje na ekranie wybrany głos, powód pominięcia mówienia i rozpoznane warianty. Komunikaty, które mają tam trafić, wypisuj przez `debugLog()`, nie `console.info()`.
- **Nazwy plików obrazków:** słowo `en` małymi literami, spacje zamienione na myślniki, tylko `.png`. Hosting rozróżnia wielkość liter, a macOS nie, więc błąd wychodzi dopiero po publikacji.
- **Grafiki:** OpenMoji (CC BY-SA 4.0), część przerobiona albo dorysowana w ich stylu (lista w `CREDITS.md`). Każde nowe źródło i każdą przeróbkę dopisz do `CREDITS.md`.
- **Spójność obrazków:** obrazki w jednym temacie muszą do siebie pasować (ta sama perspektywa, kontur 2 px, paleta OpenMoji, podobna wielkość obiektu w kadrze) i nie mogą być łatwe do pomylenia, bo w słuchaniu dowolne 4 obrazki tematu trafiają razem. Nowe obrazki rysuj jako SVG `viewBox="0 0 72 72"`, renderuj do PNG 618×618 z przezroczystym tłem i zanim je dodasz, porównaj na arkuszu z resztą tematu. Zwierzęta są rysowane z boku, w całej postaci, **bez oczu, nosa i pyska** (tak jak oryginały OpenMoji: sylwetka, kontur 2 px, 1–3 płaskie kolory, cień w ciemniejszym odcieniu); nie dodawaj im twarzy z kreskówki. Gdy OpenMoji nie ma zwierzęcia w całej postaci, najpierw poszukaj w nim podobnego zwierzęcia i przerób je (chomik powstał z bobra 1F9AB: usunięty ogon, inne kolory, większe ucho); własny rysunek od zera to ostateczność, bo trudno trafić w ich kreskę.
- **Język:** interfejs, komentarze i komunikaty po polsku; identyfikatory w kodzie po angielsku.
- **Nie publikować** `.idea/`, `AGENTS.md`, `tools/` ani `tests/`.

## Definicja ukończenia

Praca jest skończona, gdy:

1. `node tests/run.js` kończy się bez błędów, a składnia JS i `content.json` przechodzi sprawdzenia z sekcji „Komendy”.
2. Gra otwarta przez serwer w Chrome nie ma błędów w konsoli, a zmienione zachowanie sprawdzono w prawdziwej przeglądarce. Dźwięku i mikrofonu nie da się sprawdzić bez oka i ucha: jeśli ich nie sprawdzono, mówimy to wprost.
3. Przy oknie 1280×700 nie ma przewijania, a cele mają co najmniej 150 px. Po zmianie układu: w emulacji telefonu (360×640, 640×360, 390×844, 844×390) nic nie wychodzi poza ekran i nic na siebie nie nachodzi.
4. Nie przybyło nic spoza „Wymagań” (poza obsługą błędów i narzędziami deweloperskimi), a Local Storage jest pusty.
5. Nowe grafiki i dźwięki mają źródło w `CREDITS.md`.
6. `AGENTS.md` jest zaktualizowany: wymagania, mapa plików, komendy, konwencje.

## Do sprawdzenia ręcznie

- Mówienie na prawdziwym mikrofonie z dziećmi.
- Dostrojenie `accept` do tego, co rozpoznawanie zwraca dla głosów dzieci (wpisy „Rozpoznane warianty” w konsoli).
- Ocena głosu angielskiego i tempa na ucho.
- Prawdziwy iPhone i telefon z Androidem: dźwięki i polskie nagrania (na iPhonie także w trybie cichym), angielska wymowa, układ przy pasku adresu przeglądarki i z wycięciem ekranu. Na iPhonie w Chrome gra działa bez mówienia (potwierdzone przez właściciela: tam rozpoznawanie mowy jest niedostępne); mówienie w Safari na iPhonie i w Chrome na Androidzie nie było jeszcze sprawdzone.
