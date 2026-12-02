// Boot: start a fresh game (or a staged screenshot state with ?shot=),
// wire input, and run the render loop. No network, no build step — the
// page is plain static files under game/.

import { newGame } from './state.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 20261201) || 20261201;

const state = shot ? stageShot(shot, seed) : newGame(seed);
window.__game = state;

attachInput(canvas, state);

// Keep the canvas at its logical size; CSS scales it to the window.
function fit() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(800 * scale)}px`;
}
window.addEventListener('resize', fit);
fit();

function frame(t) {
  render(ctx, state, t);
  status.textContent = `Day ${state.day}. ${state.message}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
