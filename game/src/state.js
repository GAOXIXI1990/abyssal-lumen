// Abyssal Lumen — pure game logic (no DOM), so tests can play whole nights.
// Phases: title -> aim (charge cast) -> sink (steer the lure down)
//         -> bite (strike!) -> battle (reel vs tension) -> aim ...
//         -> dawn (night over, log tallied)

import { SPECIES, RARITY_WEIGHT, UPGRADES, upgradeCost, zoneAtDepth, NIGHT_SECONDS, NIGHT_QUOTA } from "./data.js";

export const WORLD = { w: 940, surfaceY: 118, floorY: 692, maxDepth: 640 };

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function depthAtY(y) {
  const t = Math.max(0, Math.min(1, (y - WORLD.surfaceY) / (WORLD.floorY - WORLD.surfaceY)));
  return Math.round(t * WORLD.maxDepth);
}
export function yAtDepth(d) {
  return WORLD.surfaceY + (Math.max(0, Math.min(WORLD.maxDepth, d)) / WORLD.maxDepth) * (WORLD.floorY - WORLD.surfaceY);
}

export function createGame(seed = 1) {
  const rng = mulberry32(seed * 2654435761);
  const g = {
    seed, rng, phase: "title", time: 0, nightLeft: NIGHT_SECONDS, quota: NIGHT_QUOTA,
    coins: 18, earned: 0, casts: 0, caught: 0, snapped: 0, escaped: 0,
    levels: { rod: 0, line: 0, lantern: 0, bait: 0 },
    collection: {}, log: [], toast: null, toastT: 0,
    charge: 0, charging: false,
    hook: { x: 470, y: WORLD.surfaceY, vx: 0, vy: 0, depth: 0 },
    creatures: [], hooked: null, biteT: 0, biteCooldown: 0,
    battle: null, message: "Hold SPACE or mouse to charge your cast",
    dawn: null,
  };
  for (const s of SPECIES) g.collection[s.id] = 0;
  spawnField(g, 19);
  return g;
}

function pickSpecies(g, depth) {
  const zone = zoneAtDepth(depth);
  const zoneIdx = Math.min(3, Math.floor(depth / 170));
  let pool = SPECIES.filter((s) => s.zone <= zoneIdx + (g.levels.bait >= 3 ? 1 : 0));
  if (!pool.length) pool = SPECIES.slice(0, 3);
  const weighted = pool.map((s) => {
    let w = RARITY_WEIGHT[s.rarity];
    if (s.zone === zoneIdx) w *= 2.2;                       // locals are likeliest
    if (s.rarity !== "common") w *= 1 + g.levels.bait * 0.55; // star bait draws rarities
    if (s.zone > zoneIdx) w *= 0.35;
    return [s, w];
  });
  let total = weighted.reduce((a, [, w]) => a + w, 0);
  let r = g.rng() * total;
  for (const [s, w] of weighted) { r -= w; if (r <= 0) return s; }
  return weighted[weighted.length - 1][0];
}

export function spawnCreature(g, nearDepth = null) {
  const depth = nearDepth ?? (20 + g.rng() * 600);
  const sp = pickSpecies(g, depth);
  const zoneDepth = [35, 130, 285, 510][sp.zone] + (g.rng() - 0.5) * 90;
  const c = {
    id: Math.floor(g.rng() * 1e9), species: sp,
    x: 60 + g.rng() * (WORLD.w - 120), y: yAtDepth(Math.max(12, zoneDepth)),
    dir: g.rng() < 0.5 ? -1 : 1, speed: 14 + g.rng() * 26,
    phase: g.rng() * Math.PI * 2, state: "swim", lureT: 0,
  };
  c.depth = depthAtY(c.y);
  return c;
}

export function spawnField(g, n) {
  g.creatures = [];
  for (let i = 0; i < n; i++) g.creatures.push(spawnCreature(g));
  // Guarantee the deep is populated and tempting from cast one.
  g.creatures.push(spawnCreature(g, 520), spawnCreature(g, 300));
}

export function startNight(g) {
  if (g.phase !== "title" && g.phase !== "dawn") return false;
  const fresh = createGame(g.seed + (g.phase === "dawn" ? 1 : 0));
  Object.assign(g, fresh, { phase: "aim" });
  g.message = "Hold SPACE / mouse to charge — release to cast into the glow";
  return true;
}

export function beginCharge(g) {
  if (g.phase !== "aim") return false;
  g.charging = true; g.charge = 0; return true;
}

export function releaseCast(g) {
  if (g.phase !== "aim" || !g.charging) return false;
  g.charging = false; g.casts++;
  const power = 0.35 + g.charge * 0.65;
  g.hook = { x: 300 + power * 430, y: WORLD.surfaceY + 6, vx: 0, vy: 26, depth: 0 };
  g.phase = "sink";
  g.message = "Steer with A/D or mouse · S dives faster · SPACE strikes a bite";
  return true;
}

// The lure sinks; lantern light pulls curious creatures toward it.
export function updateSink(g, dt, input = {}) {
  const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  g.hook.vx += steer * 320 * dt;
  if (typeof input.mouseX === "number") g.hook.vx += (input.mouseX - g.hook.x) * 2.4 * dt;
  g.hook.vx *= Math.pow(0.12, dt);
  g.hook.x = Math.max(36, Math.min(WORLD.w - 36, g.hook.x + g.hook.vx * dt));
  const sinkSpeed = input.down ? 142 : 64;
  g.hook.y = Math.min(WORLD.floorY - 14, g.hook.y + sinkSpeed * dt);
  g.hook.depth = depthAtY(g.hook.y);

  const lureR = 74 + g.levels.lantern * 30;
  for (const c of g.creatures) {
    const dx = g.hook.x - c.x, dy = g.hook.y - c.y, d = Math.hypot(dx, dy);
    if (d < lureR && c.state === "swim") {
      c.state = "curious";
      c.x += (dx / (d || 1)) * (30 + g.levels.lantern * 9) * dt;
      c.y += (dy / (d || 1)) * 26 * dt;
      c.dir = dx >= 0 ? 1 : -1;
    } else if (c.state === "curious" && d >= lureR * 1.5) c.state = "swim";
    if (d < 30 && g.phase === "sink" && g.biteCooldown <= 0) {
      g.phase = "bite"; g.hooked = c; g.biteT = 0.85;
      c.state = "biting"; g.message = `BITE! ${c.species.name} — STRIKE with SPACE / click!`;
      return "bite";
    }
  }
  if (g.hook.y >= WORLD.floorY - 15) { g.message = "The lure rests on the trench floor — reel in (R) or wait for a bite"; }
  return null;
}

export function strike(g) {
  if (g.phase !== "bite" || !g.hooked) return false;
  const sp = g.hooked.species;
  g.phase = "battle";
  g.battle = {
    progress: 6, tension: 22, surgeT: 1.2 + g.rng() * 1.6, surging: 0,
    snapAt: 100 + g.levels.line * 14, strength: sp.strength, name: sp.name,
  };
  g.message = `Hooked ${sp.name}! HOLD to reel, RELEASE when it surges`;
  return true;
}

// Reel battle: holding gains line but loads tension; surges multiply the
// load. Tension past snapAt breaks the line; progress 100 lands the catch.
export function updateBattle(g, dt, reeling) {
  const b = g.battle; if (!b) return null;
  b.surgeT -= dt;
  if (b.surgeT <= 0 && b.surging <= 0) { b.surging = 0.9 + g.rng() * 0.7; b.surgeT = 2.2 + g.rng() * 2.4 / Math.max(0.4, g.hooked.species.surge); }
  if (b.surging > 0) b.surging -= dt;
  const surgeMul = b.surging > 0 ? 1 + g.hooked.species.surge * 1.5 : 1;
  if (reeling) {
    b.progress += (16.5 + g.levels.rod * 3.4) * dt / Math.sqrt(b.strength);
    b.tension += (17 * b.strength * surgeMul - g.levels.rod * 2.2) * dt;
  } else {
    b.progress -= 3.4 * b.strength * dt;
    b.tension -= 34 * dt;
  }
  b.tension = Math.max(0, b.tension);
  b.progress = Math.max(0, Math.min(100, b.progress));
  // The fish is dragged toward the boat as progress rises.
  const c = g.hooked;
  c.x += (330 - c.x) * dt * (0.25 + b.progress / 160);
  c.y += (WORLD.surfaceY + 46 - c.y) * dt * (b.progress / 130);
  if (b.tension >= b.snapAt) return resolveSnap(g);
  if (b.progress >= 100) return resolveCatch(g);
  if (b.progress <= 0 && !reeling && b.tension <= 0) return resolveEscape(g);
  return null;
}

function endCast(g) {
  g.battle = null; g.hooked = null; g.phase = "aim"; g.charge = 0;
  g.hook = { x: 470, y: WORLD.surfaceY, vx: 0, vy: 0, depth: 0 };
  g.creatures = g.creatures.filter((c) => c.state !== "gone");
  while (g.creatures.length < 20) g.creatures.push(spawnCreature(g));
}

export function resolveCatch(g) {
  const sp = g.hooked.species;
  const first = g.collection[sp.id] === 0;
  g.collection[sp.id]++; g.caught++; g.coins += sp.value; g.earned += sp.value;
  g.log.unshift({ name: sp.name, value: sp.value, rarity: sp.rarity, depth: depthAtY(g.hooked.y), first });
  g.log = g.log.slice(0, 7);
  g.toast = `${first ? "NEW SPECIES! " : "Caught "}${sp.name}  +${sp.value} coins`;
  g.toastT = 3.2; g.hooked.state = "gone";
  g.message = `${sp.name} in the log (+${sp.value}). Spend coins in the shop, cast again!`;
  endCast(g); return "caught";
}

export function resolveSnap(g) {
  g.snapped++; g.toast = `LINE SNAPPED — the ${g.hooked.species.name} took your lure`;
  g.toastT = 3.2; g.hooked.state = "swim"; g.hooked.y += 60;
  g.message = "Snapped! Ease off during surges, or buy Braided Line.";
  endCast(g); return "snapped";
}

export function resolveEscape(g) {
  g.escaped++; g.toast = `It slipped the hook…`;
  g.toastT = 2.4; g.hooked.state = "swim";
  g.message = "It slipped away. Keep some pressure on the line.";
  endCast(g); return "escaped";
}

export function reelInEmpty(g) {
  if (g.phase !== "sink") return false;
  g.message = "Reeled in empty. Charge a cast toward deeper glow.";
  endCast(g); return true;
}

export function buyUpgrade(g, id) {
  const def = UPGRADES.find((u) => u.id === id);
  if (!def) return { ok: false, why: "unknown" };
  const level = g.levels[id], cost = upgradeCost(def, level);
  if (cost === null) return { ok: false, why: "maxed" };
  if (g.coins < cost) return { ok: false, why: "coins", cost };
  g.coins -= cost; g.levels[id]++;
  g.toast = `${def.name} Lv${g.levels[id]} — ${def.blurb}`; g.toastT = 2.6;
  return { ok: true, cost, level: g.levels[id] };
}

export function discoveredCount(g) {
  return SPECIES.filter((s) => g.collection[s.id] > 0).length;
}

export function updateGame(g, dt, input = {}) {
  g.time += dt;
  if (g.toastT > 0) g.toastT -= dt;
  // Ambient swimming always, so the deep never looks frozen.
  for (const c of g.creatures) {
    if (c.state === "swim") {
      c.x += c.dir * c.speed * dt;
      c.y += Math.sin(g.time * 1.4 + c.phase) * 7 * dt;
      if (c.x < 46) c.dir = 1; if (c.x > WORLD.w - 46) c.dir = -1;
      c.depth = depthAtY(c.y);
    }
  }
  if (g.phase === "aim" && g.charging) g.charge = Math.min(1, g.charge + dt * 0.85);
  if (g.phase === "sink") updateSink(g, dt, input);
  if (g.biteCooldown > 0) g.biteCooldown -= dt;
  if (g.phase === "bite") {
    g.biteT -= dt;
    if (g.biteT <= 0) {
      g.escaped++; g.hooked.state = "swim";
      g.hooked.x += g.hooked.dir * 130; g.hooked.y += 46; // it darts off, wary now
      g.hooked = null; g.phase = "sink"; g.biteCooldown = 1.6;
      g.message = "Too slow — it spat the lure. Steer back into the glow.";
    }
  }
  if (g.phase === "battle") updateBattle(g, dt, !!input.reeling);
  if (["aim", "sink", "bite", "battle"].includes(g.phase)) {
    g.nightLeft -= dt;
    if (g.nightLeft <= 0) {
      g.nightLeft = 0; g.phase = "dawn";
      g.dawn = { earned: g.earned, quota: g.quota, met: g.earned >= g.quota, caught: g.caught, species: discoveredCount(g), snapped: g.snapped };
      g.message = g.dawn.met ? "Quota met — the harbour pays double respect." : "Dawn. The log is short of quota — deeper water, richer glow.";
    }
  }
  return g;
}
