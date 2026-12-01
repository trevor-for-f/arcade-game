// STARFORGE — every pixel the player sees: starfield, nebula, HUD, ship,
// enemies, gems, particles, banners and the title / pause / game-over panels.
// The HUD is drawn on the canvas so a screenshot always shows the score at
// the top, lives in a corner and the wave number.

import { ARENA, PALETTE, GAME_NAME, GAME_TAGLINE, SCORING } from './config.js';
import { PHASE } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStar(ctx, x, y, r, color, alpha) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function drawBackground(ctx, world, time) {
  const g = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  g.addColorStop(0, PALETTE.bgTop);
  g.addColorStop(1, PALETTE.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  // Two slow-drifting nebula glows.
  const neb = (x, y, r, color) => {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  neb(180 + Math.sin(time * 0.05) * 40, 180, 260, 'rgba(59, 29, 122, 0.55)');
  neb(780 + Math.cos(time * 0.04) * 40, 430, 300, 'rgba(14, 77, 92, 0.5)');

  for (const s of world.stars) {
    drawStar(ctx, s.x, s.y, s.r, '#cfd8ff', 0.35 + s.z * 0.55);
  }
}

export function drawHud(ctx, world) {
  const p = world.player;
  // Top bar.
  ctx.fillStyle = 'rgba(6, 4, 18, 0.72)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.hudHeight);
  ctx.fillStyle = PALETTE.panelBorder;
  ctx.fillRect(0, ARENA.hudHeight - 2, ARENA.width, 2);

  ctx.textBaseline = 'middle';

  // Wave, left.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WAVE', 20, 20);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(world.wave).padStart(2, '0'), 20, 44);

  // Score, centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('SCORE', ARENA.width / 2, 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(world.score.toLocaleString('en-US'), ARENA.width / 2, 45);

  // Combo, as a badge riding just right of the score number.
  if (world.combo > 1) {
    const scoreText = world.score.toLocaleString('en-US');
    ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
    const scoreW = ctx.measureText(scoreText).width;
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '800 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`x${world.combo}`, ARENA.width / 2 + scoreW / 2 + 14, 45);
    const w = 90 * Math.max(0, world.comboTimer / SCORING.comboWindowSeconds);
    ctx.fillStyle = 'rgba(255, 209, 102, 0.35)';
    ctx.fillRect(ARENA.width / 2 - 45, 58, 90, 4);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillRect(ARENA.width / 2 - 45, 58, w, 4);
  }

  // Lives, right: hearts.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('LIVES', ARENA.width - 20, 20);
  for (let i = 0; i < Math.max(p.lives, 0); i++) {
    const x = ARENA.width - 28 - i * 30;
    drawHeart(ctx, x, 44, 11, '#ff2e63');
  }
  for (let i = Math.max(p.lives, 0); i < 3; i++) {
    const x = ARENA.width - 28 - i * 30;
    drawHeart(ctx, x, 44, 11, 'rgba(255, 255, 255, 0.18)');
  }

  // Active power-ups, under the lives.
  let py = 74;
  ctx.textAlign = 'right';
  ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
  if (p.shield) { ctx.fillStyle = '#7CFC9A'; ctx.fillText('SHIELD', ARENA.width - 20, py); py += 16; }
  if (p.rapidTimer > 0) { ctx.fillStyle = '#ffd166'; ctx.fillText(`RAPID ${Math.ceil(p.rapidTimer)}s`, ARENA.width - 20, py); py += 16; }
  if (p.magnetTimer > 0) { ctx.fillStyle = '#4de3ff'; ctx.fillText(`MAGNET ${Math.ceil(p.magnetTimer)}s`, ARENA.width - 20, py); py += 16; }

  // Boss health bar.
  const boss = world.enemies.find((e) => e.kind === 'boss');
  if (boss) {
    const bw = 420;
    const bx = (ARENA.width - bw) / 2;
    const by = ARENA.hudHeight + 10;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('FORGE TITAN', ARENA.width / 2, by + 6);
    ctx.fillStyle = 'rgba(255, 46, 99, 0.25)';
    ctx.fillRect(bx, by + 16, bw, 9);
    ctx.fillStyle = PALETTE.danger;
    ctx.fillRect(bx, by + 16, bw * Math.max(0, boss.hp / boss.maxHp), 9);
  }
}

function drawHeart(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.2, y, x - s * 0.55, y - s, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.55, y - s, x + s * 1.2, y, x, y + s * 0.9);
  ctx.fill();
}

function drawShip(ctx, x, y, angle, color, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  // Hull: a swept dart with a glowing core.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(13, 12);
  ctx.lineTo(6, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(-6, 8);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(4, 6);
  ctx.lineTo(0, 9);
  ctx.lineTo(-4, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawEnemyShape(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.flash > 0) ctx.globalAlpha = 0.9;
  ctx.fillStyle = e.color;
  ctx.strokeStyle = e.color;
  ctx.lineWidth = 2;
  switch (e.kind) {
    case 'drifter': {
      // Spiked shard.
      ctx.rotate(Math.sin(e.t) * 0.4);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r = i % 2 === 0 ? e.radius : e.radius * 0.55;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'weaver': {
      // Twin-blade crescent.
      ctx.rotate(e.t * 1.2);
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0b0620';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'diver': {
      // Arrowhead that points down; a red ring telegraphs the dive.
      if (e.diving) {
        ctx.strokeStyle = '#ff2e63';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 7, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.rotate(Math.PI);
      ctx.beginPath();
      ctx.moveTo(0, -e.radius);
      ctx.lineTo(e.radius * 0.9, e.radius);
      ctx.lineTo(0, e.radius * 0.4);
      ctx.lineTo(-e.radius * 0.9, e.radius);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'spinner': {
      // Rotating cross.
      ctx.rotate(e.t * 2.2);
      ctx.fillRect(-e.radius, -4, e.radius * 2, 8);
      ctx.fillRect(-4, -e.radius, 8, e.radius * 2);
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      break;
    }
    case 'boss': {
      // Forge Titan: a ringed forge-core.
      ctx.rotate(Math.sin(e.t * 0.5) * 0.1);
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#0b0620';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.2 + Math.sin(time * 6) * 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default:
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();
  }
  ctx.restore();
  if (e.flash > 0) {
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawGem(ctx, g) {
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(g.spin);
  ctx.fillStyle = '#4de3ff';
  ctx.shadowColor = '#4de3ff';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(7, 0);
  ctx.lineTo(0, 9);
  ctx.lineTo(-7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPowerup(ctx, pw) {
  const colors = { shield: '#7CFC9A', rapid: '#ffd166', magnet: '#4de3ff', life: '#ff2e63' };
  const labels = { shield: 'S', rapid: 'R', magnet: 'M', life: '+1' };
  const bob = Math.sin(pw.t * 4) * 3;
  ctx.save();
  ctx.translate(pw.x, pw.y + bob);
  ctx.fillStyle = 'rgba(12, 8, 32, 0.85)';
  ctx.strokeStyle = colors[pw.kind];
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, pw.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = colors[pw.kind];
  ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labels[pw.kind], 0, 1);
  ctx.restore();
}

function drawPanel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

export function drawWorld(ctx, world, time) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world, time);

  // Gems and power-ups under the ships.
  for (const g of world.gems) drawGem(ctx, g);
  for (const pw of world.powerups) drawPowerup(ctx, pw);

  // Bullets.
  ctx.fillStyle = '#ffe9a8';
  ctx.shadowColor = '#ffd166';
  ctx.shadowBlur = 8;
  for (const b of world.bullets) {
    roundRect(ctx, b.x - 2.5, b.y - 10, 5, 20, 2.5);
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  // Enemies.
  for (const e of world.enemies) drawEnemyShape(ctx, e, time);

  // Player ship.
  const p = world.player;
  if (p.alive && world.phase !== PHASE.TITLE) {
    if (p.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) {
      // Blink while invulnerable: a clear reason the ship cannot die yet.
    } else {
      // Engine flame.
      const flame = 10 + p.thrust * 14 + Math.random() * 6;
      const fg = ctx.createLinearGradient(p.x, p.y + 12, p.x, p.y + 12 + flame);
      fg.addColorStop(0, '#ffd166');
      fg.addColorStop(1, 'rgba(255, 46, 99, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(p.x - 5, p.y + 12);
      ctx.lineTo(p.x, p.y + 12 + flame);
      ctx.lineTo(p.x + 5, p.y + 12);
      ctx.closePath();
      ctx.fill();
      drawShip(ctx, p.x, p.y, 0, '#4de3ff', 1);
      if (p.shield) {
        ctx.strokeStyle = 'rgba(124, 252, 154, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius + 10, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  // Particles.
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Floating score text.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  drawHud(ctx, world);

  // Wave banner.
  if (world.bannerTimer > 0 && world.banner) {
    const a = Math.min(1, world.bannerTimer / 0.5, (2.4 - world.bannerTimer) / 0.3 + 0.2);
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 44px "Segoe UI", system-ui, sans-serif';
    ctx.shadowColor = PALETTE.accent;
    ctx.shadowBlur = 24;
    ctx.fillText(world.banner, ARENA.width / 2, 210);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  // Full-screen panels sit above the shake.
  if (world.phase === PHASE.TITLE) drawTitle(ctx, world);
  if (world.phase === PHASE.GAME_OVER) drawGameOver(ctx, world);
  if (world.phase === PHASE.PAUSED) drawPaused(ctx);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(6, 4, 18, 0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  drawShip(ctx, ARENA.width / 2, 190, 0, '#4de3ff', 2.2);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 64px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = '#4de3ff';
  ctx.shadowBlur = 30;
  ctx.fillText(GAME_NAME, ARENA.width / 2, 300);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(GAME_TAGLINE, ARENA.width / 2, 336);

  drawPanel(ctx, ARENA.width / 2 - 250, 372, 500, 150);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '600 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Blast the swarm. Grab the star-shards.', ARENA.width / 2, 402);
  ctx.fillText('Shards raise your combo — risk pays. Don’t let', ARENA.width / 2, 428);
  ctx.fillText('anything slip past the floor.', ARENA.width / 2, 454);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Move: mouse or arrows / WASD · Fire: hold Space or click', ARENA.width / 2, 486);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', ARENA.width / 2, 560);
  if (world.best > 0) {
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`BEST  ${world.best.toLocaleString('en-US')}`, ARENA.width / 2, 596);
  }
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(6, 4, 18, 0.62)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  drawPanel(ctx, ARENA.width / 2 - 260, 150, 520, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = '800 46px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('GAME OVER', ARENA.width / 2, 210);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', ARENA.width / 2, 262);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 52px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(world.score.toLocaleString('en-US'), ARENA.width / 2, 312);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}  ·  ${world.kills} SHIPS DOWN  ·  BEST ${world.best.toLocaleString('en-US')}`, ARENA.width / 2, 360);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '600 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('The forge goes quiet… until you light it again.', ARENA.width / 2, 408);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS ENTER TO FLY AGAIN', ARENA.width / 2, 452);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6, 4, 18, 0.6)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 40px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PAUSED', ARENA.width / 2, ARENA.height / 2 - 8);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press P to resume', ARENA.width / 2, ARENA.height / 2 + 28);
}
