// Voidspell boot and input: mouse clicks, typing, and screenshot staging.
// Rules live in engine.js, painting lives in render.js.
import {
  createGame, playWord, swapHand, toggleTile, typeLetter, useHint,
} from './engine.js';
import { renderGame } from './render.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
let seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
let state = createGame(seed);

if (params.get('theme') === 'light') document.documentElement.dataset.theme = 'light';

function setHandLetters(letters) {
  let id = 9000;
  state.hand = [...letters].map((letter) => ({ id: id++, letter }));
  state.wordIds = [];
}

function stageShot(name) {
  if (name === 'start') {
    state.phase = 'start';
    setHandLetters('QUARTZES');
    state.bag = Array(66).fill('E');
    return;
  }
  if (name === 'play') {
    state.phase = 'play';
    state.turn = 4;
    state.played = [
      { word: 'BRICK', score: 65, echo: 0 },
      { word: 'FLAME', score: 50, echo: 0 },
      { word: 'JOINT', score: 65, echo: 1 },
    ];
    state.voidLetters = [...'BRICKFLAMEJOINT'];
    state.score = 180;
    state.swapsLeft = 1;
    state.hintsLeft = 2;
    setHandLetters('QUARTZES');
    for (const letter of 'QUARTZ') typeLetter(state, letter);
    state.bag = Array(44).fill('E');
    state.message = 'Build a word. Played letters burn forever.';
    state.messageKind = 'info';
    return;
  }
  if (name === 'end') {
    state.phase = 'end';
    state.turn = 8;
    state.played = [
      { word: 'BRICK', score: 65, echo: 0 },
      { word: 'FLAME', score: 50, echo: 0 },
      { word: 'JOINT', score: 65, echo: 1 },
      { word: 'QUARTZ', score: 162, echo: 3 },
      { word: 'WOVEN', score: 66, echo: 2 },
      { word: 'GLYPH', score: 72, echo: 0 },
      { word: 'FROZEN', score: 96, echo: 4 },
      { word: 'EMBER', score: 55, echo: 3 },
    ];
    state.voidLetters = state.played.flatMap((entry) => [...entry.word]);
    state.score = state.played.reduce((sum, entry) => sum + entry.score, 0);
    state.hand = [];
    state.wordIds = [];
    state.bag = Array(23).fill('E');
  }
}

function refresh() {
  renderGame(state);
}

function startOrRestart() {
  if (state.phase === 'start') {
    state.phase = 'play';
  } else if (state.phase === 'end') {
    seed = Math.floor(Math.random() * 4294967296);
    state = createGame(seed);
    state.phase = 'play';
  }
  refresh();
}

document.getElementById('hand').addEventListener('click', (event) => {
  const tile = event.target.closest('[data-tile-id]');
  if (!tile || state.phase !== 'play') return;
  toggleTile(state, Number(tile.dataset.tileId));
  state.messageKind = 'info';
  refresh();
});
document.getElementById('play-button').addEventListener('click', () => {
  if (playWord(state)) refresh();
});
document.getElementById('clear-button').addEventListener('click', () => {
  state.wordIds = [];
  refresh();
});
document.getElementById('swap-button').addEventListener('click', () => {
  if (swapHand(state)) refresh();
});
document.getElementById('hint-button').addEventListener('click', () => {
  if (useHint(state)) refresh();
});
document.getElementById('overlay-button').addEventListener('click', startOrRestart);
document.getElementById('theme-button').addEventListener('click', (event) => {
  const root = document.documentElement;
  const next = root.dataset.theme === 'light' ? 'dark' : 'light';
  root.dataset.theme = next;
  event.currentTarget.textContent = next === 'light' ? 'Dark' : 'Light';
});

document.addEventListener('keydown', (event) => {
  if (state.phase !== 'play') {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      startOrRestart();
    }
    return;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    if (playWord(state)) refresh();
  } else if (event.key === 'Backspace') {
    event.preventDefault();
    state.wordIds.pop();
    refresh();
  } else if (event.key === 'Escape') {
    state.wordIds = [];
    refresh();
  } else if (/^[a-zA-Z]$/.test(event.key)) {
    if (typeLetter(state, event.key.toUpperCase())) {
      state.messageKind = 'info';
      refresh();
    }
  }
});

const shot = params.get('shot');
if (shot) {
  stageShot(shot);
  refresh();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    window.__shotReady = true;
  }));
} else {
  refresh();
}
