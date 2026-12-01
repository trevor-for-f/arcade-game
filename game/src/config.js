// STARFORGE — tuning and constants. One place for every number that shapes
// how the game feels: arena size, ship handling, enemy behaviour, waves.

export const ARENA = {
  width: 960,
  height: 640,
  hudHeight: 64,
  floor: 608, // lowest y the player ship may reach
};

export const PLAYER = {
  radius: 16,
  speed: 460, // pixels per second (keyboard)
  mouseSpeed: 14, // lerp factor toward the mouse each frame
  fireInterval: 0.15, // seconds between shots
  rapidFireInterval: 0.085,
  bulletSpeed: 640,
  bulletDamage: 1,
  startLives: 3,
  invulnerableSeconds: 2.0, // after a hit
  magnetRadius: 130,
};

export const SCORING = {
  drifter: 100,
  weaver: 150,
  diver: 200,
  spinner: 250,
  boss: 5000,
  gem: 25,
  waveClearBonus: 500,
  // Combo: each gem collected within the combo window raises the multiplier
  // by one step, up to COMBO_MAX; taking a hit resets it to x1.
  comboSteps: [1, 2, 3, 4, 6, 8],
  comboWindowSeconds: 4,
};

// Enemy kinds. hp, speed and score live here so waves can scale them.
export const ENEMIES = {
  drifter: { hp: 1, speed: 70, radius: 15, score: 100, color: '#ff5d73' },
  weaver: { hp: 2, speed: 105, radius: 15, score: 150, color: '#ffb347' },
  diver: { hp: 1, speed: 150, radius: 13, score: 200, color: '#c86bff' },
  spinner: { hp: 3, speed: 85, radius: 17, score: 250, color: '#4de3ff' },
  boss: { hp: 90, speed: 42, radius: 52, score: 5000, color: '#ff2e63' },
};

export const WAVES = {
  // How many enemies a wave fields, before the wave's escalation adds more.
  baseCount: 6,
  perWaveExtra: 3,
  maxAlive: 14,
  spawnInterval: 0.85, // seconds between spawns at wave 1
  spawnIntervalMin: 0.32,
  bossEvery: 5, // a Forge Titan arrives on waves 5, 10, 15, ...
  // Wave banner text shown for the first seconds of a wave.
  names: [
    'EMBER DRIFT',
    'DUST STORM',
    'SPIRAL TIDE',
    'METEOR CHOIR',
    'FORGE TITAN',
  ],
};

export const POWERUPS = {
  // Chance an enemy drops a power-up, and which kinds exist.
  dropChance: 0.09,
  kinds: ['shield', 'rapid', 'magnet', 'life'],
  durations: { rapid: 9, magnet: 10, shield: 0 }, // seconds; shield lasts until hit
};

export const PALETTE = {
  bgTop: '#0b0620',
  bgBottom: '#160a33',
  nebulaA: '#3b1d7a',
  nebulaB: '#0e4d5c',
  hud: '#f5f0ff',
  hudDim: '#9d8fd0',
  accent: '#ffd166',
  danger: '#ff2e63',
  good: '#4de3ff',
  panel: 'rgba(12, 8, 32, 0.82)',
  panelBorder: 'rgba(255, 209, 102, 0.55)',
};

export const GAME_NAME = 'STARFORGE';
export const GAME_TAGLINE = 'Forge the stars. Spend the light.';
