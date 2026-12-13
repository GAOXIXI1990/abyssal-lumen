// Headless logic tests: node tests/logic.test.mjs
// Plays real nights through state.js — no DOM, no mocks of the game itself.
import assert from "node:assert/strict";
import { createGame, startNight, beginCharge, releaseCast, strike, buyUpgrade, updateGame, updateBattle, discoveredCount, depthAtY, yAtDepth } from "../game/src/state.js";
import { SPECIES, UPGRADES, upgradeCost, zoneAtDepth } from "../game/src/data.js";

let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log("ok -", name); };
const step = (g, seconds, input = {}) => { for (let t = 0; t < seconds; t += 1 / 60) updateGame(g, 1 / 60, input); };

function castAndSinkToBite(g) {
  assert.equal(g.phase, "aim");
  beginCharge(g); step(g, 0.7); releaseCast(g);
  assert.equal(g.phase, "sink");
  // Steer the lure onto the nearest creature until it bites.
  for (let i = 0; i < 60 * 40 && g.phase === "sink"; i++) {
    const target = g.creatures.reduce((a, c) => (Math.hypot(c.x - g.hook.x, c.y - g.hook.y) < Math.hypot(a.x - g.hook.x, a.y - g.hook.y) ? c : a));
    g.hook.x += Math.sign(target.x - g.hook.x) * Math.min(9, Math.abs(target.x - g.hook.x));
    if (g.hook.y < target.y - 4) g.hook.y += 3; else if (g.hook.y > target.y + 4) g.hook.y -= 1;
    updateGame(g, 1 / 60, {});
  }
  assert.equal(g.phase, "bite", "a creature bites the lure");
}

check("depth mapping and zones agree", () => {
  assert.equal(depthAtY(yAtDepth(300)), 300);
  assert.equal(zoneAtDepth(10).id, "twilight");
  assert.equal(zoneAtDepth(500).id, "trench");
  assert.equal(SPECIES.length, 12);
  assert.ok(SPECIES.every((s) => s.value > 0 && s.strength > 0));
});

check("a full catch: charge, cast, bite, strike, reel with easing", () => {
  const g = createGame(11); startNight(g);
  castAndSinkToBite(g);
  assert.ok(strike(g)); assert.equal(g.phase, "battle");
  const coinsBefore = g.coins;
  for (let i = 0; i < 60 * 90 && g.phase === "battle"; i++) {
    const b = g.battle;
    const reeling = b.surging <= 0 && b.tension < b.snapAt * 0.72;
    updateGame(g, 1 / 60, { reeling });
  }
  assert.equal(g.phase, "aim", "battle resolves back to aim");
  assert.equal(g.caught, 1);
  assert.ok(g.coins > coinsBefore && g.earned > 0);
  assert.equal(g.log.length, 1);
  assert.equal(discoveredCount(g), 1);
});

check("holding through everything snaps the line", () => {
  const g = createGame(23); startNight(g);
  castAndSinkToBite(g); strike(g);
  g.battle.strength = 2.5; g.hooked.species = { ...g.hooked.species, surge: 1.35 };
  for (let i = 0; i < 60 * 60 && g.phase === "battle"; i++) updateGame(g, 1 / 60, { reeling: true });
  assert.equal(g.snapped, 1);
  assert.equal(g.caught, 0);
  assert.equal(g.phase, "aim");
});

check("never reeling lets it slip away; slow strike misses the bite", () => {
  const g = createGame(31); startNight(g);
  castAndSinkToBite(g);
  step(g, 1.2); // bite window expires
  assert.equal(g.phase, "sink");
  assert.equal(g.escaped, 1);
});

check("shop: costs rise, coins gate purchases, max level refuses", () => {
  const g = createGame(5); startNight(g);
  assert.equal(buyUpgrade(g, "rod").ok, false, "18 coins cannot afford a 30c rod");
  g.coins = 5000;
  const first = buyUpgrade(g, "rod"); assert.ok(first.ok);
  const second = buyUpgrade(g, "rod"); assert.ok(second.cost > first.cost);
  for (let i = 0; i < 3; i++) buyUpgrade(g, "rod");
  assert.equal(g.levels.rod, 5);
  assert.equal(buyUpgrade(g, "rod").why, "maxed");
  assert.equal(upgradeCost(UPGRADES[0], 5), null);
});

check("upgrades change the battle: braided line raises the snap mark", () => {
  const g = createGame(41); startNight(g); g.coins = 999;
  buyUpgrade(g, "line"); buyUpgrade(g, "line");
  castAndSinkToBite(g); strike(g);
  assert.equal(g.battle.snapAt, 128);
});

check("dawn ends the night and tallies quota, catch and collection", () => {
  const g = createGame(7); startNight(g);
  g.earned = 300; g.caught = 9; g.collection["ember-minnow"] = 2; g.nightLeft = 0.05;
  step(g, 0.2);
  assert.equal(g.phase, "dawn");
  assert.equal(g.dawn.met, true);
  assert.equal(g.dawn.species, 1);
  assert.ok(startNight(g), "another night can start");
  assert.equal(g.phase, "aim"); assert.equal(g.earned, 0);
});

check("a whole simulated night never breaks its invariants", () => {
  const g = createGame(99); startNight(g);
  for (let i = 0; i < 60 * 230 && g.phase !== "dawn"; i++) {
    if (g.phase === "aim") { beginCharge(g); step(g, 0.5 + (i % 5) * 0.1); releaseCast(g); }
    else if (g.phase === "bite") strike(g);
    else if (g.phase === "battle") updateGame(g, 1 / 60, { reeling: g.battle.surging <= 0 && g.battle.tension < 70 });
    else updateGame(g, 1 / 60, { down: true, mouseX: 200 + (i % 700) });
    assert.ok(g.coins >= 0 && g.nightLeft >= 0);
    if (g.battle) assert.ok(g.battle.progress >= 0 && g.battle.progress <= 100 && g.battle.tension >= 0);
  }
  assert.equal(g.phase, "dawn");
  console.log(`   night result: caught=${g.caught} earned=${g.earned} snapped=${g.snapped} species=${discoveredCount(g)}`);
});

console.log(`\n${passed} logic checks passed`);
