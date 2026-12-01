# Scenariusze E2E w Chrome

Zbuduj stronę poleceniem `npm run build` i udostępnij katalog `dist/` przez serwer z [instrukcji projektu](../AGENTS.md#komendy). Każdy scenariusz zacznij od otwarcia `http://localhost:8000/` w czystej sesji Chrome. Na komputerze ustaw widok 1280×700. Klikaj widoczne przyciski i czekaj na gotowość ekranu, np. na odblokowanie głośnika w pytaniu. Po każdym scenariuszu sprawdź, czy konsola nie zgłosiła błędu i czy Local Storage gry jest pusty.

W automatyzacji użyj Chrome DevTools Protocol (CDP). Przed nawigacją zarejestruj poniższy kod przez `Page.addScriptToEvaluateOnNewDocument`. Zapisuje kolejne słowa przekazane do syntezy i kończy wypowiedź, dzięki czemu test może wybrać obrazek według podpisu. Przed kliknięciem Start poczekaj na `#screen-start[data-state="ready"]`.

```js
window.spokenWords = [];
speechSynthesis.speak = utterance => {
  window.spokenWords.push(utterance.text);
  setTimeout(() => utterance.dispatchEvent(new Event('end')), 0);
};
```

## 1. Pomyłka i ukończenie lekcji bez rozpoznawania mowy

1. Przed załadowaniem gry ustaw w sesji testowej `window.SpeechRecognition` i `window.webkitSpeechRecognition` na `undefined`. Kliknij Start, a następnie raz kliknij kafelek tematu myszką.
2. Sprawdź, że licznik pokazuje 10 i widać cztery różne podpisane obrazki. Zapamiętaj słowo i podpisy. Kliknij obrazek z innym podpisem.
3. Poczekaj na powtórzenie słowa i odblokowanie odpowiedzi. Słowo, cztery obrazki i licznik mają być takie jak przed pomyłką.
4. Wybierz właściwy obrazek. Przy kolejnych pytaniach sprawdzaj licznik od 9 do 1 i wybieraj podpis odpowiadający bieżącej wypowiedzi.
5. Po dziesiątej poprawnej odpowiedzi oczekuj ekranu końca, a potem samoczynnego powrotu do menu. Mikrofon powinien pozostać ukryty przez całą lekcję.

## 2. Kontynuacja i porzucenie lekcji

1. Kliknij Start, wybierz temat i poprawnie odpowiedz na pierwsze pytanie. Przy liczniku 9 zapamiętaj słowo i cztery podpisy.
2. Kliknij domek. Powinno pojawić się potwierdzenie z dwoma przyciskami. Wybierz „Graj dalej”. Potwierdzenie znika, a gra wznawia to samo pytanie z tymi samymi odpowiedziami i licznikiem 9.
3. Ponownie kliknij domek i tym razem wybierz „Wyjdź”. Gra wraca do menu tematów. Otwórz ten sam temat i sprawdź, że nowa lekcja zaczyna się od 10.

## 3. Wybór tematu dotykiem

1. Przed otwarciem gry włącz emulację telefonu 360×640 z obsługą dotyku. Używaj dotknięć (w automatyzacji np. zdarzeń CDP `Input.dispatchTouchEvent`).
2. Dotknij Start, potem jednego kafelka. Menu pozostaje widoczne i wybrany kafelek jest podświetlony.
3. Dotknij innego kafelka. Podświetlenie przechodzi na niego, a lekcja jeszcze się nie zaczyna.
4. Dotknij tego samego kafelka ponownie. Sprawdź, że otwiera się lekcja z czterema widocznymi obrazkami w układzie 2×2 i licznikiem 10.
