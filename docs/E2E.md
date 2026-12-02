# Scenariusze E2E w Chrome

Uruchom `npm start` w katalogu projektu. Polecenie zbuduje stronę i uruchomi lokalny serwer. Każdy scenariusz zacznij od otwarcia `http://localhost:8000/` w czystej sesji Chrome. Na komputerze ustaw widok 1280×700. Klikaj widoczne przyciski i czekaj na gotowość ekranu, np. na odblokowanie głośnika w pytaniu. Po każdym scenariuszu sprawdź, czy konsola nie zgłosiła błędu i czy Local Storage gry jest pusty.

W automatyzacji użyj Chrome DevTools Protocol (CDP). Przed nawigacją zarejestruj poniższy kod przez `Page.addScriptToEvaluateOnNewDocument`. Pusta lista głosów pozwala sprawdzić, jaki język gra nadała każdej wypowiedzi. Obrazek wybieraj według ostatniej wypowiedzi z językiem `en-GB`. Przed kliknięciem Start poczekaj na `#screen-start[data-state="ready"]`.

```js
window.utterances = [];
speechSynthesis.getVoices = () => [];
speechSynthesis.speak = utterance => {
  window.utterances.push({ text: utterance.text, lang: utterance.lang });
  setTimeout(() => utterance.dispatchEvent(new Event('end')), 0);
};
```

## 1. Pomyłka i ukończenie lekcji bez rozpoznawania mowy

1. Przed załadowaniem gry ustaw w sesji testowej `window.SpeechRecognition` i `window.webkitSpeechRecognition` na `undefined`. Kliknij Start i najedź myszką na kafelek. Poczekaj na wypowiedź w `pl-PL` zgodną z polem `name_pl` tematu, potem kliknij kafelek.
2. Sprawdź, że po poleceniu „Posłuchaj i kliknij obrazek.” w `pl-PL` pada słowo w `en-GB`. Licznik pokazuje 10 i widać cztery różne podpisane obrazki. Zapamiętaj słowo i podpisy. Kliknij obrazek z innym podpisem.
3. Poczekaj na powtórzenie słowa i odblokowanie odpowiedzi. Słowo, cztery obrazki i licznik mają być takie jak przed pomyłką.
4. Wybierz właściwy obrazek. Przy kolejnych pytaniach sprawdzaj licznik od 9 do 1 i wybieraj podpis odpowiadający bieżącej wypowiedzi.
5. Po dziesiątej poprawnej odpowiedzi oczekuj ekranu końca, jednej pochwały w `pl-PL` z listy `PL_TEXTS.praises` i samoczynnego powrotu do menu. Mikrofon powinien pozostać ukryty przez całą lekcję.

## 2. Kontynuacja i porzucenie lekcji

1. Kliknij Start, wybierz temat i poprawnie odpowiedz na pierwsze pytanie. Przy liczniku 9 zapamiętaj słowo i cztery podpisy.
2. Kliknij domek. Powinno pojawić się potwierdzenie z dwoma przyciskami. Wybierz „Graj dalej”. Potwierdzenie znika, a gra wznawia to samo pytanie z tymi samymi odpowiedziami i licznikiem 9.
3. Ponownie kliknij domek i tym razem wybierz „Wyjdź”. Gra wraca do menu tematów. Otwórz ten sam temat i sprawdź, że nowa lekcja zaczyna się od 10.

## 3. Wybór tematu dotykiem

1. Przed otwarciem gry włącz emulację telefonu 360×640 z obsługą dotyku. Używaj dotknięć (w automatyzacji np. zdarzeń CDP `Input.dispatchTouchEvent`).
2. Dotknij Start, potem jednego kafelka. Menu pozostaje widoczne, kafelek jest podświetlony, a syntezator dostaje jego polską nazwę.
3. Dotknij innego kafelka. Podświetlenie przechodzi na niego, a w `utterances` pojawia się jego nazwa w `pl-PL`.
4. Dotknij tego samego kafelka ponownie. Sprawdź, że otwiera się lekcja z czterema widocznymi obrazkami w układzie 2×2 i licznikiem 10.

W osobnej sesji z emulacją iPhone’a opóźnij zdarzenie `end` dla cichej wypowiedzi odblokowującej syntezę (pojedyncza spacja) o sekundę. W tym czasie dotknij kolejno dwóch różnych kafelków. Po odblokowaniu w `utterances` powinna pojawić się tylko nazwa drugiego tematu.

## 4. Przerwanie polskiego polecenia

1. W kodzie rejestrującym wypowiedzi opóźnij zdarzenie `end` dla „Posłuchaj i kliknij obrazek.” o 2 sekundy. Rozpocznij lekcję.
2. Kliknij głośnik, gdy tylko się odblokuje. Gra ma od razu przekazać syntezatorowi angielskie słowo.
3. Po upływie 2 sekund sprawdź, że w `utterances` jest dokładnie jedna angielska wypowiedź. Przerwane polecenie nie powinno uruchomić słowa po raz drugi.

## 5. Brak głosu dla jednego języka

1. Przed załadowaniem gry ustaw `speechSynthesis.getVoices = () => [{ lang: 'en-GB', name: 'Daniel', localService: true }]` w skrypcie CDP.
2. Poczekaj na stan `error` ekranu Start. Komunikat dla rodzica powinien wskazać brak polskiego głosu.
3. Powtórz w nowej sesji z głosem `pl-PL` o nazwie „Zosia”. Tym razem komunikat powinien wskazać brak angielskiego głosu.
