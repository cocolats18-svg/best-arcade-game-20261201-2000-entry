// Starlight Salvage — the player's salvage skiff: thrust, aim, fire, dash.
// The skiff takes its angle from the mouse and its velocity from the keys;
// the game owns lives, hits and scoring.
import { FIELD, PLAYER, BULLET } from './config.js';
import { clamp, dist2 } from './random.js';

export function createPlayer() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height / 2 + 60,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    fireTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashX: 0,
    dashY: 0,
    invulnerable: 0,
    thrusting: false,
  };
}

export function resetPlayer(player) {
  const fresh = createPlayer();
  Object.assign(player, fresh);
  player.invulnerable = PLAYER.invulnerableTime;
}

// Step the skiff one fixed step. Returns a bullet when one is fired, else null.
// `aim` is the canvas point the mouse sits at, already scaled into field space.
export function stepPlayer(player, input, aim, dt, audio) {
  const tx = input.thrustX();
  const ty = input.thrustY();
  player.thrusting = tx !== 0 || ty !== 0;
  player.angle = Math.atan2(aim.y - player.y, aim.x - player.x);

  if (player.dashTimer > 0) {
    player.dashTimer -= dt;
    player.vx = player.dashX * PLAYER.dashSpeed;
    player.vy = player.dashY * PLAYER.dashSpeed;
  } else {
    const len = Math.hypot(tx, ty) || 1;
    player.vx += (tx / len) * PLAYER.accel * dt;
    player.vy += (ty / len) * PLAYER.accel * dt;
    const drag = Math.max(0, 1 - PLAYER.drag * dt);
    player.vx *= drag;
    player.vy *= drag;
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > PLAYER.maxSpeed) {
      player.vx = (player.vx / speed) * PLAYER.maxSpeed;
      player.vy = (player.vy / speed) * PLAYER.maxSpeed;
    }
  }
  if (player.dashCooldown > 0) player.dashCooldown -= dt;
  if (player.invulnerable > 0) player.invulnerable -= dt;

  // Space dashes toward the thrust direction (or the aim, when standing still).
  if (input.consume('Space') && player.dashCooldown <= 0 && player.dashTimer <= 0) {
    let dx = tx;
    let dy = ty;
    if (dx === 0 && dy === 0) {
      dx = Math.cos(player.angle);
      dy = Math.sin(player.angle);
    }
    const len = Math.hypot(dx, dy) || 1;
    player.dashX = dx / len;
    player.dashY = dy / len;
    player.dashTimer = PLAYER.dashTime;
    player.dashCooldown = PLAYER.dashCooldown;
    player.invulnerable = Math.max(player.invulnerable, PLAYER.dashTime + 0.08);
    audio.dash();
  }

  player.x = clamp(player.x + player.vx * dt, player.radius, FIELD.width - player.radius);
  player.y = clamp(player.y + player.vy * dt, player.radius + 44, FIELD.height - player.radius);
  if (player.x === player.radius || player.x === FIELD.width - player.radius) player.vx = 0;
  if (player.y === player.radius + 44 || player.y === FIELD.height - player.radius) player.vy = 0;

  player.fireTimer -= dt;
  if (input.firing() && player.fireTimer <= 0) {
    player.fireTimer = PLAYER.fireCooldown;
    audio.shoot();
    return {
      x: player.x + Math.cos(player.angle) * (player.radius + 6),
      y: player.y + Math.sin(player.angle) * (player.radius + 6),
      vx: Math.cos(player.angle) * PLAYER.bulletSpeed,
      vy: Math.sin(player.angle) * PLAYER.bulletSpeed,
      radius: BULLET.radius,
      life: BULLET.life,
    };
  }
  return null;
}

// True when the skiff overlaps a circle at (x, y) with radius r.
export function playerHits(player, x, y, r) {
  return dist2(player.x, player.y, x, y) < (player.radius + r) * (player.radius + r);
}
