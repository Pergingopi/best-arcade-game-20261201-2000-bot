/* render.js: everything the eye sees in the field — the neon starfield,
   the ships and rocks, the HUD (score top-center, lives top-left, wave
   top-right) — and the frame that composes them. The full-screen
   overlays (title / wave banner / pause / game over) live in screens.js.
   All art is drawn on the canvas; there are no image files. */

function vhDrawBackground(ctx, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, VH_CONFIG.height);
  grad.addColorStop(0, VH_COLORS.bgTop);
  grad.addColorStop(1, VH_COLORS.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VH_CONFIG.width, VH_CONFIG.height);

  for (const n of world.nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }

  for (const star of world.stars) {
    const tw = 0.55 + 0.45 * Math.sin(world.time * star.speed + star.phase);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#cfe9ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function vhDrawShip(ctx, world) {
  const ship = world.ship;
  if (!ship.alive) return;
  if (ship.invuln > 0 && Math.floor(world.time * 12) % 2 === 0) return;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.shadowColor = VH_COLORS.ship;
  ctx.shadowBlur = 18;
  ctx.fillStyle = VH_COLORS.ship;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -12);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = VH_COLORS.shipCore;
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-6, -6);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-6, 6);
  ctx.closePath();
  ctx.fill();
  if (ship.thrusting) {
    // Deterministic flame length (a function of world time, never Math.random)
    // so staged screenshots render byte-identical every run.
    const flame = 24 + 6 * Math.sin(world.time * 31);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-flame, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  if (world.shieldTimer > 0) {
    ctx.save();
    ctx.strokeStyle = VH_COLORS.shield;
    ctx.globalAlpha = 0.55 + 0.25 * Math.sin(world.time * 6);
    ctx.lineWidth = 2.5;
    ctx.shadowColor = VH_COLORS.shield;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, ship.radius + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function vhDrawShard(ctx, shard) {
  const pulse = 1 + 0.18 * Math.sin(shard.bob);
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(shard.angle);
  ctx.scale(pulse, pulse);
  ctx.shadowColor = VH_COLORS.shard;
  ctx.shadowBlur = 14;
  ctx.fillStyle = VH_COLORS.shard;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(7, 0);
  ctx.lineTo(0, 11);
  ctx.lineTo(-7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = VH_COLORS.shardCore;
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(3, 0);
  ctx.lineTo(0, 5);
  ctx.lineTo(-3, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function vhDrawAsteroid(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.angle);
  ctx.beginPath();
  for (let i = 0; i < rock.verts.length; i++) {
    const a = (i / rock.verts.length) * Math.PI * 2;
    const r = rock.radius * rock.verts[i];
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = VH_COLORS.asteroidDark;
  ctx.fill();
  ctx.strokeStyle = VH_COLORS.asteroidRim;
  ctx.lineWidth = rock.size === 'large' ? 2.5 : 2;
  ctx.shadowColor = VH_COLORS.asteroidRim;
  ctx.shadowBlur = 8;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(141,127,184,0.5)';
  ctx.beginPath();
  ctx.arc(-rock.radius * 0.25, -rock.radius * 0.2, rock.radius * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(rock.radius * 0.3, rock.radius * 0.3, rock.radius * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function vhDrawMine(ctx, mine) {
  const blink = 0.5 + 0.5 * Math.sin(mine.blink);
  const armed = mine.armed;
  ctx.save();
  ctx.translate(mine.x, mine.y);
  ctx.shadowColor = VH_COLORS.mine;
  ctx.shadowBlur = armed ? 22 : 10 + blink * 8;
  ctx.strokeStyle = VH_COLORS.mine;
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + mine.blink * 0.15;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (mine.radius - 2), Math.sin(a) * (mine.radius - 2));
    ctx.lineTo(Math.cos(a) * (mine.radius + 9), Math.sin(a) * (mine.radius + 9));
    ctx.stroke();
  }
  ctx.fillStyle = '#3a0a12';
  ctx.beginPath();
  ctx.arc(0, 0, mine.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = armed ? '#ffffff' : VH_COLORS.mineCore;
  ctx.globalAlpha = armed ? 0.6 + 0.4 * blink : 0.7 + 0.3 * blink;
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function vhDrawPowerup(ctx, p) {
  const colors = { shield: VH_COLORS.shield, magnet: VH_COLORS.magnet, overcharge: VH_COLORS.overcharge };
  const letters = { shield: 'S', magnet: 'M', overcharge: 'O' };
  const color = colors[p.power];
  const bob = Math.sin(p.bob) * 3;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  ctx.fillStyle = 'rgba(3,8,20,0.9)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.font = 'bold 17px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letters[p.power], 0, 1);
  ctx.restore();
}

function vhDrawShots(ctx, world) {
  for (const s of world.shots) {
    ctx.save();
    ctx.shadowColor = VH_COLORS.shot;
    ctx.shadowBlur = 12;
    ctx.strokeStyle = VH_COLORS.shot;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.x - s.vx * 0.018, s.y - s.vy * 0.018);
    ctx.lineTo(s.x, s.y);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = VH_COLORS.shotCore;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function vhDrawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function vhDrawTexts(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of world.texts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, t.life / 0.5));
    ctx.font = 'bold ' + t.size + 'px "Courier New", monospace';
    ctx.fillStyle = t.color;
    ctx.shadowColor = t.color;
    ctx.shadowBlur = 8;
    ctx.fillText(t.str, t.x, t.y);
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function vhDrawHud(ctx, world) {
  ctx.textBaseline = 'middle';
  // Score, top center — the number that matters.
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px "Courier New", monospace';
  ctx.fillStyle = VH_COLORS.text;
  ctx.shadowColor = VH_COLORS.ship;
  ctx.shadowBlur = 14;
  ctx.fillText('SCORE  ' + String(world.score).padStart(6, '0'), VH_CONFIG.width / 2, 34);
  ctx.shadowBlur = 0;

  // Combo meter under the score.
  if (world.combo >= 2) {
    ctx.font = 'bold 16px "Courier New", monospace';
    ctx.fillStyle = VH_COLORS.shard;
    ctx.fillText('COMBO x' + vhMultiplier(world).toFixed(2) + '  (' + world.combo + ')', VH_CONFIG.width / 2, 66);
    const w = 160 * (world.comboTimer / VH_CONFIG.comboWindow);
    ctx.fillStyle = 'rgba(255,194,51,0.25)';
    ctx.fillRect(VH_CONFIG.width / 2 - 80, 78, 160, 5);
    ctx.fillStyle = VH_COLORS.shard;
    ctx.fillRect(VH_CONFIG.width / 2 - 80, 78, Math.max(0, w), 5);
  }

  // Lives, top-left corner.
  ctx.textAlign = 'left';
  ctx.font = 'bold 18px "Courier New", monospace';
  ctx.fillStyle = VH_COLORS.text;
  ctx.fillText('LIVES', 24, 30);
  for (let i = 0; i < world.lives; i++) {
    const x = 108 + i * 30;
    ctx.save();
    ctx.translate(x, 30);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = VH_COLORS.ship;
    ctx.shadowColor = VH_COLORS.ship;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-7, -7);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  if (world.shieldTimer > 0) {
    ctx.fillStyle = VH_COLORS.shield;
    ctx.font = 'bold 14px "Courier New", monospace';
    ctx.fillText('SHIELD ' + Math.ceil(world.shieldTimer) + 's', 24, 58);
  }
  if (world.magnetTimer > 0) {
    ctx.fillStyle = VH_COLORS.magnet;
    ctx.font = 'bold 14px "Courier New", monospace';
    ctx.fillText('MAGNET ' + Math.ceil(world.magnetTimer) + 's', 24, 78);
  }
  if (world.overchargeTimer > 0) {
    ctx.fillStyle = VH_COLORS.overcharge;
    ctx.font = 'bold 14px "Courier New", monospace';
    ctx.fillText('OVERCHARGE ' + Math.ceil(world.overchargeTimer) + 's', 24, 98);
  }

  // Wave, top-right corner.
  ctx.textAlign = 'right';
  ctx.font = 'bold 26px "Courier New", monospace';
  ctx.fillStyle = VH_COLORS.text;
  ctx.shadowColor = VH_COLORS.asteroidRim;
  ctx.shadowBlur = 10;
  ctx.fillText('WAVE ' + String(Math.max(world.wave, 1)).padStart(2, '0'), VH_CONFIG.width - 24, 32);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 14px "Courier New", monospace';
  ctx.fillStyle = VH_COLORS.dim;
  ctx.fillText('ROCKS ' + world.asteroids.length + '   MINES ' + world.mines.length, VH_CONFIG.width - 24, 60);
}

function vhRender(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    // Deterministic shake offset (a function of world time) so staged
    // screenshots render byte-identical every run.
    ctx.translate(
      Math.sin(world.time * 47.3) * world.shake * 0.4,
      Math.cos(world.time * 39.7) * world.shake * 0.4
    );
  }
  vhDrawBackground(ctx, world);
  if (world.state === 'title') {
    for (const shard of world.shards) vhDrawShard(ctx, shard);
    for (const rock of world.asteroids) vhDrawAsteroid(ctx, rock);
    vhDrawTitle(ctx, world);
  } else {
    for (const shard of world.shards) vhDrawShard(ctx, shard);
    for (const p of world.powerups) vhDrawPowerup(ctx, p);
    for (const rock of world.asteroids) vhDrawAsteroid(ctx, rock);
    for (const mine of world.mines) vhDrawMine(ctx, mine);
    vhDrawShots(ctx, world);
    vhDrawShip(ctx, world);
    vhDrawParticles(ctx, world);
    vhDrawTexts(ctx, world);
    vhDrawHud(ctx, world);
    vhDrawWaveBanner(ctx, world);
    if (world.state === 'paused') vhDrawPause(ctx, world);
    if (world.state === 'gameover') vhDrawGameOver(ctx, world);
  }
  ctx.restore();
  if (world.flash > 0) {
    ctx.fillStyle = 'rgba(255, 59, 78, ' + (world.flash * 0.9).toFixed(3) + ')';
    ctx.fillRect(0, 0, VH_CONFIG.width, VH_CONFIG.height);
  }
}
