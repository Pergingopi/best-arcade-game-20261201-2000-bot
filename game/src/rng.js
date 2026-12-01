/* rng.js: a tiny seeded generator (mulberry32) plus the small helpers the
   spawners use. Live play seeds from the clock; screenshot staging seeds
   from VH_CONFIG.shotSeeds so a staged scene is identical every run. */

function vhMulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function vhRandomRange(rng, min, max) {
  return min + rng() * (max - min);
}

function vhRandomInt(rng, min, max) {
  return Math.floor(vhRandomRange(rng, min, max + 1));
}

function vhPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

function vhChance(rng, probability) {
  return rng() < probability;
}

function vhAngleTo(x1, y1, x2, y2) {
  return Math.atan2(y2 - y1, x2 - x1);
}

function vhDistance(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

function vhClamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}
