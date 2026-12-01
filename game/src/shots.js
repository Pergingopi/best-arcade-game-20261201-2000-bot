/* shots.js: the pulse cannon — firing, flight, and what a shot breaks.
   Shots fly toward the mouse; overcharge fires a three-shot spread. */

function vhFireShot(world, input) {
  const ship = world.ship;
  if (!ship.alive || ship.fireCooldown > 0 || world.state !== 'playing') return;
  const over = world.overchargeTimer > 0;
  ship.fireCooldown = over ? VH_CONFIG.overchargeCooldown : VH_CONFIG.fireCooldown;
  const baseAngle = vhAngleTo(ship.x, ship.y, input.mouseX, input.mouseY);
  const angles = over ? [baseAngle - 0.14, baseAngle, baseAngle + 0.14] : [baseAngle];
  for (const a of angles) {
    const noseX = ship.x + Math.cos(a) * (ship.radius + 6);
    const noseY = ship.y + Math.sin(a) * (ship.radius + 6);
    world.shots.push({
      x: noseX,
      y: noseY,
      vx: Math.cos(a) * VH_CONFIG.shotSpeed + ship.vx * 0.4,
      vy: Math.sin(a) * VH_CONFIG.shotSpeed + ship.vy * 0.4,
      radius: VH_CONFIG.shotRadius,
      life: VH_CONFIG.shotLife,
    });
  }
  world.stats.shotsFired += 1;
  vhSound.shoot();
}

function vhUpdateShots(world, dt) {
  for (const shot of world.shots) {
    shot.life -= dt;
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    if (shot.x < 0 || shot.x > VH_CONFIG.width || shot.y < 0 || shot.y > VH_CONFIG.height) {
      shot.life = 0;
    }
  }
  world.shots = world.shots.filter((s) => s.life > 0);
  vhResolveShotHits(world);
}

function vhResolveShotHits(world) {
  for (const shot of world.shots) {
    if (shot.life <= 0) continue;
    // Mines first: popping one at range is the safe play.
    for (const mine of world.mines) {
      if (vhDistance(shot.x, shot.y, mine.x, mine.y) < mine.radius + shot.radius + 2) {
        shot.life = 0;
        world.stats.shotsHit += 1;
        vhAddScore(world, VH_CONFIG.mineScore, mine.x, mine.y, 'MINE');
        vhDetonateMine(world, mine);
        break;
      }
    }
    if (shot.life <= 0) continue;
    for (const rock of world.asteroids) {
      if (vhDistance(shot.x, shot.y, rock.x, rock.y) < rock.radius + shot.radius) {
        shot.life = 0;
        world.stats.shotsHit += 1;
        rock.hp -= 1;
        vhBurst(world, shot.x, shot.y, VH_COLORS.asteroidRim, 6, 140);
        if (rock.hp <= 0) vhDestroyAsteroid(world, rock);
        break;
      }
    }
  }
  world.shots = world.shots.filter((s) => s.life > 0);
  world.asteroids = world.asteroids.filter((r) => r.hp > 0);
  world.mines = world.mines.filter((m) => !(m.armed && m.fuse <= 0));
}

function vhDestroyAsteroid(world, rock) {
  const big = rock.size === 'large';
  vhBurst(world, rock.x, rock.y, VH_COLORS.asteroid, big ? 26 : 16, big ? 300 : 220);
  vhBurst(world, rock.x, rock.y, VH_COLORS.asteroidRim, 10, 180);
  vhSound.explosion(big);
  world.stats.blasted += 1;
  vhAddScore(world, VH_CONFIG.asteroidScore[rock.size], rock.x, rock.y, rock.size.toUpperCase());
  vhSplitAsteroid(world, rock);
  if (vhChance(world.rng, VH_CONFIG.powerupDropChance)) {
    world.powerups.push(vhMakePowerup(rock.x, rock.y, world.rng));
  }
  world.shake = Math.max(world.shake, big ? 7 : 3);
}
