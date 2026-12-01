/* VOIDHARVEST — Neon Salvage Run.
   config.js: every tunable number and colour in one place, so the whole
   game can be rebalanced without touching the logic files. */

const VH_CONFIG = {
  width: 1280,
  height: 720,

  shipRadius: 15,
  shipAccel: 1500,
  shipMaxSpeed: 430,
  shipDrag: 0.92,
  shipTurn: 0, // the skiff always faces the mouse; no turn rate needed
  invulnSeconds: 2.5,
  respawnSeconds: 1.2,

  shotSpeed: 760,
  shotRadius: 5,
  shotLife: 0.9,
  fireCooldown: 0.16,
  overchargeCooldown: 0.07,

  shardValue: 25,
  shardRadius: 10,
  shardLife: 12,
  comboWindow: 2.5,
  comboStep: 0.25,
  comboMaxBonus: 5,

  asteroidScore: { large: 50, medium: 100, small: 150 },
  asteroidRadius: { large: 46, medium: 28, small: 15 },
  asteroidSpeed: { large: 55, medium: 95, small: 150 },
  mineScore: 200,
  mineRadius: 18,
  mineBlastRadius: 110,
  mineFuse: 0.55,

  nearMissRadius: 64,
  nearMissBonus: 50,

  powerupRadius: 14,
  powerupLife: 10,
  powerupDropChance: 0.22,
  shieldSeconds: 9,
  magnetSeconds: 10,
  overchargeSeconds: 8,
  magnetRadius: 260,

  waveClearBonus: 250,
  startLives: 3,
  maxLives: 5,

  // Deterministic screenshot staging: fixed seeds per shot kind.
  shotSeeds: { title: 90210, play: 41777, wave: 51505, gameover: 60613 },
  shotScore: { play: 2450, wave: 9870, gameover: 12480 },
  shotWave: { play: 2, wave: 5, gameover: 6 },
};

const VH_COLORS = {
  bgTop: '#0a0624',
  bgBottom: '#020208',
  nebulaA: 'rgba(88, 28, 135, 0.35)',
  nebulaB: 'rgba(8, 90, 120, 0.30)',
  nebulaC: 'rgba(150, 20, 80, 0.22)',
  ship: '#2ee6ff',
  shipCore: '#e8fbff',
  shot: '#7df9ff',
  shotCore: '#ffffff',
  shard: '#ffc233',
  shardCore: '#fff3c4',
  asteroid: '#8d7fb8',
  asteroidDark: '#4a3f6e',
  asteroidRim: '#ff2d95',
  mine: '#ff3b4e',
  mineCore: '#ff8a5c',
  shield: '#39ff88',
  magnet: '#b26bff',
  overcharge: '#ff9f1c',
  text: '#dff4ff',
  dim: '#7fa8c9',
  danger: '#ff3b4e',
  gold: '#ffc233',
};
