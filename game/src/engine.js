// Voidspell rules engine: the bag, the burn, echo scoring and turn flow.
// Pure state in, pure state out. The renderer only reads what lives here.
import { bestWordForHand, isSpellbookWord } from './words.js';

export const TURNS = 8;
export const HAND_SIZE = 8;
export const SWAPS = 2;
export const HINTS = 2;
export const HINT_COST = 25;

export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

// A finite alphabet. Vowels are plentiful early and precious late, because
// every played tile leaves the bag for good.
const BAG_COUNTS = {
  A: 6, B: 2, C: 2, D: 3, E: 7, F: 2, G: 2, H: 2, I: 5, J: 1, K: 1, L: 3, M: 2,
  N: 4, O: 5, P: 2, Q: 1, R: 4, S: 4, T: 4, U: 3, V: 1, W: 2, X: 1, Y: 2, Z: 1,
};

let nextTileId = 1;

export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function random() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function shuffledBag(random) {
  const bag = [];
  for (const [letter, count] of Object.entries(BAG_COUNTS)) {
    for (let i = 0; i < count; i += 1) bag.push(letter);
  }
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

export function scoreWord(word, voidLetters) {
  const voidSet = new Set(voidLetters);
  let base = 0;
  let echo = 0;
  for (const letter of word) {
    base += LETTER_VALUES[letter] || 0;
    if (voidSet.has(letter)) echo += LETTER_VALUES[letter] || 0;
  }
  return { base, echo, total: (base + echo) * word.length };
}

export function createGame(seed) {
  const random = createRandom(seed);
  const state = {
    phase: 'start',
    random,
    bag: shuffledBag(random),
    hand: [],
    wordIds: [],
    voidLetters: [],
    played: [],
    turn: 1,
    score: 0,
    swapsLeft: SWAPS,
    hintsLeft: HINTS,
    message: 'Build a word. Played letters burn forever.',
    messageKind: 'info',
    lastGain: 0,
  };
  drawHand(state);
  return state;
}

function takeTiles(state, letters) {
  return letters.map((letter) => ({ id: nextTileId++, letter }));
}

/** Draw a fair hand: at least one real word of four letters must be in it. */
export function drawHand(state) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const letters = state.bag.slice(0, HAND_SIZE);
    const best = bestWordForHand(letters, (word) => scoreWord(word, state.voidLetters).total);
    if (best && best.word.length >= 4) break;
    // Put the hand back and shuffle the whole bag again.
    state.bag = shuffledBagFrom(state.bag, state.random);
  }
  state.hand = takeTiles(state, state.bag.splice(0, HAND_SIZE));
  state.wordIds = [];
}

function shuffledBagFrom(letters, random) {
  const bag = [...letters];
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

export function currentWord(state) {
  return state.wordIds
    .map((id) => state.hand.find((tile) => tile.id === id)?.letter || '')
    .join('');
}

export function wordFeedback(state) {
  const word = currentWord(state);
  if (word.length === 0) return { word, kind: 'info', text: 'Click tiles or type letters to build a word.' };
  if (word.length < 3) return { word, kind: 'info', text: `${word} needs ${3 - word.length} more letter${word.length === 2 ? '' : 's'}.` };
  if (!isSpellbookWord(word)) return { word, kind: 'bad', text: `${word} is not in the spellbook.` };
  const scored = scoreWord(word, state.voidLetters);
  const echoText = scored.echo > 0 ? ` (${scored.base} + ${scored.echo} echo) x ${word.length}` : ` ${scored.base} x ${word.length}`;
  return { word, kind: 'good', text: `${word} burns for${echoText} = ${scored.total} points.`, scored };
}

export function toggleTile(state, tileId) {
  const at = state.wordIds.indexOf(tileId);
  if (at >= 0) state.wordIds.splice(at, 1);
  else if (state.hand.some((tile) => tile.id === tileId)) state.wordIds.push(tileId);
}

export function typeLetter(state, letter) {
  const tile = state.hand.find((t) => t.letter === letter && !state.wordIds.includes(t.id));
  if (tile) state.wordIds.push(tile.id);
  return Boolean(tile);
}

export function playWord(state) {
  const feedback = wordFeedback(state);
  if (feedback.kind !== 'good') {
    state.message = feedback.text;
    state.messageKind = 'bad';
    return false;
  }
  const word = feedback.word;
  const gain = feedback.scored.total;
  const burnedIds = new Set(state.wordIds);
  for (const tile of state.hand) {
    if (burnedIds.has(tile.id)) state.voidLetters.push(tile.letter);
    else state.bag.push(tile.letter);
  }
  state.played.push({ word, score: gain, echo: feedback.scored.echo });
  state.score += gain;
  state.lastGain = gain;
  state.message = `${word} burned into the Void for ${gain} points.`;
  state.messageKind = 'good';
  if (state.turn >= TURNS) {
    state.phase = 'end';
    state.hand = [];
    state.wordIds = [];
  } else {
    state.turn += 1;
    state.bag = shuffledBagFrom(state.bag, state.random);
    drawHand(state);
  }
  return true;
}

export function swapHand(state) {
  if (state.swapsLeft <= 0 || state.phase !== 'play') return false;
  state.swapsLeft -= 1;
  for (const tile of state.hand) state.bag.push(tile.letter);
  state.bag = shuffledBagFrom(state.bag, state.random);
  drawHand(state);
  state.message = `New hand drawn. ${state.swapsLeft} swap${state.swapsLeft === 1 ? '' : 's'} left.`;
  state.messageKind = 'info';
  return true;
}

export function useHint(state) {
  if (state.hintsLeft <= 0 || state.phase !== 'play') return false;
  const letters = state.hand.map((tile) => tile.letter);
  const best = bestWordForHand(letters, (word) => scoreWord(word, state.voidLetters).total);
  if (!best) return false;
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - HINT_COST);
  state.wordIds = [];
  for (const letter of best.word) typeLetter(state, letter);
  state.message = `Hint: ${best.word} is waiting in your hand. Minus ${HINT_COST} points.`;
  state.messageKind = 'info';
  return true;
}

export function rankForScore(score) {
  if (score >= 560) return { title: 'Keeper of the Ash Alphabet', note: 'The Void is full and the scoreboard is yours.' };
  if (score >= 470) return { title: 'Void Cartographer', note: 'You mapped the burn and spent every vowel well.' };
  if (score >= 380) return { title: 'Ember Scribe', note: 'A strong burn. One longer word would lift the rank.' };
  if (score >= 280) return { title: 'Spark Reader', note: 'The letters survived longer than the plan did.' };
  return { title: 'Ash Apprentice', note: 'Burn longer words, and chase echo letters.' };
}

export function epitaph(state) {
  const counts = new Map();
  for (const letter of state.voidLetters) counts.set(letter, (counts.get(letter) || 0) + 1);
  let top = null;
  for (const [letter, count] of counts) {
    if (!top || count > top.count) top = { letter, count };
  }
  if (!top) return 'Nothing burned. The alphabet walks free.';
  return `The letter ${top.letter} burned ${top.count} time${top.count === 1 ? '' : 's'}. It will be missed.`;
}
