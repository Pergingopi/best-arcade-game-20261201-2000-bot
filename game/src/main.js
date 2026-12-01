/* main.js: the wiring — canvas setup, the frame loop, the state machine
   (title → playing ⇄ paused → gameover), instant restart, and the
   deterministic screenshot staging (?shot=title|play|wave|gameover). */

const vhCanvas = document.getElementById('game');
const vhCtx = vhCanvas.getContext('2d');
const vhInput = new VhInput(vhCanvas);
const vhParams = new URLSearchParams(window.location.search);
const vhShotKind = vhParams.get('shot');
const vhShotMode = vhShotKind === 'title' || vhShotKind === 'play' || vhShotKind === 'wave' || vhShotKind === 'gameover';

let vhWorld = vhCreateWorld((Date.now() % 2147483647) || 1);
if (!vhShotMode) vhSeedTitleField(vhWorld);

function vhSeedTitleField(world) {
  // A slow decorative drift behind the title screen.
  const rng = world.rng;
  for (let i = 0; i < 7; i++) {
    world.asteroids.push(vhMakeAsteroid(
      vhRandomRange(rng, 80, VH_CONFIG.width - 80),
      vhRandomRange(rng, 90, VH_CONFIG.height - 90),
      vhPick(rng, ['large', 'medium', 'medium']),
      rng
    ));
  }
  for (let i = 0; i < 9; i++) {
    world.shards.push(vhMakeShard(
      vhRandomRange(rng, 90, VH_CONFIG.width - 90),
      vhRandomRange(rng, 90, VH_CONFIG.height - 90),
      rng
    ));
  }
}

function vhStageShot(kind) {
  // Build one frozen, fully deterministic scene per screenshot kind.
  const seed = VH_CONFIG.shotSeeds[kind];
  const world = vhCreateWorld(seed);
  world.time = 12.5;
  vhSound.enabled = false;
  if (kind === 'title') {
    world.state = 'title';
    world.score = 0;
    world.bestCombo = 7;
    vhSeedTitleField(world);
    world.time = 12.5;
    return world;
  }
  if (kind === 'gameover') {
    world.state = 'gameover';
    world.wave = VH_CONFIG.shotWave.gameover;
    world.finalScore = VH_CONFIG.shotScore.gameover;
    world.score = VH_CONFIG.shotScore.gameover;
    world.lives = 0;
    world.bestCombo = 14;
    world.stats = { shotsFired: 86, shotsHit: 61, nearMisses: 9, shards: 41, blasted: 23 };
    world.ship.alive = false;
    vhSeedTitleField(world);
    world.time = 12.5;
    return world;
  }
  // play / wave: a live mid-wave frame, frozen for the screenshot.
  world.state = 'playing';
  world.wave = VH_CONFIG.shotWave[kind];
  world.score = VH_CONFIG.shotScore[kind];
  world.lives = kind === 'wave' ? 2 : 3;
  world.combo = kind === 'wave' ? 9 : 6;
  world.comboTimer = kind === 'wave' ? 1.9 : 1.4;
  world.comboBest = world.combo;
  world.bestCombo = world.combo;
  world.ship.x = 560;
  world.ship.y = 430;
  world.ship.angle = -0.5;
  world.ship.thrusting = true;
  world.ship.invuln = 0;
  const rng = world.rng;
  const rockCount = kind === 'wave' ? 11 : 7;
  for (let i = 0; i < rockCount; i++) {
    const rock = vhMakeAsteroid(
      vhRandomRange(rng, 90, VH_CONFIG.width - 90),
      vhRandomRange(rng, 90, VH_CONFIG.height - 90),
      vhPick(rng, ['large', 'medium', 'small']),
      rng
    );
    if (vhDistance(rock.x, rock.y, world.ship.x, world.ship.y) < 190) {
      rock.x = vhClamp(rock.x + 260, 90, VH_CONFIG.width - 90);
    }
    world.asteroids.push(rock);
  }
  const mineCount = kind === 'wave' ? 4 : 2;
  for (let i = 0; i < mineCount; i++) {
    const mine = vhMakeMine(
      vhRandomRange(rng, 150, VH_CONFIG.width - 150),
      vhRandomRange(rng, 120, VH_CONFIG.height - 120),
      rng
    );
    if (vhDistance(mine.x, mine.y, world.ship.x, world.ship.y) < 220) {
      mine.x = vhClamp(mine.x - 300, 90, VH_CONFIG.width - 90);
    }
    world.mines.push(mine);
  }
  for (let i = 0; i < (kind === 'wave' ? 10 : 8); i++) {
    world.shards.push(vhMakeShard(
      vhRandomRange(rng, 90, VH_CONFIG.width - 90),
      vhRandomRange(rng, 90, VH_CONFIG.height - 90),
      rng
    ));
  }
  if (kind === 'wave') {
    world.powerups.push(vhMakePowerup(980, 200, rng));
    world.powerups[0].power = 'overcharge';
    world.overchargeTimer = 5.5;
    world.shieldTimer = 4;
  } else {
    world.powerups.push(vhMakePowerup(920, 180, rng));
    world.powerups[0].power = 'shield';
  }
  // A few shots mid-flight toward the nearest rock, for action.
  const target = world.asteroids[0];
  if (target) {
    const a = vhAngleTo(world.ship.x, world.ship.y, target.x, target.y);
    for (let i = 0; i < 3; i++) {
      world.shots.push({
        x: world.ship.x + Math.cos(a) * (60 + i * 46),
        y: world.ship.y + Math.sin(a) * (60 + i * 46),
        vx: Math.cos(a) * VH_CONFIG.shotSpeed,
        vy: Math.sin(a) * VH_CONFIG.shotSpeed,
        radius: VH_CONFIG.shotRadius,
        life: 0.8,
      });
    }
  }
  vhBurst(world, 300, 220, VH_COLORS.asteroidRim, 14, 200);
  vhAddText(world, 640, 300, '+150 MEDIUM', VH_COLORS.gold, 15);
  world.stats = { shotsFired: 42, shotsHit: 31, nearMisses: 4, shards: 18, blasted: 11 };
  world.waveBanner = 0;
  world.time = 12.5;
  return world;
}

if (vhShotMode) {
  vhWorld = vhStageShot(vhShotKind);
}

function vhUpdate(world, input, dt) {
  if (world.state === 'title') {
    world.time += dt;
    vhUpdateAsteroids(world, dt * 0.4);
    for (const shard of world.shards) {
      shard.angle += shard.spin * dt;
      shard.bob += dt * 3;
    }
    return;
  }
  if (world.state !== 'playing') {
    world.time += dt;
    vhUpdateParticles(world, dt);
    return;
  }
  world.time += dt;
  vhUpdateTimers(world, dt);
  vhUpdateShip(world, input, dt);
  if (input.firing) vhFireShot(world, input);
  vhUpdateShots(world, dt);
  vhUpdateAsteroids(world, dt);
  vhUpdateMines(world, dt);
  vhUpdateShards(world, dt);
  vhUpdatePowerups(world, dt);
  vhUpdateParticles(world, dt);
  vhCheckShipCollisions(world);
  if (vhWaveCleared(world)) {
    world.clearTimer += dt;
    if (world.clearTimer > 0.6) {
      world.clearTimer = 0;
      const bonus = vhAddScore(world, VH_CONFIG.waveClearBonus * world.wave, VH_CONFIG.width / 2, VH_CONFIG.height / 2 - 40, 'WAVE BONUS');
      void bonus;
      vhSound.waveClear();
      vhNextWave(world);
    }
  } else {
    world.clearTimer = 0;
  }
}

function vhHandleStateKeys(world, input) {
  if (input.wasPressed('KeyM')) {
    world.muted = !world.muted;
    vhSound.setMuted(world.muted);
  }
  if (input.wasPressed('KeyR')) {
    if (world.state !== 'title') {
      vhSound.unlock();
      vhSound.resume();
      vhSound.uiClick();
      vhStartGame(world);
    }
    return;
  }
  if (world.state === 'title') {
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.mouseClicked) {
      vhSound.unlock();
      vhSound.resume();
      vhSound.uiClick();
      vhStartGame(world);
    }
    return;
  }
  if (world.state === 'playing') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
      world.state = 'paused';
      vhSound.uiClick();
    }
    return;
  }
  if (world.state === 'paused') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape') || input.wasPressed('Enter')) {
      world.state = 'playing';
      vhSound.uiClick();
    }
    return;
  }
  if (world.state === 'gameover') {
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.mouseClicked) {
      vhSound.unlock();
      vhSound.resume();
      vhStartGame(world);
    }
  }
}

let vhLastTime = 0;

function vhFrame(timestamp) {
  const dt = Math.min(0.033, vhLastTime === 0 ? 0.016 : (timestamp - vhLastTime) / 1000);
  vhLastTime = timestamp;
  if (!vhShotMode) {
    vhHandleStateKeys(vhWorld, vhInput);
    vhUpdate(vhWorld, vhInput, dt);
  }
  vhRender(vhCtx, vhWorld);
  vhInput.endFrame();
  requestAnimationFrame(vhFrame);
}

requestAnimationFrame(vhFrame);
