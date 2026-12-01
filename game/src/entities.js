/* entities.js: every thing that flies, drifts or sparkles — the ship, the
   shards, the asteroids, the mines, the power-ups, the particles and the
   floating score texts — and how each one moves. The ship's touch tests
   live in collide.js; the split lives in world.js. */

function vhMakeShip() {
  return {
    x: VH_CONFIG.width / 2,
    y: VH_CONFIG.height / 2 + 60,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: VH_CONFIG.shipRadius,
    invuln: 0,
    alive: true,
    respawnTimer: 0,
    fireCooldown: 0,
    thrusting: false,
  };
}

function vhMakeShard(x, y, rng) {
  return {
    kind: 'shard',
    x: x,
    y: y,
    vx: vhRandomRange(rng, -14, 14),
    vy: vhRandomRange(rng, -14, 14),
    radius: VH_CONFIG.shardRadius,
    life: VH_CONFIG.shardLife,
    spin: vhRandomRange(rng, -1.6, 1.6),
    angle: rng() * Math.PI * 2,
    bob: rng() * Math.PI * 2,
  };
}

function vhMakeAsteroid(x, y, size, rng) {
  const radius = VH_CONFIG.asteroidRadius[size];
  const speed = VH_CONFIG.asteroidSpeed[size] * vhRandomRange(rng, 0.7, 1.3);
  const angle = rng() * Math.PI * 2;
  const verts = [];
  const count = size === 'large' ? 11 : size === 'medium' ? 9 : 7;
  for (let i = 0; i < count; i++) {
    verts.push(0.72 + rng() * 0.38);
  }
  return {
    kind: 'asteroid',
    size: size,
    x: x,
    y: y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: radius,
    spin: vhRandomRange(rng, -1.1, 1.1),
    angle: rng() * Math.PI * 2,
    verts: verts,
    hp: size === 'large' ? 3 : size === 'medium' ? 2 : 1,
    nearMissed: false,
  };
}

function vhMakeMine(x, y, rng) {
  return {
    kind: 'mine',
    x: x,
    y: y,
    vx: vhRandomRange(rng, -18, 18),
    vy: vhRandomRange(rng, -18, 18),
    radius: VH_CONFIG.mineRadius,
    fuse: 0,
    armed: false,
    blink: rng() * Math.PI * 2,
  };
}

function vhMakePowerup(x, y, rng) {
  const kind = vhPick(rng, ['shield', 'magnet', 'overcharge']);
  return {
    kind: 'powerup',
    power: kind,
    x: x,
    y: y,
    vx: vhRandomRange(rng, -10, 10),
    vy: vhRandomRange(rng, -10, 10),
    radius: VH_CONFIG.powerupRadius,
    life: VH_CONFIG.powerupLife,
    bob: rng() * Math.PI * 2,
  };
}

function vhMakeParticle(x, y, vx, vy, life, size, color) {
  return { x: x, y: y, vx: vx, vy: vy, life: life, maxLife: life, size: size, color: color };
}

function vhWrapPosition(entity) {
  if (entity.x < -60) entity.x += VH_CONFIG.width + 120;
  if (entity.x > VH_CONFIG.width + 60) entity.x -= VH_CONFIG.width + 120;
  if (entity.y < -60) entity.y += VH_CONFIG.height + 120;
  if (entity.y > VH_CONFIG.height + 60) entity.y -= VH_CONFIG.height + 120;
}

function vhUpdateShip(world, input, dt) {
  const ship = world.ship;
  if (!ship.alive) {
    ship.respawnTimer -= dt;
    if (ship.respawnTimer <= 0 && world.lives > 0) {
      ship.alive = true;
      ship.x = VH_CONFIG.width / 2;
      ship.y = VH_CONFIG.height / 2 + 60;
      ship.vx = 0;
      ship.vy = 0;
      ship.invuln = VH_CONFIG.invulnSeconds;
      vhBurst(world, ship.x, ship.y, VH_COLORS.ship, 18, 200);
    }
    return;
  }
  if (ship.invuln > 0) ship.invuln -= dt;
  if (ship.fireCooldown > 0) ship.fireCooldown -= dt;

  // Aim at the mouse; thrust with WASD / arrows.
  ship.angle = vhAngleTo(ship.x, ship.y, input.mouseX, input.mouseY);
  const tx = input.thrustX;
  const ty = input.thrustY;
  ship.thrusting = tx !== 0 || ty !== 0;
  if (ship.thrusting) {
    const len = Math.sqrt(tx * tx + ty * ty);
    ship.vx += (tx / len) * VH_CONFIG.shipAccel * dt;
    ship.vy += (ty / len) * VH_CONFIG.shipAccel * dt;
  }
  ship.vx *= Math.pow(VH_CONFIG.shipDrag, dt * 60);
  ship.vy *= Math.pow(VH_CONFIG.shipDrag, dt * 60);
  const speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
  if (speed > VH_CONFIG.shipMaxSpeed) {
    ship.vx = (ship.vx / speed) * VH_CONFIG.shipMaxSpeed;
    ship.vy = (ship.vy / speed) * VH_CONFIG.shipMaxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  vhWrapPosition(ship);
  if (ship.thrusting && world.rng() < 0.5) {
    const back = ship.angle + Math.PI;
    world.particles.push(vhMakeParticle(
      ship.x + Math.cos(back) * 16,
      ship.y + Math.sin(back) * 16,
      Math.cos(back) * 90 + vhRandomRange(world.rng, -20, 20),
      Math.sin(back) * 90 + vhRandomRange(world.rng, -20, 20),
      0.3, 2.5, VH_COLORS.ship
    ));
  }
}

function vhUpdateAsteroids(world, dt) {
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    vhWrapPosition(rock);
    // Near miss: a rock sweeping close past the hull pays for the risk.
    const ship = world.ship;
    if (ship.alive && !rock.nearMissed && ship.invuln <= 0) {
      const d = vhDistance(rock.x, rock.y, ship.x, ship.y);
      if (d < rock.radius + VH_CONFIG.nearMissRadius && d > rock.radius + ship.radius + 6) {
        rock.nearMissed = true;
        world.stats.nearMisses += 1;
        vhAddScore(world, VH_CONFIG.nearMissBonus, ship.x, ship.y - 26, 'NEAR MISS');
        vhSound.nearMiss();
      }
      if (d > rock.radius + VH_CONFIG.nearMissRadius + 40) rock.nearMissed = false;
    }
  }
}

function vhUpdateMines(world, dt) {
  const ship = world.ship;
  for (const mine of world.mines) {
    mine.x += mine.vx * dt;
    mine.y += mine.vy * dt;
    mine.blink += dt * 6;
    vhWrapPosition(mine);
    if (ship.alive && ship.invuln <= 0) {
      const d = vhDistance(mine.x, mine.y, ship.x, ship.y);
      if (d < 120 && !mine.armed) {
        mine.armed = true;
        mine.fuse = VH_CONFIG.mineFuse;
      }
    }
    if (mine.armed) {
      mine.fuse -= dt;
      if (mine.fuse <= 0) vhDetonateMine(world, mine);
    }
  }
  world.mines = world.mines.filter((m) => m.fuse > 0 || !m.armed);
}

function vhDetonateMine(world, mine) {
  vhBurst(world, mine.x, mine.y, VH_COLORS.mine, 34, 380);
  vhBurst(world, mine.x, mine.y, VH_COLORS.mineCore, 18, 240);
  world.shake = Math.max(world.shake, 10);
  vhSound.explosion(true);
  const ship = world.ship;
  if (ship.alive && vhDistance(mine.x, mine.y, ship.x, ship.y) < VH_CONFIG.mineBlastRadius) {
    vhLoseLife(world, 'MINE BLAST');
  }
  // The blast also cracks nearby rock — chain reactions pay off.
  for (const rock of world.asteroids) {
    if (vhDistance(mine.x, mine.y, rock.x, rock.y) < VH_CONFIG.mineBlastRadius + rock.radius) {
      rock.hp -= 2;
    }
  }
  mine.fuse = 0;
  mine.armed = true;
}

function vhUpdateShards(world, dt) {
  const ship = world.ship;
  for (const shard of world.shards) {
    shard.life -= dt;
    shard.angle += shard.spin * dt;
    shard.bob += dt * 3;
    shard.x += shard.vx * dt;
    shard.y += shard.vy * dt;
    vhWrapPosition(shard);
    if (world.magnetTimer > 0 && ship.alive) {
      const d = vhDistance(shard.x, shard.y, ship.x, ship.y);
      if (d < VH_CONFIG.magnetRadius && d > 1) {
        const pull = 520 * (1 - d / VH_CONFIG.magnetRadius) + 120;
        shard.x += ((ship.x - shard.x) / d) * pull * dt;
        shard.y += ((ship.y - shard.y) / d) * pull * dt;
      }
    }
  }
  world.shards = world.shards.filter((s) => s.life > 0);
}

function vhUpdatePowerups(world, dt) {
  for (const p of world.powerups) {
    p.life -= dt;
    p.bob += dt * 3;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    vhWrapPosition(p);
  }
  world.powerups = world.powerups.filter((p) => p.life > 0);
}

function vhUpdateParticles(world, dt) {
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const t of world.texts) {
    t.life -= dt;
    t.y -= 34 * dt;
  }
  world.texts = world.texts.filter((t) => t.life > 0);
}

function vhSplitAsteroid(world, rock) {
  const order = ['large', 'medium', 'small'];
  const idx = order.indexOf(rock.size);
  if (idx >= 2) return;
  const next = order[idx + 1];
  for (let i = 0; i < 2; i++) {
    const child = vhMakeAsteroid(
      rock.x + vhRandomRange(world.rng, -8, 8),
      rock.y + vhRandomRange(world.rng, -8, 8),
      next,
      world.rng
    );
    child.vx = rock.vx * 1.4 + vhRandomRange(world.rng, -60, 60);
    child.vy = rock.vy * 1.4 + vhRandomRange(world.rng, -60, 60);
    world.asteroids.push(child);
  }
}
