/* collide.js: the ship's touch tests — one circle helper plus the
   per-frame check of shards, power-ups, rocks and mines against the
   hull. The factories and movement live in entities.js; this file
   decides what a touch means. */

function vhCirclesTouch(ax, ay, ar, bx, by, br) {
  return vhDistance(ax, ay, bx, by) < ar + br;
}

function vhCheckShipCollisions(world) {
  const ship = world.ship;
  if (!ship.alive || ship.invuln > 0 || world.state !== 'playing') return;
  for (const shard of world.shards) {
    if (vhCirclesTouch(shard.x, shard.y, shard.radius, ship.x, ship.y, ship.radius)) {
      vhCollectShard(world, shard);
      shard.life = 0;
    }
  }
  world.shards = world.shards.filter((s) => s.life > 0);
  for (const p of world.powerups) {
    if (vhCirclesTouch(p.x, p.y, p.radius, ship.x, ship.y, ship.radius)) {
      vhApplyPowerup(world, p.power, p.x, p.y);
      p.life = 0;
    }
  }
  world.powerups = world.powerups.filter((p) => p.life > 0);
  for (const rock of world.asteroids) {
    // Rocks forgive a little at the rim: the visible edge is ragged.
    if (vhCirclesTouch(rock.x, rock.y, rock.radius * 0.86, ship.x, ship.y, ship.radius)) {
      vhLoseLife(world, 'ASTEROID IMPACT');
      return;
    }
  }
  for (const mine of world.mines) {
    if (vhCirclesTouch(mine.x, mine.y, mine.radius, ship.x, ship.y, ship.radius)) {
      vhDetonateMine(world, mine);
      return;
    }
  }
}
