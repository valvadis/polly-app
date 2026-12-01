# Źródła grafik i dźwięków

Wszystkie obrazki w katalogu `images/` pochodzą z projektu **OpenMoji**, otwartego zestawu emoji i ikon.

- Autor: OpenMoji, https://openmoji.org/
- Licencja: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Pliki: PNG 618×618 z repozytorium https://github.com/hfg-gmuend/openmoji (katalog `color/618x618`).
- Zmiany: nazwy plików, zmienione według konwencji gry (`images/<id tematu>/<słowo>.png`). Obrazki nie są modyfikowane, z wyjątkami:
  - `images/colors/pink.png`, `gold.png` i `silver.png` to przekolorowane koło OpenMoji „red circle” (1F534): inny kolor wypełnienia, a dla złota i srebra gradient. Jako utwory zależne też są na licencji CC BY-SA 4.0.
  - `images/colors/grey.png`: to samo koło „red circle” (1F534) z szarym wypełnieniem (#9b9b9a).
  - `images/numbers/eleven.png` i `twelve.png`: ramka z „keycap: 10” (1F51F) z cyframi „1” i „2” z keycapów OpenMoji (0031, 0032), złożone obok siebie.
  - `images/animals/hamster.png`: „beaver” (1F9AB), czyli gryzoń w całej postaci z boku, przerobiony na chomika: bez ogona i zęba, rudo-biały, z większym okrągłym uchem, powiększony do kadru. (OpenMoji ma chomika tylko jako głowę z oczami, a pozostałe zwierzęta w grze to sylwetki bez oczu).
  - `favicon.svg`, `favicon.png` i `apple-touch-icon.png`: „parrot” (1F99C), bez zmian (PNG pomniejszone).
  - `images/house/stairs.png`: „stairway” (E202) bez strzałki; `plate.png`, `fork.png` i `knife.png`: osobne elementy rysunku „fork and knife with plate” (1F37D); `glass.png`: „glass of milk” (1F95B) z niebieskim wypełnieniem (woda); `door.png`, `window.png` i `chair.png`: bez zmian (1F6AA, 1FA9F, 1FA91).
  - `images/family/sister.png`, `brother.png` i `child.png` to OpenMoji „girl” (1F467), „boy” (1F466) i „child” (1F9D2), pomniejszone (żeby były niższe od dorosłych) i z koszulką w innym kolorze (różowa, zielona, pomarańczowa). Licencja: CC BY-SA 4.0.

Poniższe obrazki są **narysowane własnoręcznie w konwencji OpenMoji** (kontur 2 px, płaskie wypełnienia, paleta OpenMoji), bo OpenMoji nie ma ich w pełnej postaci. Na tej samej licencji CC BY-SA 4.0:
- `images/animals/frog.png`: sylwetka z boku, bez oczu, tak jak pozostałe zwierzęta w zestawie (OpenMoji ma żabę tylko jako głowę z oczami). Kolory z palety OpenMoji.
- `images/house/table.png`, `mug.png` oraz `dining-room.png` (stół z dwoma krzesłami z „chair” 1FA91).

Nowy obrazek z innego źródła dopisz tutaj z autorem i licencją. Strona jest publiczna, więc licencja musi pozwalać na publikację.

## Dźwięki

Pliki w `sounds/` (`success.m4a`, `mistake.m4a`, `finish.m4a`) to własne, syntetycznie wygenerowane tony, bez obcych praw, zapisane w formacie AAC. Można je podmienić na inne pliki (M4A, MP3 albo WAV); ścieżki ustawia się w pliku źródłowym `src/sounds.ts`.

## Polskie nagrania

Pliki w `sounds/pl/` (polecenia, prośba o powtórzenie, pochwały, nazwy tematów) są wygenerowane skryptem `tools/record-polish.sh` otwartą syntezą mowy **Piper** (https://github.com/OHF-Voice/piper1-gpl), polskim głosem „gosia” (`pl_PL-gosia-medium`, https://huggingface.co/rhasspy/piper-voices).

- Dane głosu „gosia”: CC0 (https://github.com/OHF-Voice/voice-datasets).
- Model bazowy, z którego głos był douczony: angielski „hifi_tts_92” z zestawu Hi-Fi TTS (CC BY 4.0; lektorka: Cori Samuel).
- Licencja programu Piper (GPL-3.0) dotyczy samego programu, nie wygenerowanych nagrań.

Nagrania można też zastąpić własnymi (np. głosem rodzica) pod tymi samymi nazwami plików; gra nie wymaga wtedy zmian w kodzie.
