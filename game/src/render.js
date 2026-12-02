// Voidspell renderer: paints engine state into the page. No rules live here.
import { LETTER_VALUES, TURNS, currentWord, epitaph, rankForScore, wordFeedback } from './engine.js';

const el = (id) => document.getElementById(id);

function tileButton(state, tile) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tile';
  button.dataset.tileId = String(tile.id);
  if (state.wordIds.includes(tile.id)) button.classList.add('selected');
  if (state.voidLetters.includes(tile.letter)) button.classList.add('echo');
  button.setAttribute('aria-label', `Letter ${tile.letter}, ${LETTER_VALUES[tile.letter]} points`);
  button.innerHTML = `${tile.letter}<small>${LETTER_VALUES[tile.letter]}</small>`;
  return button;
}

function renderTray(state) {
  const tray = el('word-tray');
  tray.replaceChildren();
  const word = currentWord(state);
  if (!word) {
    const empty = document.createElement('span');
    empty.className = 'tray-empty';
    empty.textContent = 'Your word appears here, letter by letter.';
    tray.append(empty);
    return;
  }
  for (const letter of word) {
    const chip = document.createElement('span');
    chip.className = 'tray-letter';
    if (state.voidLetters.includes(letter)) chip.classList.add('echo');
    chip.textContent = letter;
    tray.append(chip);
  }
}

function renderVoid(state) {
  const grid = el('void-grid');
  grid.replaceChildren();
  if (state.voidLetters.length === 0) {
    const empty = document.createElement('span');
    empty.className = 'void-empty';
    empty.textContent = 'Empty. For now.';
    grid.append(empty);
    return;
  }
  for (const letter of state.voidLetters) {
    const chip = document.createElement('span');
    chip.className = 'void-letter';
    chip.textContent = letter;
    grid.append(chip);
  }
}

function renderPlayed(state) {
  const strip = el('played-strip');
  strip.replaceChildren();
  for (const entry of state.played) {
    const chip = document.createElement('span');
    chip.className = 'played-chip';
    chip.textContent = `${entry.word} +${entry.score}`;
    strip.append(chip);
  }
}

function renderOverlay(state) {
  const overlay = el('overlay');
  const body = el('overlay-body');
  if (state.phase === 'play') {
    overlay.hidden = true;
    return;
  }
  overlay.hidden = false;
  if (state.phase === 'start') {
    el('overlay-kicker').textContent = 'A word game about spending the alphabet';
    el('overlay-title').textContent = 'VOIDSPELL';
    body.innerHTML = `
      <p>Draw 8 tiles and build a word. The letters you play burn into
      the Void and never come back. Unplayed tiles return to the bag.</p>
      <ol class="overlay-rules">
        <li>8 turns. Words need 3 or more letters.</li>
        <li>Score is letter points times word length.</li>
        <li>Echo: a letter already in the Void adds its points again.</li>
        <li>Click tiles or type. Enter burns the word.</li>
      </ol>
      <p>Spend your vowels well. The bag only shrinks.</p>`;
    el('overlay-button').textContent = 'Start burning';
    return;
  }
  const rank = rankForScore(state.score);
  el('overlay-kicker').textContent = rank.title;
  el('overlay-title').textContent = 'The Void is fed';
  const words = state.played
    .map((entry) => `<span class="played-chip">${entry.word} +${entry.score}</span>`)
    .join('');
  body.innerHTML = `
    <p class="big-score">${state.score}</p>
    <p>${rank.note}</p>
    <div class="overlay-words">${words}</div>
    <p>${epitaph(state)}</p>`;
  el('overlay-button').textContent = 'Play again';
}

export function renderGame(state) {
  el('stat-score').textContent = String(state.score);
  el('stat-turn').textContent = `${Math.min(state.turn, TURNS)} / ${TURNS}`;
  el('stat-bag').textContent = String(state.bag.length);
  el('stat-void').textContent = String(state.voidLetters.length);

  const hand = el('hand');
  hand.replaceChildren(...state.hand.map((tile) => tileButton(state, tile)));
  renderTray(state);
  renderVoid(state);
  renderPlayed(state);

  const feedback = state.phase === 'play' ? wordFeedback(state) : { kind: state.messageKind, text: state.message };
  const feedbackEl = el('feedback');
  const showMessage = state.messageKind !== 'info' && state.wordIds.length === 0;
  feedbackEl.textContent = showMessage ? state.message : feedback.text;
  feedbackEl.className = `feedback ${showMessage ? state.messageKind : feedback.kind}`;

  el('play-button').disabled = state.phase !== 'play' || feedback.kind !== 'good';
  el('clear-button').disabled = state.phase !== 'play' || state.wordIds.length === 0;
  const swap = el('swap-button');
  swap.textContent = `Swap hand (${state.swapsLeft})`;
  swap.disabled = state.phase !== 'play' || state.swapsLeft <= 0;
  const hint = el('hint-button');
  hint.textContent = `Hint -25 (${state.hintsLeft})`;
  hint.disabled = state.phase !== 'play' || state.hintsLeft <= 0;

  renderOverlay(state);
}
