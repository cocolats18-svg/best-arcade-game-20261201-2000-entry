// Starlight Salvage — the screenshot scenes behind ?shot=start|play|wave|end.
// Each scene plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot (chase the nearest salvage
// pod, keep clear of drones and mines, shoot the nearest drone), so the frame
// is what a real game looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, startGame, stepGame } from './game.js';
import { dist2 } from './random.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 13;
const WAVE_TARGET = 3;
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

// A stand-in for the real keyboard/mouse input: the autopilot writes into it
// each step and the game reads it the same way it reads a human.
function autopilotInput() {
  const keys = new Set();
  return {
    keys,
    fire: false,
    aimX: FIELD.width / 2,
    aimY: FIELD.height / 2,
    thrustX() {
      let x = 0;
      if (keys.has('left')) x -= 1;
      if (keys.has('right')) x += 1;
      return x;
    },
    thrustY() {
      let y = 0;
      if (keys.has('up')) y -= 1;
      if (keys.has('down')) y += 1;
      return y;
    },
    isFiring() {
      return this.fire;
    },
    firing() {
      return this.fire;
    },
    consume() {
      return false;
    },
  };
}

// Steer the skiff: toward the nearest pod, away from anything dangerous that
// is close, and shoot the nearest drone in range. `brave` false means the
// pilot never dodges and never fires — it dies, as a hurried player does.
function steer(game, input, brave) {
  const p = game.player;
  input.keys.clear();
  input.fire = false;

  let tx = 0;
  let ty = 0;
  let nearestPod = null;
  let nearestPodD2 = Infinity;
  for (const pod of game.pods) {
    const d2 = dist2(p.x, p.y, pod.x, pod.y);
    if (d2 < nearestPodD2) { nearestPodD2 = d2; nearestPod = pod; }
  }
  if (nearestPod) {
    tx = nearestPod.x - p.x;
    ty = nearestPod.y - p.y;
  }

  if (brave) {
    // Flee anything dangerous within 110 px, harder the closer it is.
    for (const threat of [...game.drones, ...game.mines]) {
      const d2 = dist2(p.x, p.y, threat.x, threat.y);
      if (d2 < 110 * 110) {
        const d = Math.sqrt(d2) || 1;
        const w = (110 - d) / 110;
        tx += ((p.x - threat.x) / d) * 400 * w;
        ty += ((p.y - threat.y) / d) * 400 * w;
      }
    }
    // Shoot the nearest drone inside 420 px.
    let nearestDrone = null;
    let nearestD2 = 420 * 420;
    for (const drone of game.drones) {
      const d2 = dist2(p.x, p.y, drone.x, drone.y);
      if (d2 < nearestD2) { nearestD2 = d2; nearestDrone = drone; }
    }
    if (nearestDrone) {
      input.aimX = nearestDrone.x;
      input.aimY = nearestDrone.y;
      input.fire = true;
    } else if (nearestPod) {
      input.aimX = nearestPod.x;
      input.aimY = nearestPod.y;
    }
  } else if (nearestPod) {
    input.aimX = nearestPod.x;
    input.aimY = nearestPod.y;
  }

  const len = Math.hypot(tx, ty);
  if (len > 1) {
    if (tx / len > 0.3) input.keys.add('right');
    if (tx / len < -0.3) input.keys.add('left');
    if (ty / len > 0.3) input.keys.add('down');
    if (ty / len < -0.3) input.keys.add('up');
  }
}

function simulate(game, input, audio, seconds, until) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    if (game.screen !== SCREEN_PLAY) break;
    steer(game, input, true);
    stepGame(game, input, { x: input.aimX, y: input.aimY }, audio);
    if (until && until(game)) break;
  }
}

// Run one named scene on a fresh game and leave it in the frame the
// screenshot should show. Returns the game.
export function runShotScene(game, audio, name) {
  const input = autopilotInput();
  if (name === 'start') {
    // Title screen, stars twinkling for a few seconds.
    for (let i = 0; i < Math.floor(START_SECONDS / SAMPLE); i += 1) {
      game.time += SAMPLE;
    }
    return game;
  }
  startGame(game, audio);
  if (name === 'play') {
    simulate(game, input, audio, PLAY_SECONDS);
    return game;
  }
  if (name === 'wave') {
    simulate(game, input, audio, 240, (g) => g.wave >= WAVE_TARGET && g.time > 4);
    return game;
  }
  // end: a careless pilot that chases pods and never dodges or fires.
  const careless = autopilotInput();
  const steps = Math.floor(END_LIMIT_SECONDS / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    if (game.screen === SCREEN_OVER) break;
    steer(game, careless, false);
    stepGame(game, careless, { x: careless.aimX, y: careless.aimY }, audio);
  }
  return game;
}
