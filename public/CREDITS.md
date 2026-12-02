# Artwork and sound credits

## Artwork

The pictures in `images/` come from OpenMoji or are original drawings in the same style, as listed below. OpenMoji is an open collection of emoji and icons. [OpenMoji](https://openmoji.org/)

OpenMoji created the source artwork and licenses it under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The 618×618 PNGs come from the `color/618x618` directory in the [OpenMoji repository](https://github.com/hfg-gmuend/openmoji). The files were renamed to follow the game's `images/<topic-id>/<word>.png` convention.

The following entries describe the changes and the sources for individual assets. The adaptations also use CC BY-SA 4.0.

- **Colors.** `images/colors/pink.png`, `gold.png`, and `silver.png` use the OpenMoji red circle (1F534) with a different fill. Gold and silver use gradients. `grey.png` uses the same circle with a gray fill (`#9b9b9a`).
- **Numbers.** `images/numbers/eleven.png` and `twelve.png` use the frame from keycap 10 (1F51F) with digits from the OpenMoji 1 and 2 keycaps (0031 and 0032) placed side by side.
- **Hamster.** `images/animals/hamster.png` adapts the full-body side view of the beaver (1F9AB). The tail and tooth were removed, the coat was recolored reddish brown and white, the round ear was enlarged, and the animal was scaled to fill the frame. The OpenMoji hamster depicts only a head with eyes. The other animals in the game are silhouettes without eyes.
- **App icons.** `favicon.svg`, `favicon.png`, and `apple-touch-icon.png` use the OpenMoji parrot (1F99C). Only the PNG sizes were reduced.
- **Household items.** `images/house/stairs.png` uses the stairway (E202) with its arrow removed. `plate.png`, `fork.png`, and `knife.png` use individual elements from the fork and knife with plate (1F37D). `glass.png` uses the glass of milk (1F95B) with a blue fill for water. `door.png`, `window.png`, and `chair.png` use the original drawings (1F6AA, 1FA9F, and 1FA91).
- **Family.** `images/family/sister.png`, `brother.png`, and `child.png` use the OpenMoji girl (1F467), boy (1F466), and child (1F9D2). They were scaled down to appear shorter than the adults, and their shirts were recolored pink, green, and orange, respectively.

The following pictures were **drawn for Polly in the OpenMoji style** because the collection lacked the full views needed for the game. They use 2 px outlines, flat fills, and the OpenMoji palette, and are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

- `images/animals/frog.png` shows the frog from the side, without eyes, to match the other animals. The OpenMoji frog shows a head with eyes.
- `images/house/table.png`, `mug.png`, and `dining-room.png`. The dining room shows a table and two chairs based on the OpenMoji chair (1FA91).

When adding artwork from another source, list the creator and license here. The license must allow publication on the game’s public website.

## Sound

The three effects in `sounds/` (`success.m4a`, `mistake.m4a`, and `finish.m4a`) are original, synthesized tones encoded as AAC. They contain no third-party recordings. To replace them with M4A, MP3, or WAV files, update the paths in `src/sounds.ts`.

The browser's speech synthesizer reads Polish prompts and pronounces English vocabulary words.
