// Starlight Salvage — the game itself: screens, waves, lives, the combo and
// the score. One fixed step (1/60 s) advances the world; the renderer only
// draws what this file owns.
import { FIELD, STEP, PLAYER, POD, DRONE, MINE, wavePlan } from './config.js';
import { createWorld, layOutWave } from './world.js';
import { createPlayer, resetPlayer, stepPlayer, playerHits } from './player.js';
import {
  createParticles, burst, stepParticles, stepPods, stepDrones, stepMines,
  stepBullets, bulletHits,
} from './enemies.js';
import { dist2 } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function createGame(seed = 1) {
  const world = createWorld(seed);
  const game = {
    seed,
    world,
    screen: SCREEN_TITLE,
    paused: false,
    time: 0,
    score: 0,
    lives: PLAYER.lives,
    wave: 1,
    podsLeft: 0,
    podsCollected: 0,
    dronesDestroyed: 0,
    minesDestroyed: 0,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    waveBanner: 0,
    waveBannerText: '',
    shake: 0,
    flash: 0,
    floaters: [],
    player: createPlayer(),
    pods: [],
    drones: [],
    mines: [],
    bullets: [],
    particles: createParticles(),
    overReason: '',
  };
  return game;
}

export function startWave(game) {
  const layout = layOutWave(game.seed, game.wave);
  game.pods = layout.pods;
  game.drones = layout.drones;
  game.mines = layout.mines;
  game.podsLeft = layout.pods.length;
  game.combo = 0;
  game.comboTimer = 0;
  game.waveBanner = 2.2;
  game.waveBannerText = `WAVE ${game.wave}`;
}

export function startGame(game, audio) {
  game.score = 0;
  game.lives = PLAYER.lives;
  game.wave = 1;
  game.podsCollected = 0;
  game.dronesDestroyed = 0;
  game.minesDestroyed = 0;
  game.bestCombo = 0;
  game.bullets = [];
  game.particles = [];
  game.floaters = [];
  game.shake = 0;
  game.flash = 0;
  resetPlayer(game.player);
  startWave(game);
  game.screen = SCREEN_PLAY;
  game.paused = false;
  audio.setWave(1);
  audio.startMusic(1);
}

function addScore(game, base, x, y, label) {
  const mult = Math.max(1, game.combo);
  const points = base * mult;
  game.score += points;
  game.floaters.push({ x, y, text: `+${points}${label ? ' ' + label : ''}`, life: 1.0 });
  return points;
}

function collectPod(game, pod, audio) {
  game.combo = game.comboTimer > 0 ? Math.min(game.combo + 1, POD.comboMax) : 1;
  game.comboTimer = POD.comboWindow;
  game.bestCombo = Math.max(game.bestCombo, game.combo);
  game.podsCollected += 1;
  game.podsLeft -= 1;
  burst(game.particles, pod.x, pod.y, '#ffd23e', 14, 200);
  audio.pickup(game.combo);
  addScore(game, POD.baseScore, pod.x, pod.y - 14, game.combo > 1 ? `x${game.combo}` : '');
}

function loseLife(game, reason, audio) {
  if (game.player.invulnerable > 0 || game.screen !== SCREEN_PLAY) return;
  game.lives -= 1;
  game.combo = 0;
  game.comboTimer = 0;
  game.shake = 0.5;
  game.flash = 0.35;
  burst(game.particles, game.player.x, game.player.y, '#4de8a4', 30, 300);
  audio.hurt();
  if (game.lives <= 0) {
    game.screen = SCREEN_OVER;
    game.overReason = reason;
    audio.gameOver();
    audio.stopMusic();
  } else {
    resetPlayer(game.player);
  }
}

function clearWave(game, audio) {
  game.wave += 1;
  audio.waveClear();
  audio.setWave(game.wave);
  startWave(game);
}

// One fixed step of play. `aim` is the mouse position in field coordinates.
export function stepGame(game, input, aim, audio) {
  game.time += STEP;
  if (game.waveBanner > 0) game.waveBanner -= STEP;
  if (game.shake > 0) game.shake -= STEP;
  if (game.flash > 0) game.flash -= STEP;
  for (let i = game.floaters.length - 1; i >= 0; i -= 1) {
    const f = game.floaters[i];
    f.y -= 28 * STEP;
    f.life -= STEP;
    if (f.life <= 0) game.floaters.splice(i, 1);
  }
  stepParticles(game.particles, STEP);

  if (game.screen !== SCREEN_PLAY || game.paused) return;

  if (game.comboTimer > 0) {
    game.comboTimer -= STEP;
    if (game.comboTimer <= 0) game.combo = 0;
  }

  const bullet = stepPlayer(game.player, input, aim, STEP, audio);
  if (bullet) game.bullets.push(bullet);
  stepPods(game.pods, game.player, STEP, game.time);
  stepDrones(game.drones, game.player, STEP, game.time);
  stepMines(game.mines, STEP);
  stepBullets(game.bullets, STEP);

  // Pods: collect on touch.
  for (let i = game.pods.length - 1; i >= 0; i -= 1) {
    const pod = game.pods[i];
    if (dist2(game.player.x, game.player.y, pod.x, pod.y) < (game.player.radius + POD.radius + 4) ** 2) {
      game.pods.splice(i, 1);
      collectPod(game, pod, audio);
    }
  }
  if (game.podsLeft <= 0 && game.screen === SCREEN_PLAY) {
    clearWave(game, audio);
    return;
  }

  // Bullets vs drones and mines.
  for (const event of bulletHits(game.bullets, game.drones, game.mines, game.particles)) {
    if (event.kind === 'drone') {
      game.dronesDestroyed += 1;
      audio.droneDown();
      addScore(game, DRONE.score, event.x, event.y - 14, 'DRONE');
    } else {
      game.minesDestroyed += 1;
      audio.mineDown();
      addScore(game, MINE.score, event.x, event.y - 14, 'MINE');
    }
  }

  // Drones and mines vs the skiff.
  if (game.player.invulnerable <= 0) {
    for (const drone of game.drones) {
      if (playerHits(game.player, drone.x, drone.y, DRONE.radius - 2)) {
        loseLife(game, 'A hunter drone rammed your skiff.', audio);
        return;
      }
    }
    for (let i = game.mines.length - 1; i >= 0; i -= 1) {
      const mine = game.mines[i];
      if (playerHits(game.player, mine.x, mine.y, MINE.radius - 2)) {
        burst(game.particles, mine.x, mine.y, '#ff8c42', 26, 260);
        game.mines.splice(i, 1);
        audio.mineDown();
        loseLife(game, 'You flew into a mine.', audio);
        return;
      }
    }
  }
}

// Menu keys: Enter or a click starts from the title or restarts after game
// over; P or Esc pauses mid-game; M mutes.
export function handleMenuKeys(game, input, audio) {
  if (input.consume('KeyM')) audio.setMuted(!audio.isMuted());
  if (game.screen === SCREEN_TITLE) {
    if (input.consume('Enter') || input.clicked) {
      audio.unlock();
      startGame(game, audio);
    }
    return;
  }
  if (game.screen === SCREEN_OVER) {
    if (input.consume('Enter') || input.clicked) {
      audio.unlock();
      startGame(game, audio);
    }
    return;
  }
  if (input.consume('KeyP') || input.consume('Escape')) game.paused = !game.paused;
}
