// Starlight Salvage — the field itself: a seeded starfield, drifting debris,
// and where each wave's pods, drones and mines appear. Nothing here moves the
// game; it only lays the field out.
import { FIELD, wavePlan } from './config.js';
import { makeRng, range } from './random.js';

const MARGIN = 70;

export function createWorld(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: rng() * FIELD.width,
      y: rng() * FIELD.height,
      r: 0.6 + rng() * 1.6,
      twinkle: rng() * Math.PI * 2,
      speed: 0.4 + rng() * 1.4,
    });
  }
  const debris = [];
  for (let i = 0; i < 26; i += 1) {
    debris.push({
      x: rng() * FIELD.width,
      y: rng() * FIELD.height,
      r: 2 + rng() * 5,
      rot: rng() * Math.PI * 2,
      spin: (rng() - 0.5) * 0.6,
      drift: range(rng, -8, 8),
    });
  }
  return { seed, stars, debris };
}

// A spawn point at least `clear` pixels from the player start and from every
// point already taken.
function spawnPoint(rng, taken, clear) {
  for (let tries = 0; tries < 60; tries += 1) {
    const x = range(rng, MARGIN, FIELD.width - MARGIN);
    const y = range(rng, MARGIN + 40, FIELD.height - MARGIN);
    let ok = true;
    for (const p of taken) {
      const dx = p.x - x;
      const dy = p.y - y;
      if (dx * dx + dy * dy < clear * clear) { ok = false; break; }
    }
    if (ok) return { x, y };
  }
  return { x: range(rng, MARGIN, FIELD.width - MARGIN), y: range(rng, MARGIN + 40, FIELD.height - MARGIN) };
}

export function layOutWave(seed, wave) {
  const rng = makeRng(seed * 1000 + wave * 77);
  const plan = wavePlan(wave);
  const taken = [{ x: FIELD.width / 2, y: FIELD.height / 2 }];
  const pods = [];
  for (let i = 0; i < plan.pods; i += 1) {
    const p = spawnPoint(rng, taken, 64);
    taken.push(p);
    pods.push({ x: p.x, y: p.y, radius: 11, phase: rng() * Math.PI * 2, value: 10 });
  }
  const drones = [];
  for (let i = 0; i < plan.drones; i += 1) {
    const p = spawnPoint(rng, taken, 150);
    taken.push(p);
    drones.push({ x: p.x, y: p.y, hp: 2, speed: plan.droneSpeed, angle: rng() * Math.PI * 2 });
  }
  const mines = [];
  for (let i = 0; i < plan.mines; i += 1) {
    const p = spawnPoint(rng, taken, 120);
    taken.push(p);
    mines.push({ x: p.x, y: p.y, hp: 1, vx: range(rng, -26, 26), vy: range(rng, -26, 26), phase: rng() * Math.PI * 2 });
  }
  return { pods, drones, mines };
}
