// STARFORGE — the world: wave spawning, collisions, scoring, combos and
// power-ups. It owns the whole game state except the render and the loop.

import { ARENA, PLAYER, SCORING, WAVES, POWERUPS, ENEMIES } from './config.js';
import {
  makePlayer, makeBullet, makeEnemy, makeGem, makePowerup, burst,
  makeFloatText, updatePlayer, updateEnemy, updateBullet, updateGem,
  updatePowerup, updateParticle, updateFloatText, circlesHit,
} from './entities.js';
import { makeRng, range, pick, chance } from './random.js';

export const PHASE = { TITLE: 'title', PLAYING: 'playing', WAVE_CLEAR: 'waveclear', GAME_OVER: 'gameover', PAUSED: 'paused' };

const SPAWN_KINDS = ['drifter', 'weaver', 'diver', 'spinner'];

export class World {
  constructor(seed) {
    this.rng = makeRng(seed);
    this.reset();
  }

  reset() {
    this.phase = PHASE.TITLE;
    this.player = makePlayer();
    this.bullets = [];
    this.enemies = [];
    this.gems = [];
    this.powerups = [];
    this.particles = [];
    this.floats = [];
    this.score = 0;
    this.best = 0;
    this.wave = 1;
    this.waveKills = 0;
    this.waveTarget = 0;
    this.spawnTimer = 0;
    this.spawned = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.comboCount = 0;
    this.banner = '';
    this.bannerTimer = 0;
    this.waveClearTimer = 0;
    this.shake = 0;
    this.time = 0;
    this.kills = 0;
    this.bossActive = false;
    this.stars = [];
    for (let i = 0; i < 90; i++) {
      this.stars.push({
        x: this.rng() * ARENA.width,
        y: this.rng() * ARENA.height,
        z: 0.3 + this.rng() * 0.7,
        r: 0.6 + this.rng() * 1.6,
      });
    }
    try { this.best = Number(localStorage.getItem('starforge-best') || 0); } catch { this.best = 0; }
  }

  startGame() {
    this.reset();
    this.phase = PHASE.PLAYING;
    this.beginWave(1);
  }

  waveName(n) {
    if (n % WAVES.bossEvery === 0) return 'FORGE TITAN';
    return WAVES.names[(n - 1) % WAVES.names.length];
  }

  beginWave(n) {
    this.wave = n;
    this.spawned = 0;
    this.waveKills = 0;
    const bossWave = n % WAVES.bossEvery === 0;
    this.waveTarget = WAVES.baseCount + (n - 1) * WAVES.perWaveExtra + (bossWave ? 1 : 0);
    this.spawnTimer = 0.4;
    this.bossActive = false;
    this.banner = `WAVE ${n} — ${this.waveName(n)}`;
    this.bannerTimer = 2.4;
    this.sounds?.waveStart();
    if (bossWave) this.sounds?.bossWarn();
  }

  spawnInterval() {
    return Math.max(WAVES.spawnIntervalMin, WAVES.spawnInterval - (this.wave - 1) * 0.05);
  }

  spawnOne() {
    const bossWave = this.wave % WAVES.bossEvery === 0;
    if (bossWave && !this.bossActive && this.spawned >= this.waveTarget - 1) {
      this.enemies.push(makeEnemy('boss', ARENA.width / 2, -60, this.wave, this.rng));
      this.bossActive = true;
      this.spawned++;
      return;
    }
    const kind = pick(this.rng, SPAWN_KINDS);
    const x = range(this.rng, 40, ARENA.width - 40);
    this.enemies.push(makeEnemy(kind, x, -30, this.wave, this.rng));
    this.spawned++;
  }

  fire() {
    const p = this.player;
    const interval = p.rapidTimer > 0 ? PLAYER.rapidFireInterval : PLAYER.fireInterval;
    if (p.fireTimer > 0) return;
    p.fireTimer = interval;
    this.bullets.push(makeBullet(p.x - 9, p.y - 14));
    this.bullets.push(makeBullet(p.x + 9, p.y - 14));
    this.sounds?.shoot();
  }

  addScore(base, x, y) {
    const gained = base * this.combo;
    this.score += gained;
    this.floats.push(makeFloatText(x, y, `+${gained}`, '#ffd166'));
  }

  registerKill(e) {
    this.kills++;
    this.waveKills++;
    this.addScore(e.score, e.x, e.y);
    burst(this.particles, e.x, e.y, e.color, e.kind === 'boss' ? 60 : 16, 260, 0.7, 3);
    burst(this.particles, e.x, e.y, '#ffffff', 6, 180, 0.4, 2);
    this.shake = Math.min(10, this.shake + (e.kind === 'boss' ? 10 : 3));
    this.sounds?.enemyDown();
    // Gems: the risk/reward loop. Every kill drops 1-3 gems; grabbing them
    // raises the combo multiplier, so diving into danger pays.
    const gems = 1 + Math.floor(this.rng() * (e.kind === 'boss' ? 10 : 3));
    for (let i = 0; i < gems; i++) {
      this.gems.push(makeGem(e.x + range(this.rng, -14, 14), e.y, SCORING.gem, this.rng));
    }
    if (chance(this.rng, POWERUPS.dropChance)) {
      this.powerups.push(makePowerup(pick(this.rng, POWERUPS.kinds), e.x, e.y));
    }
    if (e.kind === 'boss') this.bossActive = false;
  }

  collectGem(g) {
    g.dead = true;
    this.comboTimer = SCORING.comboWindowSeconds;
    this.comboCount++;
    const step = Math.min(this.comboCount, SCORING.comboSteps.length) - 1;
    this.combo = SCORING.comboSteps[Math.max(0, step)];
    this.score += SCORING.gem * this.combo;
    this.floats.push(makeFloatText(g.x, g.y - 8, `+${SCORING.gem * this.combo}`, '#4de3ff'));
    burst(this.particles, g.x, g.y, '#4de3ff', 4, 120, 0.35, 2);
    this.sounds?.gem();
  }

  applyPowerup(pw) {
    const p = this.player;
    if (pw.kind === 'shield') p.shield = true;
    if (pw.kind === 'rapid') p.rapidTimer = POWERUPS.durations.rapid;
    if (pw.kind === 'magnet') p.magnetTimer = POWERUPS.durations.magnet;
    if (pw.kind === 'life') p.lives = Math.min(5, p.lives + 1);
    this.floats.push(makeFloatText(p.x, p.y - 30, pw.kind.toUpperCase() + '!', '#7CFC9A'));
    this.sounds?.powerup();
  }

  damagePlayer() {
    const p = this.player;
    if (p.invulnerable > 0 || !p.alive) return;
    if (p.shield) {
      p.shield = false;
      p.invulnerable = 1.2;
      burst(this.particles, p.x, p.y, '#7CFC9A', 18, 240, 0.5, 3);
      this.sounds?.hit();
      return;
    }
    p.lives--;
    this.combo = 1;
    this.comboCount = 0;
    this.comboTimer = 0;
    burst(this.particles, p.x, p.y, '#ff5d73', 30, 320, 0.8, 3);
    this.shake = 12;
    this.sounds?.hit();
    if (p.lives <= 0) {
      p.alive = false;
      burst(this.particles, p.x, p.y, '#ffd166', 50, 380, 1.1, 4);
      this.gameOver();
    } else {
      p.invulnerable = PLAYER.invulnerableSeconds;
    }
  }

  gameOver() {
    this.phase = PHASE.GAME_OVER;
    if (this.score > this.best) {
      this.best = this.score;
      try { localStorage.setItem('starforge-best', String(this.best)); } catch { /* private mode */ }
    }
    this.sounds?.gameOver();
    this.sounds?.stopMusic();
  }

  update(dt, input, sounds) {
    this.sounds = sounds;
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    for (const s of this.stars) {
      s.y += s.z * 26 * dt;
      if (s.y > ARENA.height) { s.y = -2; s.x = this.rng() * ARENA.width; }
    }
    for (const p of this.particles) updateParticle(p, dt);
    for (const f of this.floats) updateFloatText(f, dt);
    this.particles = this.particles.filter((p) => !p.dead);
    this.floats = this.floats.filter((f) => !f.dead);
    if (this.phase === PHASE.TITLE || this.phase === PHASE.GAME_OVER) return;
    if (this.phase === PHASE.PAUSED) return;

    // Wave-clear intermission: count down on the game clock, then next wave.
    if (this.phase === PHASE.WAVE_CLEAR) {
      this.waveClearTimer -= dt;
      if (this.waveClearTimer <= 0) {
        this.phase = PHASE.PLAYING;
        this.beginWave(this.wave + 1);
      }
      return;
    }

    const p = this.player;
    updatePlayer(p, input, dt);
    if (input.firing && p.alive) this.fire();
    if (p.fireTimer > 0) p.fireTimer -= dt;

    // Combo decays when the window lapses.
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) { this.combo = 1; this.comboCount = 0; }
    }

    // Spawning.
    if (this.spawned < this.waveTarget && this.enemies.length < WAVES.maxAlive) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnOne();
        this.spawnTimer = this.spawnInterval();
      }
    }

    for (const e of this.enemies) updateEnemy(e, dt, this.time);
    for (const b of this.bullets) updateBullet(b, dt);
    for (const g of this.gems) updateGem(g, dt, p, p.magnetTimer > 0);
    for (const pw of this.powerups) updatePowerup(pw, dt);

    // Bullets vs enemies.
    for (const b of this.bullets) {
      if (b.dead) continue;
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (circlesHit(b, e)) {
          b.dead = true;
          e.hp -= b.damage;
          e.flash = 0.09;
          burst(this.particles, b.x, b.y, '#ffe9a8', 3, 140, 0.25, 2);
          if (e.hp <= 0) { e.dead = true; this.registerKill(e); }
          break;
        }
      }
    }

    // Enemies vs player, and enemies that slip past the floor.
    if (p.alive) {
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (circlesHit(e, p)) {
          e.dead = true;
          if (e.kind !== 'boss') this.registerKill(e);
          this.damagePlayer();
        } else if (e.y > ARENA.height + 40) {
          // An enemy that escapes costs a little score and breaks the combo.
          e.dead = true;
          this.combo = 1;
          this.comboCount = 0;
          this.comboTimer = 0;
          this.score = Math.max(0, this.score - 50);
        }
      }
      for (const g of this.gems) {
        if (!g.dead && circlesHit(g, p)) this.collectGem(g);
      }
      for (const pw of this.powerups) {
        if (!pw.dead && circlesHit(pw, p)) { pw.dead = true; this.applyPowerup(pw); }
      }
    }

    this.bullets = this.bullets.filter((b) => !b.dead);
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.gems = this.gems.filter((g) => !g.dead);
    this.powerups = this.powerups.filter((pw) => !pw.dead);

    // Wave clear: everything spawned is gone (killed or escaped).
    if (this.spawned >= this.waveTarget && this.enemies.length === 0 && this.phase === PHASE.PLAYING) {
      this.score += SCORING.waveClearBonus * this.wave;
      this.floats.push(makeFloatText(ARENA.width / 2, ARENA.height / 2 - 40, `WAVE BONUS +${SCORING.waveClearBonus * this.wave}`, '#ffd166'));
      this.sounds?.waveClear();
      this.phase = PHASE.WAVE_CLEAR;
      this.banner = `WAVE ${this.wave} CLEAR`;
      this.bannerTimer = 2.0;
      this.waveClearTimer = 2.0; // game-clock timer: pausing pauses the advance
    }
  }

  // --- deterministic staged scenes for screenshots -------------------------
  // ?shot=play stages a busy mid-wave fight; ?shot=gameover stages the end
  // screen; ?shot=title leaves the title screen. All seeded, so the capture
  // is identical on every run.

  stageShot(shot, seed) {
    this.rng = makeRng(seed);
    this.reset();
    if (shot === 'title') {
      this.phase = PHASE.TITLE;
      return;
    }
    if (shot === 'gameover') {
      this.phase = PHASE.GAME_OVER;
      this.score = 24850;
      this.best = 31200;
      this.wave = 6;
      this.kills = 143;
      this.player.alive = false; // the ship is gone: that is why the game ended
      this.player.lives = 0;
      return;
    }
    // play: a mid-wave dogfight with score, wave, lives and combo visible.
    this.phase = PHASE.PLAYING;
    this.score = 12450;
    this.wave = 3;
    this.waveTarget = 15;
    this.spawned = 9;
    this.combo = 4;
    this.comboCount = 5;
    this.comboTimer = 2.8;
    this.kills = 61;
    this.player.x = 480;
    this.player.y = 520;
    const kinds = ['drifter', 'weaver', 'diver', 'spinner', 'drifter', 'weaver', 'spinner', 'diver'];
    const spots = [[180, 150], [330, 210], [470, 120], [610, 190], [760, 140], [250, 300], [700, 280], [420, 260]];
    kinds.forEach((kind, i) => {
      const e = makeEnemy(kind, spots[i][0], spots[i][1], 3, this.rng);
      e.t = i * 0.8;
      this.enemies.push(e);
    });
    this.bullets.push(makeBullet(470, 420), makeBullet(490, 420), makeBullet(330, 300), makeBullet(610, 330));
    this.gems.push(makeGem(300, 380, 25, this.rng), makeGem(560, 350, 25, this.rng), makeGem(640, 420, 25, this.rng));
    this.powerups.push(makePowerup('shield', 720, 330));
    burst(this.particles, 470, 200, '#ff5d73', 10, 200, 0.7, 3);
    burst(this.particles, 330, 260, '#ffb347', 8, 160, 0.6, 2);
    this.floats.push(makeFloatText(470, 180, '+400', '#ffd166'));
    this.banner = '';
    this.bannerTimer = 0;
  }
}
