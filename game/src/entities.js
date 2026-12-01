// STARFORGE — every moving thing in the arena: the player ship, bullets,
// enemies, gems, power-ups, particles and floating score text. Each kind is
// a plain factory plus an update step; world.js owns spawning and collisions.

import { ARENA, ENEMIES, PLAYER } from './config.js';

export function makePlayer() {
  return {
    x: ARENA.width / 2,
    y: ARENA.floor - 40,
    vx: 0,
    vy: 0,
    radius: PLAYER.radius,
    lives: 3,
    fireTimer: 0,
    invulnerable: 0,
    shield: false,
    rapidTimer: 0,
    magnetTimer: 0,
    thrust: 0, // engine flame length, for the render
    alive: true,
  };
}

export function makeBullet(x, y) {
  return { x, y, vx: 0, vy: -PLAYER.bulletSpeed, radius: 4, damage: PLAYER.bulletDamage, dead: false };
}

export function makeEnemy(kind, x, y, wave, rng) {
  const base = ENEMIES[kind];
  const hpBonus = kind === 'boss' ? Math.floor(wave / 5) * 20 : Math.floor((wave - 1) / 4);
  return {
    kind,
    x, y,
    vx: 0,
    vy: base.speed * (1 + (wave - 1) * 0.045),
    hp: base.hp + hpBonus,
    maxHp: base.hp + hpBonus,
    radius: base.radius,
    score: base.score,
    color: base.color,
    t: rng() * Math.PI * 2, // phase for sine / spin motion
    seed: rng(),
    flash: 0, // white flash frames after a hit
    dead: false,
    entered: false, // boss: has it finished its entrance glide?
  };
}

export function makeGem(x, y, value, rng) {
  return {
    x, y,
    vx: (rng() - 0.5) * 60,
    vy: 60 + rng() * 50,
    radius: 7,
    value,
    spin: rng() * Math.PI * 2,
    dead: false,
  };
}

export function makePowerup(kind, x, y) {
  return { kind, x, y, vy: 70, radius: 13, t: 0, dead: false };
}

export function makeParticle(x, y, color, speed, life, size) {
  const a = Math.random() * Math.PI * 2;
  return {
    x, y,
    vx: Math.cos(a) * speed,
    vy: Math.sin(a) * speed,
    color,
    life,
    maxLife: life,
    size,
    dead: false,
  };
}

export function burst(particles, x, y, color, count, speed, life, size) {
  for (let i = 0; i < count; i++) {
    particles.push(makeParticle(x, y, color, speed * (0.4 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.6), size * (0.7 + Math.random() * 0.6)));
  }
}

export function makeFloatText(x, y, text, color) {
  return { x, y, text, color, life: 0.9, maxLife: 0.9, dead: false };
}

// --- movement ---------------------------------------------------------------

export function updatePlayer(p, input, dt) {
  const speed = PLAYER.speed;
  if (input.usingMouse) {
    // Chase the pointer; keyboard overrides the moment a key is held.
    const dx = input.mouse.x - p.x;
    const dy = input.mouse.y - p.y;
    p.x += dx * Math.min(1, PLAYER.mouseSpeed * dt);
    p.y += dy * Math.min(1, PLAYER.mouseSpeed * dt);
  } else {
    p.x += input.moveX * speed * dt;
    p.y += input.moveY * speed * dt;
  }
  p.x = Math.max(p.radius, Math.min(ARENA.width - p.radius, p.x));
  p.y = Math.max(ARENA.hudHeight + p.radius, Math.min(ARENA.floor, p.y));
  p.thrust = Math.max(0, p.thrust - dt * 3);
  if (input.moveY > 0 || (input.usingMouse && input.mouse.y > p.y + 4)) p.thrust = 1;
  if (p.invulnerable > 0) p.invulnerable -= dt;
  if (p.rapidTimer > 0) p.rapidTimer -= dt;
  if (p.magnetTimer > 0) p.magnetTimer -= dt;
}

export function updateEnemy(e, dt, time) {
  e.t += dt;
  if (e.flash > 0) e.flash -= dt;
  switch (e.kind) {
    case 'drifter':
      e.y += e.vy * dt;
      e.x += Math.sin(e.t * 1.4) * 26 * dt;
      break;
    case 'weaver':
      e.y += e.vy * dt;
      e.x += Math.sin(e.t * 3.2) * 130 * dt;
      break;
    case 'diver': {
      // Hovers, then dives at the player in a short rush. e.diving is the
      // telegraph the render shows so the rush never feels unfair.
      const diving = Math.sin(e.t * 0.9) > 0.55;
      e.diving = diving;
      if (e.y < 150) e.y += e.vy * 0.6 * dt;
      else if (diving) e.y += e.vy * 2.6 * dt;
      else e.y += e.vy * 0.35 * dt;
      e.x += Math.sin(e.t * 1.1) * 40 * dt;
      break;
    }
    case 'spinner':
      e.y += e.vy * dt;
      e.x += Math.cos(e.t * 2.4) * 90 * dt;
      break;
    case 'boss':
      if (!e.entered) {
        e.y += 55 * dt;
        if (e.y >= 150) e.entered = true;
      } else {
        e.x = ARENA.width / 2 + Math.sin(e.t * 0.7) * 260;
        e.y = 150 + Math.sin(e.t * 1.3) * 26;
      }
      break;
    default:
      e.y += e.vy * dt;
  }
  e.x = Math.max(e.radius, Math.min(ARENA.width - e.radius, e.x));
}

export function updateBullet(b, dt) {
  b.y += b.vy * dt;
  if (b.y < ARENA.hudHeight - 10) b.dead = true;
}

export function updateGem(g, dt, player, magnet) {
  g.spin += dt * 5;
  if (magnet && player) {
    const dx = player.x - g.x;
    const dy = player.y - g.y;
    const d = Math.hypot(dx, dy);
    if (d < PLAYER.magnetRadius * 1.6 && d > 1) {
      g.vx += (dx / d) * 900 * dt;
      g.vy += (dy / d) * 900 * dt;
    }
  }
  g.x += g.vx * dt;
  g.y += g.vy * dt;
  g.vx *= 0.98;
  g.vy = Math.min(g.vy, 320);
  if (g.y > ARENA.height + 12) g.dead = true;
}

export function updatePowerup(pw, dt) {
  pw.t += dt;
  pw.y += pw.vy * dt;
  if (pw.y > ARENA.height + 16) pw.dead = true;
}

export function updateParticle(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.vx *= 0.985;
  p.vy *= 0.985;
  p.life -= dt;
  if (p.life <= 0) p.dead = true;
}

export function updateFloatText(f, dt) {
  f.y -= 42 * dt;
  f.life -= dt;
  if (f.life <= 0) f.dead = true;
}

export function dist2(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

export function circlesHit(a, b) {
  const r = a.radius + b.radius;
  return dist2(a, b) < r * r;
}
