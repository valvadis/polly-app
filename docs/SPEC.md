# Specyfikacja gry Polly

## Projekt

Gra do powtórek angielskiego słownictwa dla dwóch chłopców. Służy wyłącznie do powtórek słów, które poznali w szkole i przedszkolu; nie wprowadza nowych słów i nie zastępuje lekcji. Obaj korzystają z tej samej gry i tych samych tematów. Gra nie zakłada czytania; obsługa myszką i mikrofonem. Rodzic uruchamia grę, a poza nią utrzymuje listy słów i obrazki, edytując pliki.

Statyczna strona w HTML, CSS i TypeScript. Kompilator TypeScript sprawdza typy, a Vite buduje moduły JavaScript dla przeglądarki. Gra działa bez frameworka, serwera aplikacji, kont i bazy danych. Przeglądarki: Chrome na macOS (tu gra jest sprawdzana na bieżąco) oraz telefony: Chrome na Androidzie i Safari albo Chrome na iPhonie (układ i dotyk sprawdzone tylko w emulacji Chrome; na prawdziwych urządzeniach jeszcze nie).

Kod gry znajduje się w `src/`, a edytowalne zasoby w `public/`. Poniższe ścieżki do zasobów są względne wobec `public/`. Polecenie `npm run build` składa stronę gotową do publikacji w `dist/`.

## Wymagania

### Przebieg i nawigacja
- Cztery ekrany: **Start** (jeden duży przycisk) → **Menu tematów** (kafelki z ikoną tematu) → **Lekcja** (słuchanie, potem mówienie) → **Koniec** (pochwała głosem, wesoły dźwięk, automatyczny powrót do menu).
- Domek jest tylko w lekcji i na ekranie końca; prowadzi do menu. Z lekcji dopiero po potwierdzeniu obrazkowym (bez tekstu i głosu). Wyjście niczego nie zapisuje. Na ekran Start gra wraca tylko po odświeżeniu strony.
- Myszka: nazwa tematu pada po najechaniu na kafelek (po 200 ms), a kliknięcie od razu zaczyna lekcję. Dotyk: pierwsze dotknięcie kafelka podświetla go i odtwarza nazwę, drugie dotknięcie tego samego kafelka zaczyna lekcję.
- Jeden poziom trudności, parametry stałe (`src/config.ts`): słuchanie 4 obrazki do wyboru i 10 pytań, mówienie 5 obrazków.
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
- Przeglądarka czyta nazwę tematu po polsku z pola `name_pl` w `content.json`.

### Dźwięk
- Przeglądarka wymawia angielskie słowa w tempie 0,85. Preferowany jest głos brytyjski.
- Dwa polecenia, prośbę o powtórzenie, pięć losowanych pochwał i nazwy tematów czyta polski głos przeglądarki w naturalnym tempie (1,0).
- Gdy na liście głosów brakuje polskiego lub angielskiego, ekran Start wskazuje rodzicowi brakujący język. Przy pustej liście gra uruchamia się i przekazuje przeglądarce język każdej wypowiedzi.
- Nowa wypowiedź przerywa cały poprzedni komunikat, także gdy po polskim poleceniu miało paść angielskie słowo.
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
- Hosting statyczny z HTTPS (bez niego Chrome nie da mikrofonu). Aktualizacja treści = edycja pliku w `public/`, ponowne zbudowanie i wgranie strony.
- `content.json` jest pobierany przy starcie z pominięciem pamięci podręcznej. Start pojawia się po wczytaniu treści i sprawdzeniu głosów. Obrazki są sprawdzane w tle, a kliknięcie Start przed końcem sprawdzania pokazuje spinner. Błąd treści, brak głosu albo brak tematów do gry → komunikat dla rodzica.
- Gra niczego nie zapisuje w przeglądarce (Local Storage pusty): brak postępów, wyników, historii i ustawień.
- Rozpoznawanie mowy: Web Speech API, angielski, kilka wariantów wyniku. Chrome wysyła dźwięk do chmury, więc bez internetu mówienie odpada. Sama gra niczego nie nagrywa ani nie przechowuje.
- Strona jest publiczna: żadnych zdjęć ani imion dzieci; obrazki i dźwięki tylko własne albo na licencji pozwalającej publikować (`CREDITS.md`).
