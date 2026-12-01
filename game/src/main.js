// STARFORGE — entry point: the game loop, phase transitions and the
// deterministic screenshot mode (?shot=title|play|gameover&seed=N).
// The loop is fixed-step with a frame cap so the game plays the same on any
// machine; rendering reads the world once per animation frame.

import { ARENA } from './config.js';
import { World, PHASE } from './world.js';
import { drawWorld } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);

const sounds = new SoundBank();
const input = new Input(canvas);
const world = new World(Number(params.get('seed') || 20261202));

let last = performance.now();
let pausedFrom = null;

function startPlaying() {
  sounds.unlock();
  sounds.startMusic();
  world.startGame();
}

function togglePause() {
  if (world.phase === PHASE.PLAYING) {
    world.phase = PHASE.PAUSED;
    pausedFrom = PHASE.PLAYING;
  } else if (world.phase === PHASE.PAUSED) {
    world.phase = pausedFrom || PHASE.PLAYING;
  }
}

function handleKeys() {
  if (input.wasPressed('enter') || input.wasPressed(' ')) {
    sounds.unlock();
    if (world.phase === PHASE.TITLE || world.phase === PHASE.GAME_OVER) startPlaying();
  }
  if (input.wasPressed('p')) togglePause();
  if (input.wasPressed('m')) sounds.toggleMute();
  if (input.wasPressed('escape') && world.phase === PHASE.PAUSED) togglePause();
}

canvas.addEventListener('mousedown', () => {
  sounds.unlock();
  if (world.phase === PHASE.TITLE || world.phase === PHASE.GAME_OVER) startPlaying();
});

// Screenshot mode: stage a fixed scene and freeze it after a few frames so
// particles and floats settle into a readable composition.
const shot = params.get('shot');
if (shot) {
  const seed = Number(params.get('seed') || 7);
  world.stageShot(shot, seed);
  if (shot === 'play') {
    // Step the staged scene synchronously (no rAF: headless screenshot mode
    // may capture before animation frames run), then draw it once.
    for (let i = 0; i < 24; i++) world.update(1 / 60, input, sounds);
    drawWorld(ctx, world, 0.4);
  } else {
    drawWorld(ctx, world, 0.4);
  }
} else {
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    handleKeys();
    if (world.phase !== PHASE.PAUSED) world.update(dt, input, sounds);
    drawWorld(ctx, world, now / 1000);
    input.consume();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// A small footer under the canvas: the run line the README points at, plus
// the controls for players who arrive without reading anything.
document.getElementById('hint').textContent =
  'STARFORGE — move with mouse or arrow keys / WASD, hold Space or click to fire, P pause, M mute, Enter start / restart.';
