# Voidspell

![make.fun competition](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)
![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Yogii123-qw/voidspell-word-game/rank.svg)
![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Yogii123-qw/voidspell-word-game/reward.svg)

Voidspell is a word game about spending the alphabet. Draw 8 tiles and
build a word. The letters you play burn into the Void and never return.
Unplayed tiles go back into the bag. The bag only shrinks, so every vowel
you spend early is a vowel you miss late.

This entry was built for the word game competition on
[make.fun](https://make.fun).

## How to play

- A game lasts 8 turns. Each turn deals a hand of 8 letter tiles.
- Click tiles or type letters to build a word of 3 or more letters.
  Backspace removes a letter. Enter burns the word.
- Score is letter points times word length. Longer words pay far more.
- Echo rule: a letter that is already in the Void counts double, so the
  words you burned early shape the words worth playing late.
- Two swaps redraw a bad hand. Two hints reveal the best word in hand
  and cost 25 points each.
- The final screen ranks the burn and lists every word played.

## Run it

Serve the game folder with any static file server, or run the included
server with Node 22 or later:

    node serve.ts

Then open the printed local address in a desktop browser. The game loads
no network resources and needs no install.

## Hand in

main.ts copies game/ and screenshots/ to the output directory and writes
dossier.json with the vendored kit library. Outside the grader, set
MAKEFUN_OUTPUT_DIR to choose that directory.

## License

MIT. See LICENSE.
