/* screens.js: the full-screen overlays — the wave banner, the title
   screen, the pause screen and the game-over screen. The in-field
   drawing (background, entities, HUD) stays in render.js; this file
   owns the moments when the game stops to talk to the player. */

function vhDrawWaveBanner(ctx, world) {
  if (world.waveBanner <= 0) return;
  const a = Math.min(1, world.waveBanner);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.font = 'bold 54px "Courier New", monospace';
  ctx.fillStyle = VH_COLORS.text;
  ctx.shadowColor = VH_COLORS.asteroidRim;
  ctx.shadowBlur = 26;
  ctx.fillText(world.waveBannerText, VH_CONFIG.width / 2, VH_CONFIG.height / 2 - 120);
  ctx.font = 'bold 18px "Courier New", monospace';
  ctx.shadowBlur = 8;
  ctx.fillStyle = VH_COLORS.shard;
  ctx.fillText('CLEAR THE FIELD — CHAIN SHARDS FOR COMBO', VH_CONFIG.width / 2, VH_CONFIG.height / 2 - 78);
  ctx.restore();
}

function vhDrawTitle(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = VH_COLORS.text;
  ctx.shadowColor = VH_COLORS.ship;
  ctx.shadowBlur = 30;
  ctx.font = 'bold 92px "Courier New", monospace';
  ctx.fillText('VOIDHARVEST', VH_CONFIG.width / 2, 210);
  ctx.shadowColor = VH_COLORS.asteroidRim;
  ctx.shadowBlur = 22;
  ctx.font = 'bold 30px "Courier New", monospace';
  ctx.fillStyle = VH_COLORS.shard;
  ctx.fillText('— NEON SALVAGE RUN —', VH_CONFIG.width / 2, 268);
  ctx.shadowBlur = 0;

  ctx.font = '18px "Courier New", monospace';
  ctx.fillStyle = VH_COLORS.text;
  const lines = [
    'Pilot your salvage skiff through the derelict field.',
    'Harvest energy shards in chains to grow your COMBO multiplier.',
    'Blast asteroids, pop mines from a safe distance — a near miss pays extra.',
    'Grab S shield, M magnet, O overcharge. Three hulls. No second chances.',
  ];
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], VH_CONFIG.width / 2, 330 + i * 30);
  }

  const blink = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.font = 'bold 26px "Courier New", monospace';
  ctx.fillStyle = VH_COLORS.ship;
  ctx.shadowColor = VH_COLORS.ship;
  ctx.shadowBlur = 16;
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VH_CONFIG.width / 2, 520);
  ctx.restore();

  ctx.font = '15px "Courier New", monospace';
  ctx.fillStyle = VH_COLORS.dim;
  ctx.textAlign = 'center';
  ctx.fillText('WASD / ARROWS fly    MOUSE aim    SPACE / CLICK fire    P pause    R restart    M mute', VH_CONFIG.width / 2, 600);
  ctx.fillText('BEST COMBO x' + (1 + Math.min(world.bestCombo, 20) * VH_CONFIG.comboStep).toFixed(2) + '    ·    HIGH SCORE ' + String(world.score).padStart(6, '0'), VH_CONFIG.width / 2, 632);
}

function vhDrawPause(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 4, 16, 0.72)';
  ctx.fillRect(0, 0, VH_CONFIG.width, VH_CONFIG.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = VH_COLORS.text;
  ctx.shadowColor = VH_COLORS.ship;
  ctx.shadowBlur = 24;
  ctx.font = 'bold 64px "Courier New", monospace';
  ctx.fillText('PAUSED', VH_CONFIG.width / 2, VH_CONFIG.height / 2 - 20);
  ctx.shadowBlur = 0;
  ctx.font = '20px "Courier New", monospace';
  ctx.fillStyle = VH_COLORS.dim;
  ctx.fillText('P to resume    ·    R to restart from wave 1', VH_CONFIG.width / 2, VH_CONFIG.height / 2 + 36);
  ctx.restore();
}

function vhDrawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 2, 8, 0.78)';
  ctx.fillRect(0, 0, VH_CONFIG.width, VH_CONFIG.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = VH_COLORS.danger;
  ctx.shadowColor = VH_COLORS.danger;
  ctx.shadowBlur = 30;
  ctx.font = 'bold 76px "Courier New", monospace';
  ctx.fillText('GAME OVER', VH_CONFIG.width / 2, 220);
  ctx.shadowBlur = 0;

  ctx.fillStyle = VH_COLORS.text;
  ctx.font = 'bold 22px "Courier New", monospace';
  ctx.fillText('THE FIELD CLAIMS ANOTHER SKIFF', VH_CONFIG.width / 2, 278);

  ctx.font = 'bold 44px "Courier New", monospace';
  ctx.fillStyle = VH_COLORS.gold;
  ctx.shadowColor = VH_COLORS.gold;
  ctx.shadowBlur = 18;
  ctx.fillText('FINAL SCORE  ' + String(world.finalScore).padStart(6, '0'), VH_CONFIG.width / 2, 360);
  ctx.shadowBlur = 0;

  ctx.font = '20px "Courier New", monospace';
  ctx.fillStyle = VH_COLORS.text;
  ctx.fillText('WAVE REACHED  ' + String(world.wave).padStart(2, '0') + '      BEST COMBO x' + (1 + Math.min(world.bestCombo, 20) * VH_CONFIG.comboStep).toFixed(2), VH_CONFIG.width / 2, 420);
  const acc = world.stats.shotsFired > 0 ? Math.round((world.stats.shotsHit / world.stats.shotsFired) * 100) : 0;
  ctx.fillStyle = VH_COLORS.dim;
  ctx.fillText('SHARDS ' + world.stats.shards + '   ·   ROCKS BLASTED ' + world.stats.blasted + '   ·   NEAR MISSES ' + world.stats.nearMisses + '   ·   ACCURACY ' + acc + '%', VH_CONFIG.width / 2, 458);

  const blink = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.font = 'bold 24px "Courier New", monospace';
  ctx.fillStyle = VH_COLORS.ship;
  ctx.shadowColor = VH_COLORS.ship;
  ctx.shadowBlur = 14;
  ctx.fillText('PRESS R TO FLY AGAIN', VH_CONFIG.width / 2, 540);
  ctx.restore();
}
