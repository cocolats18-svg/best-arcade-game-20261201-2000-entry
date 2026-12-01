// Starlight Salvage — everything that is not the player: salvage pods that
// drift toward the skiff when it comes close, hunter drones that chase it,
// mines that drift and chain-explode, bullets, and the sparks they all leave.
import { FIELD, DRONE, MINE, POD, PARTICLE } from './config.js';
import { clamp, dist2 } from './random.js';

export function createParticles() {
  return [];
}

export function burst(particles, x, y, color, count, speed = 180) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.4 + Math.random() * 0.5,
      maxLife: 0.9,
      color,
      r: 1.5 + Math.random() * 2.5,
    });
    if (particles.length > PARTICLE.max) particles.shift();
  }
}

export function stepParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 2.2 * dt;
    p.vy *= 1 - 2.2 * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

// Pods drift toward the skiff inside the magnet radius, so a near miss still
// feels like a catch; otherwise they bob in place.
export function stepPods(pods, player, dt, time) {
  for (const pod of pods) {
    pod.phase += dt;
    const d2 = dist2(pod.x, pod.y, player.x, player.y);
    if (d2 < POD.magnetRadius * POD.magnetRadius) {
      const d = Math.sqrt(d2) || 1;
      const pull = POD.magnetPull * (1 - d / POD.magnetRadius);
      pod.x += ((player.x - pod.x) / d) * pull * dt;
      pod.y += ((player.y - pod.y) / d) * pull * dt;
    }
    pod.bob = Math.sin(pod.phase * 2) * 2;
  }
}

// Drones steer toward the skiff with a little wobble, so they read as hunting
// rather than homing perfectly.
export function stepDrones(drones, player, dt, time) {
  for (const drone of drones) {
    const target = Math.atan2(player.y - drone.y, player.x - drone.x);
    const wobble = Math.sin(time * 2.2 + drone.x * 0.01) * 0.5;
    const angle = target + wobble;
    drone.angle = angle;
    drone.x += Math.cos(angle) * drone.speed * dt;
    drone.y += Math.sin(angle) * drone.speed * dt;
    drone.x = clamp(drone.x, DRONE.radius, FIELD.width - DRONE.radius);
    drone.y = clamp(drone.y, DRONE.radius + 44, FIELD.height - DRONE.radius);
  }
}

export function stepMines(mines, dt) {
  for (const mine of mines) {
    mine.phase += dt;
    mine.x += mine.vx * dt;
    mine.y += mine.vy * dt;
    if (mine.x < MINE.radius || mine.x > FIELD.width - MINE.radius) mine.vx *= -1;
    if (mine.y < MINE.radius + 44 || mine.y > FIELD.height - MINE.radius) mine.vy *= -1;
    mine.x = clamp(mine.x, MINE.radius, FIELD.width - MINE.radius);
    mine.y = clamp(mine.y, MINE.radius + 44, FIELD.height - MINE.radius);
  }
}

export function stepBullets(bullets, dt) {
  for (let i = bullets.length - 1; i >= 0; i -= 1) {
    const b = bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < 0 || b.x > FIELD.width || b.y < 0 || b.y > FIELD.height) {
      bullets.splice(i, 1);
    }
  }
}

// Bullets against drones and mines. Returns the score events they caused:
// { kind: 'drone' | 'mine', x, y } — the game turns them into points, and a
// mine's blast can chain into its neighbours.
export function bulletHits(bullets, drones, mines, particles) {
  const events = [];
  for (let bi = bullets.length - 1; bi >= 0; bi -= 1) {
    const b = bullets[bi];
    let spent = false;
    for (let di = drones.length - 1; di >= 0; di -= 1) {
      const d = drones[di];
      if (dist2(b.x, b.y, d.x, d.y) < (b.radius + DRONE.radius) * (b.radius + DRONE.radius)) {
        d.hp -= 1;
        burst(particles, b.x, b.y, '#ff8fa3', 6, 140);
        spent = true;
        if (d.hp <= 0) {
          burst(particles, d.x, d.y, '#ff4d6d', 22, 240);
          drones.splice(di, 1);
          events.push({ kind: 'drone', x: d.x, y: d.y });
        }
        break;
      }
    }
    if (!spent) {
      for (let mi = mines.length - 1; mi >= 0; mi -= 1) {
        const m = mines[mi];
        if (dist2(b.x, b.y, m.x, m.y) < (b.radius + MINE.radius) * (b.radius + MINE.radius)) {
          burst(particles, m.x, m.y, '#ff8c42', 26, 260);
          mines.splice(mi, 1);
          events.push({ kind: 'mine', x: m.x, y: m.y });
          chainMines(mines, m.x, m.y, events, particles);
          spent = true;
          break;
        }
      }
    }
    if (spent) bullets.splice(bi, 1);
  }
  return events;
}

function chainMines(mines, x, y, events, particles) {
  for (let i = mines.length - 1; i >= 0; i -= 1) {
    const m = mines[i];
    if (dist2(x, y, m.x, m.y) < MINE.blastRadius * MINE.blastRadius) {
      burst(particles, m.x, m.y, '#ff8c42', 18, 220);
      mines.splice(i, 1);
      events.push({ kind: 'mine', x: m.x, y: m.y });
    }
  }
}
