// Starlight Salvage — every tuning number lives here, so the whole game can be
// rebalanced from one file. All speeds are pixels per second, all times seconds.
export const FIELD = { width: 960, height: 640 };
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 14,
  accel: 1500,
  maxSpeed: 330,
  drag: 2.6,
  fireCooldown: 0.16,
  bulletSpeed: 620,
  dashSpeed: 780,
  dashTime: 0.16,
  dashCooldown: 1.1,
  invulnerableTime: 2.0,
  lives: 3,
};

export const POD = {
  radius: 11,
  baseScore: 10,
  comboWindow: 3.5,
  comboMax: 8,
  magnetRadius: 130,
  magnetPull: 420,
};

export const DRONE = {
  radius: 15,
  hp: 2,
  baseSpeed: 105,
  speedPerWave: 9,
  score: 50,
  touchDamage: 1,
};

export const MINE = {
  radius: 13,
  hp: 1,
  drift: 26,
  score: 25,
  blastRadius: 70,
};

export const BULLET = { radius: 4, life: 0.9 };

export const PARTICLE = { max: 420 };

// Wave N (1-based) spawns this many of each thing. Pods must all be collected
// to clear the wave; drones and mines are hazards, not a quota.
export function wavePlan(wave) {
  return {
    pods: 5 + 2 * wave,
    drones: 1 + wave,
    mines: 1 + wave,
    droneSpeed: DRONE.baseSpeed + DRONE.speedPerWave * (wave - 1),
  };
}

export const COLORS = {
  bg: '#070b1e',
  bgEdge: '#0d1533',
  star: '#cdd8ff',
  pod: '#ffd23e',
  podCore: '#fff3b0',
  drone: '#ff4d6d',
  droneEye: '#ffb3c1',
  mine: '#ff8c42',
  bullet: '#7df9ff',
  player: '#4de8a4',
  playerDark: '#1d7a52',
  thrust: '#ffb347',
  text: '#eaf2ff',
  dim: '#8fa3d9',
  danger: '#ff5a5a',
};
