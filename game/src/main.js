// Starlight Salvage — bootstrap and the fixed-step loop. The canvas always
// fills the window and the 960x640 field is letterboxed inside it, so the HUD
// layout is the same on every screen. With ?shot=start|play|wave|end in the
// URL the game runs a scripted scene instead, for the screenshots.
import { FIELD, STEP } from './config.js';
import { createGame, stepGame, handleMenuKeys } from './game.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawGame } from './render.js';
import { runShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');

const game = createGame(seed);
const input = createInput(canvas);
const audio = createAudio();
audio.setMuted(true);
if (shot) {
  // Screenshot scenes run muted: no gesture has happened yet in headless Chrome.
  runShotScene(game, audio, shot);
  audio.setMuted(false);
}

let last = performance.now();
let acc = 0;
let announced = '';

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  const ox = (canvas.width - FIELD.width * scale) / 2;
  const oy = (canvas.height - FIELD.height * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  return { scale, ox, oy, dpr };
}

let view = resize();
window.addEventListener('resize', () => {
  view = resize();
});

function aimInField() {
  const rect = canvas.getBoundingClientRect();
  const cssX = input.mouseX;
  const cssY = input.mouseY;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const x = (cssX * dpr - view.ox) / view.scale;
  const y = (cssY * dpr - view.oy) / view.scale;
  return { x, y };
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= STEP) {
    acc -= STEP;
    handleMenuKeys(game, input, audio);
    stepGame(game, input, aimInField(), audio);
    input.endFrame();
  }
  drawGame(ctx, game, view.scale);
  const line = game.screen === 'play'
    ? `Score ${game.score}, wave ${game.wave}, ${game.lives} lives, ${game.podsLeft} salvage left`
    : game.screen === 'over'
      ? `Game over. Final score ${game.score}`
      : 'Starlight Salvage. Press Enter to launch.';
  if (line !== announced) {
    announced = line;
    status.textContent = line;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
