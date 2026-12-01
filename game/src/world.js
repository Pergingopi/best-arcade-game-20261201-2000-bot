/* world.js: the game state and its rules — wave patterns, the combo
   multiplier, scoring for risk, lives, and the wave-clear flow. The
   entity factories live in entities.js; this file decides what spawns. */

function vhCreateWorld(seed) {
  const rng = vhMulberry32(seed);
  const stars = [];
  for (let i = 0; i < 150; i++) {
    stars.push({
      x: rng() * VH_CONFIG.width,
      y: rng() * VH_CONFIG.height,
      r: 0.5 + rng() * 1.7,
      phase: rng() * Math.PI * 2,
      speed: 0.4 + rng() * 1.6,
    });
  }
  const world = {
    seed: seed,
    rng: rng,
    state: 'title',
    time: 0,
    score: 0,
    lives: VH_CONFIG.startLives,
    wave: 0,
    combo: 0,
    comboTimer: 0,
    comboBest: 0,
    ship: null,
    shards: [],
    asteroids: [],
    mines: [],
    powerups: [],
    shots: [],
    particles: [],
    texts: [],
    stars: stars,
    nebulae: [
      { x: 260, y: 150, r: 330, color: VH_COLORS.nebulaA },
      { x: 1020, y: 520, r: 380, color: VH_COLORS.nebulaB },
      { x: 900, y: 120, r: 260, color: VH_COLORS.nebulaC },
    ],
    waveBanner: 0,
    waveBannerText: '',
    clearTimer: 0,
    shake: 0,
    flash: 0,
    finalScore: 0,
    bestCombo: 0,
    stats: { shotsFired: 0, shotsHit: 0, nearMisses: 0, shards: 0, blasted: 0 },
    muted: false,
    overchargeTimer: 0,
    shieldTimer: 0,
    magnetTimer: 0,
    shieldHits: 0,
  };
  world.ship = vhMakeShip();
  return world;
}

function vhMultiplier(world) {
  return 1 + Math.min(world.combo, 20) * VH_CONFIG.comboStep;
}

function vhAddScore(world, base, x, y, label) {
  const mult = vhMultiplier(world);
  const gained = Math.round(base * mult);
  world.score += gained;
  if (x !== undefined) {
    vhAddText(world, x, y, '+' + gained + (label ? ' ' + label : ''), VH_COLORS.gold, 15);
  }
  return gained;
}

function vhAddText(world, x, y, str, color, size) {
  world.texts.push({
    x: x,
    y: y,
    str: str,
    color: color || VH_COLORS.text,
    size: size || 14,
    life: 1.1,
    maxLife: 1.1,
  });
}

function vhBurst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = world.rng() * Math.PI * 2;
    const sp = (speed || 160) * (0.3 + world.rng() * 0.9);
    world.particles.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * sp,
      vy: Math.sin(angle) * sp,
      life: 0.5 + world.rng() * 0.5,
      maxLife: 1,
      size: 1.5 + world.rng() * 3,
      color: color,
    });
  }
}

function vhStartGame(world) {
  world.state = 'playing';
  world.score = 0;
  world.lives = VH_CONFIG.startLives;
  world.wave = 0;
  world.combo = 0;
  world.comboTimer = 0;
  world.comboBest = 0;
  world.bestCombo = 0;
  world.shards = [];
  world.asteroids = [];
  world.mines = [];
  world.powerups = [];
  world.shots = [];
  world.particles = [];
  world.texts = [];
  world.overchargeTimer = 0;
  world.shieldTimer = 0;
  world.magnetTimer = 0;
  world.shieldHits = 0;
  world.stats = { shotsFired: 0, shotsHit: 0, nearMisses: 0, shards: 0, blasted: 0 };
  world.ship = vhMakeShip();
  vhNextWave(world);
}

function vhNextWave(world) {
  world.wave += 1;
  vhSpawnWave(world, world.wave);
  world.waveBanner = 2.2;
  world.waveBannerText = 'WAVE ' + world.wave;
  vhSound.waveStart(world.wave);
}

function vhSpawnWave(world, n) {
  const rng = world.rng;
  const cx = VH_CONFIG.width / 2;
  const cy = VH_CONFIG.height / 2;
  const pattern = (n - 1) % 4;

  const asteroidCount = Math.min(4 + n, 14);
  const mineCount = n >= 2 ? Math.min(1 + Math.floor(n / 2), 6) : 0;
  const shardCount = 5 + Math.min(n, 6);

  // Asteroids: one readable pattern per wave, rotating through four.
  if (pattern === 0) {
    // Ring: a circle of rock closing in from the edges.
    for (let i = 0; i < asteroidCount; i++) {
      const a = (i / asteroidCount) * Math.PI * 2;
      const r = 330;
      world.asteroids.push(vhMakeAsteroid(
        vhClamp(cx + Math.cos(a) * r, 60, VH_CONFIG.width - 60),
        vhClamp(cy + Math.sin(a) * r * 0.72, 60, VH_CONFIG.height - 60),
        'large', rng
      ));
    }
  } else if (pattern === 1) {
    // Stream: two columns drifting across, top and bottom.
    for (let i = 0; i < asteroidCount; i++) {
      const top = i % 2 === 0;
      world.asteroids.push(vhMakeAsteroid(
        90 + (i / asteroidCount) * (VH_CONFIG.width - 180),
        top ? vhRandomRange(rng, 70, 200) : vhRandomRange(rng, 520, 650),
        vhPick(rng, ['large', 'medium', 'medium']),
        rng
      ));
    }
  } else if (pattern === 2) {
    // Cross: rocks on both diagonals, mines guarding the middle.
    for (let i = 0; i < asteroidCount; i++) {
      const t = (i + 1) / (asteroidCount + 1);
      const diag = i % 2 === 0;
      world.asteroids.push(vhMakeAsteroid(
        80 + t * (VH_CONFIG.width - 160),
        diag ? 70 + t * (VH_CONFIG.height - 140) : VH_CONFIG.height - 70 - t * (VH_CONFIG.height - 140),
        vhPick(rng, ['large', 'medium']),
        rng
      ));
    }
  } else {
    // Swarm: small fast rocks scattered everywhere.
    for (let i = 0; i < asteroidCount; i++) {
      world.asteroids.push(vhMakeAsteroid(
        vhRandomRange(rng, 90, VH_CONFIG.width - 90),
        vhRandomRange(rng, 90, VH_CONFIG.height - 90),
        vhPick(rng, ['medium', 'small', 'small']),
        rng
      ));
    }
  }

  // Mines guard the field from wave 2 on.
  for (let i = 0; i < mineCount; i++) {
    world.mines.push(vhMakeMine(
      vhRandomRange(rng, 120, VH_CONFIG.width - 120),
      vhRandomRange(rng, 110, VH_CONFIG.height - 110),
      rng
    ));
  }

  // Shards: a loose trail that rewards chaining pickups for the combo.
  for (let i = 0; i < shardCount; i++) {
    const a = rng() * Math.PI * 2;
    const r = 120 + rng() * 260;
    world.shards.push(vhMakeShard(
      vhClamp(cx + Math.cos(a) * r, 50, VH_CONFIG.width - 50),
      vhClamp(cy + Math.sin(a) * r * 0.7, 50, VH_CONFIG.height - 50),
      rng
    ));
  }
}

function vhWaveCleared(world) {
  return world.asteroids.length === 0 && world.mines.length === 0 && world.state === 'playing';
}

function vhCollectShard(world, shard) {
  world.combo += 1;
  world.comboTimer = VH_CONFIG.comboWindow;
  if (world.combo > world.comboBest) {
    world.comboBest = world.combo;
    world.bestCombo = world.comboBest;
  }
  world.stats.shards += 1;
  const gained = vhAddScore(world, VH_CONFIG.shardValue, shard.x, shard.y, 'SHARD');
  if (world.combo >= 3) {
    vhAddText(world, shard.x, shard.y - 20, 'COMBO x' + vhMultiplier(world).toFixed(2), VH_COLORS.ship, 13);
  }
  vhSound.pickup(world.combo);
  vhBurst(world, shard.x, shard.y, VH_COLORS.shard, 8, 120);
  return gained;
}

function vhLoseLife(world, cause) {
  if (world.ship.invuln > 0 || world.state !== 'playing') return false;
  if (world.shieldTimer > 0) {
    world.shieldTimer = 0;
    world.shieldHits += 1;
    world.ship.invuln = 1.2;
    vhBurst(world, world.ship.x, world.ship.y, VH_COLORS.shield, 22, 260);
    vhAddText(world, world.ship.x, world.ship.y - 30, 'SHIELD DOWN!', VH_COLORS.shield, 16);
    vhSound.hit();
    return false;
  }
  world.lives -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  world.flash = 0.35;
  world.shake = 14;
  vhBurst(world, world.ship.x, world.ship.y, VH_COLORS.ship, 30, 320);
  vhBurst(world, world.ship.x, world.ship.y, VH_COLORS.mine, 16, 220);
  vhSound.explosion(true);
  vhAddText(world, world.ship.x, world.ship.y - 30, cause || 'HULL BREACH', VH_COLORS.danger, 17);
  if (world.lives <= 0) {
    world.finalScore = world.score;
    world.state = 'gameover';
    vhSound.gameOver();
  } else {
    world.ship.alive = false;
    world.ship.respawnTimer = VH_CONFIG.respawnSeconds;
  }
  return true;
}

function vhApplyPowerup(world, kind, x, y) {
  if (kind === 'shield') {
    world.shieldTimer = VH_CONFIG.shieldSeconds;
    vhAddText(world, x, y - 18, 'SHIELD UP', VH_COLORS.shield, 16);
  } else if (kind === 'magnet') {
    world.magnetTimer = VH_CONFIG.magnetSeconds;
    vhAddText(world, x, y - 18, 'MAGNET', VH_COLORS.magnet, 16);
  } else if (kind === 'overcharge') {
    world.overchargeTimer = VH_CONFIG.overchargeSeconds;
    vhAddText(world, x, y - 18, 'OVERCHARGE!', VH_COLORS.overcharge, 16);
  }
  vhSound.powerup();
  vhBurst(world, x, y, VH_COLORS.text, 14, 180);
}

function vhUpdateTimers(world, dt) {
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  if (world.overchargeTimer > 0) world.overchargeTimer -= dt;
  if (world.shieldTimer > 0) world.shieldTimer -= dt;
  if (world.magnetTimer > 0) world.magnetTimer -= dt;
  if (world.waveBanner > 0) world.waveBanner -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt);
}
