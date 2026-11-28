// Bootstrap: wire the canvas, input and sound into the game, then either
// stage a deterministic screenshot scene (?shot=title|play|kitchen|caught|
// escaped&seed=N) or start the real game loop.
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';
import { Game } from './game.js';
import { Input } from './input.js';
import { SoundSynth } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const sound = new SoundSynth();
const input = new Input(canvas);
const game = new Game(canvas, input, sound);

// Any script error is drawn on the page, so a headless screenshot run
// shows it instead of silently failing.
window.addEventListener('error', (event) => {
  const status = document.getElementById('status');
  if (status) status.textContent = `ERROR: ${event.message}`;
  document.title = `ERROR: ${event.message}`;
});

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const seed = Number(params.get('seed')) || 7;
  stageShot(game, shot, seed);
  game.render();
  document.title = `Tom's Great Escape — ${shot}`;
} else {
  document.title = "Tom's Great Escape — A Thanksgiving Breakout";
  game.start();
}
