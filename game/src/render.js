// Starlight Salvage — everything the eye sees: the starfield, the field, the
// skiff, pods, drones, mines, bullets and sparks, the HUD (score at the top,
// lives in the top-left corner, wave in the top-right), and the title, pause
// and game-over screens. All art is drawn on canvas; there are no image files.
import { FIELD, COLORS, PLAYER, POD, DRONE, MINE } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './game.js';

export function drawGame(ctx, game, scale) {
  ctx.save();
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  const shake = game.shake > 0 ? game.shake * 8 : 0;
  const sx = shake > 0 ? (Math.random() - 0.5) * shake : 0;
  const sy = shake > 0 ? (Math.random() - 0.5) * shake : 0;
  ctx.translate(sx, sy);

  // Background: deep-space gradient with a soft nebula glow.
  const bg = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  bg.addColorStop(0, COLORS.bgEdge);
  bg.addColorStop(0.5, COLORS.bg);
  bg.addColorStop(1, '#0a0618');
  ctx.fillStyle = bg;
  ctx.fillRect(-10, -10, FIELD.width + 20, FIELD.height + 20);
  drawNebula(ctx, game.time);
  drawStars(ctx, game);
  drawDebris(ctx, game);

  // Field border.
  ctx.strokeStyle = 'rgba(141, 163, 217, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 52, FIELD.width - 16, FIELD.height - 60);

  if (game.screen === SCREEN_PLAY || game.screen === SCREEN_OVER) {
    drawPods(ctx, game);
    drawMines(ctx, game);
    drawDrones(ctx, game);
    drawBullets(ctx, game);
    drawPlayer(ctx, game);
    drawParticles(ctx, game);
    drawFloaters(ctx, game);
  }
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255, 90, 90, ${game.flash * 0.5})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  ctx.restore();
  if (game.screen !== SCREEN_TITLE) drawHud(ctx, game);
  if (game.screen === SCREEN_TITLE) drawTitle(ctx, game);
  if (game.screen === SCREEN_OVER) drawGameOver(ctx, game);
  if (game.screen === SCREEN_PLAY && game.paused) drawPaused(ctx);
  if (game.screen === SCREEN_PLAY && game.waveBanner > 0) drawWaveBanner(ctx, game);
}

function drawNebula(ctx, time) {
  const spots = [
    { x: 180, y: 180, r: 220, c: 'rgba(88, 60, 180, 0.16)' },
    { x: 780, y: 420, r: 260, c: 'rgba(20, 120, 140, 0.14)' },
    { x: 520, y: 120, r: 160, c: 'rgba(180, 60, 110, 0.10)' },
  ];
  for (const s of spots) {
    const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
    g.addColorStop(0, s.c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
  }
}

function drawStars(ctx, game) {
  for (const star of game.world.stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(game.time * star.speed + star.twinkle));
    ctx.globalAlpha = a;
    ctx.fillStyle = COLORS.star;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawDebris(ctx, game) {
  ctx.strokeStyle = 'rgba(141, 163, 217, 0.25)';
  ctx.lineWidth = 1.5;
  for (const d of game.world.debris) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.rot + game.time * d.spin);
    ctx.beginPath();
    ctx.moveTo(-d.r, 0);
    ctx.lineTo(d.r * 0.6, -d.r * 0.7);
    ctx.lineTo(d.r, d.r * 0.5);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

function drawPods(ctx, game) {
  for (const pod of game.pods) {
    const y = pod.y + (pod.bob || 0);
    const pulse = 1 + Math.sin(pod.phase * 3) * 0.12;
    const r = POD.radius * pulse;
    const glow = ctx.createRadialGradient(pod.x, y, 0, pod.x, y, r * 2.6);
    glow.addColorStop(0, 'rgba(255, 210, 62, 0.45)');
    glow.addColorStop(1, 'rgba(255, 210, 62, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pod.x, y, r * 2.6, 0, Math.PI * 2);
    ctx.fill();
    // Hexagonal salvage pod with a bright core.
    ctx.fillStyle = COLORS.pod;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      const px = pod.x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.podCore;
    ctx.beginPath();
    ctx.arc(pod.x, y, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMines(ctx, game) {
  for (const mine of game.mines) {
    const pulse = 1 + Math.sin(mine.phase * 4) * 0.15;
    const r = MINE.radius * pulse;
    ctx.fillStyle = 'rgba(255, 140, 66, 0.18)';
    ctx.beginPath();
    ctx.arc(mine.x, mine.y, r * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.mine;
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (Math.PI / 4) * i + mine.phase * 0.4;
      ctx.beginPath();
      ctx.moveTo(mine.x + Math.cos(a) * r * 0.8, mine.y + Math.sin(a) * r * 0.8);
      ctx.lineTo(mine.x + Math.cos(a) * r * 1.5, mine.y + Math.sin(a) * r * 1.5);
      ctx.stroke();
    }
    ctx.fillStyle = '#2a1503';
    ctx.beginPath();
    ctx.arc(mine.x, mine.y, r * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = mine.phase % 1 < 0.5 ? '#ff5a5a' : '#ffd23e';
    ctx.beginPath();
    ctx.arc(mine.x, mine.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDrones(ctx, game) {
  for (const drone of game.drones) {
    ctx.save();
    ctx.translate(drone.x, drone.y);
    ctx.rotate(drone.angle);
    ctx.fillStyle = 'rgba(255, 77, 109, 0.2)';
    ctx.beginPath();
    ctx.arc(0, 0, DRONE.radius * 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Arrowhead hunter with a glowing eye.
    ctx.fillStyle = COLORS.drone;
    ctx.beginPath();
    ctx.moveTo(DRONE.radius + 4, 0);
    ctx.lineTo(-DRONE.radius * 0.8, DRONE.radius * 0.85);
    ctx.lineTo(-DRONE.radius * 0.35, 0);
    ctx.lineTo(-DRONE.radius * 0.8, -DRONE.radius * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.droneEye;
    ctx.beginPath();
    ctx.arc(DRONE.radius * 0.25, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    // Two hit pips: a drone takes two bolts.
    ctx.fillStyle = drone.hp >= 2 ? '#ffb3c1' : '#5a1622';
    ctx.beginPath();
    ctx.arc(-DRONE.radius * 0.45, -DRONE.radius * 0.55, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = drone.hp >= 1 ? '#ffb3c1' : '#5a1622';
    ctx.beginPath();
    ctx.arc(-DRONE.radius * 0.45, DRONE.radius * 0.55, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBullets(ctx, game) {
  ctx.fillStyle = COLORS.bullet;
  ctx.shadowColor = COLORS.bullet;
  ctx.shadowBlur = 8;
  for (const b of game.bullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
}

function drawPlayer(ctx, game) {
  const p = game.player;
  if (p.invulnerable > 0 && Math.floor(game.time * 12) % 2 === 0 && game.screen === SCREEN_PLAY) {
    ctx.globalAlpha = 0.45;
  }
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  // Thruster flame while thrusting or dashing.
  if ((p.thrusting || p.dashTimer > 0) && game.screen === SCREEN_PLAY) {
    const len = p.dashTimer > 0 ? 26 : 12 + Math.random() * 8;
    ctx.fillStyle = COLORS.thrust;
    ctx.beginPath();
    ctx.moveTo(-p.radius, 5);
    ctx.lineTo(-p.radius - len, 0);
    ctx.lineTo(-p.radius, -5);
    ctx.closePath();
    ctx.fill();
  }
  // The skiff: a dart with twin wings and a cockpit.
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.moveTo(p.radius + 6, 0);
  ctx.lineTo(-p.radius * 0.7, p.radius * 0.9);
  ctx.lineTo(-p.radius * 0.3, 0);
  ctx.lineTo(-p.radius * 0.7, -p.radius * 0.9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d9fff0';
  ctx.beginPath();
  ctx.arc(3, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  // Dash cooldown ring under the skiff.
  if (game.screen === SCREEN_PLAY) {
    const frac = p.dashCooldown > 0 ? 1 - p.dashCooldown / PLAYER.dashCooldown : 1;
    ctx.strokeStyle = frac >= 1 ? 'rgba(77, 232, 164, 0.8)' : 'rgba(143, 163, 217, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
    ctx.stroke();
  }
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, game) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px system-ui, sans-serif';
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, game) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  // Score at the top, centred.
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('SCORE', FIELD.width / 2, 20);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(String(game.score).padStart(6, '0'), FIELD.width / 2, 48);
  // Lives in the top-left corner, as little skiffs.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('LIVES', 16, 20);
  for (let i = 0; i < Math.max(0, game.lives); i += 1) {
    const x = 24 + i * 26;
    ctx.fillStyle = COLORS.player;
    ctx.beginPath();
    ctx.moveTo(x + 10, 34);
    ctx.lineTo(x, 44);
    ctx.lineTo(x + 4, 39);
    ctx.lineTo(x, 34);
    ctx.closePath();
    ctx.fill();
  }
  // Wave number in the top-right corner, with pods left to clear.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('WAVE', FIELD.width - 16, 20);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(String(game.wave), FIELD.width - 16, 48);
  ctx.fillStyle = COLORS.pod;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(`◈ ${game.podsLeft} salvage left`, FIELD.width - 16, 66);
  // Combo meter under the score.
  if (game.combo > 1 && game.screen === SCREEN_PLAY) {
    const w = 120;
    const frac = game.comboTimer / POD.comboWindow;
    ctx.fillStyle = 'rgba(255, 210, 62, 0.25)';
    ctx.fillRect(FIELD.width / 2 - w / 2, 56, w, 6);
    ctx.fillStyle = COLORS.pod;
    ctx.fillRect(FIELD.width / 2 - w / 2, 56, w * frac, 6);
    ctx.fillStyle = COLORS.pod;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`COMBO x${game.combo}`, FIELD.width / 2, 82);
  }
}

function drawWaveBanner(ctx, game) {
  const a = Math.min(1, game.waveBanner);
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(game.waveBannerText, FIELD.width / 2, FIELD.height / 2 - 10);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Collect every salvage pod — watch the mines', FIELD.width / 2, FIELD.height / 2 + 22);
  ctx.globalAlpha = 1;
}

function overlay(ctx) {
  ctx.fillStyle = 'rgba(4, 7, 20, 0.78)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function drawTitle(ctx, game) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.pod;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('A NEON ARCADE SALVAGE RUN', FIELD.width / 2, 150);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('STARLIGHT', FIELD.width / 2, 215);
  ctx.fillText('SALVAGE', FIELD.width / 2, 275);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Chain the glowing salvage pods. Blast the hunter drones.', FIELD.width / 2, 320);
  ctx.fillText('Mines explode — shoot them from a distance, or dash straight through.', FIELD.width / 2, 346);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('WASD / ARROWS — fly      MOUSE — aim      CLICK — fire      SPACE — dash', FIELD.width / 2, 400);
  ctx.fillText('P — pause      M — mute', FIELD.width / 2, 426);
  ctx.fillStyle = COLORS.pod;
  ctx.font = 'bold 20px system-ui, sans-serif';
  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', FIELD.width / 2, 490);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('3 lives · every wave adds drones and mines · combos pay up to x8', FIELD.width / 2, 540);
}

function drawGameOver(ctx, game) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('GAME OVER', FIELD.width / 2, 190);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(game.overReason, FIELD.width / 2, 224);
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 280);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText(String(game.score), FIELD.width / 2, 340);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(`Waves cleared: ${game.wave - 1}    Salvage: ${game.podsCollected}    Drones down: ${game.dronesDestroyed}`, FIELD.width / 2, 386);
  ctx.fillText(`Mines cleared: ${game.minesDestroyed}    Best combo: x${game.bestCombo}`, FIELD.width / 2, 412);
  ctx.fillStyle = COLORS.pod;
  ctx.font = 'bold 20px system-ui, sans-serif';
  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) ctx.fillText('PRESS ENTER OR CLICK TO FLY AGAIN', FIELD.width / 2, 480);
}

function drawPaused(ctx) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('P or Esc to resume', FIELD.width / 2, FIELD.height / 2 + 32);
}
