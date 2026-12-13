// Abyssal Lumen — input, main loop and staged screenshot scenes.
import { createGame, startNight, beginCharge, releaseCast, strike, reelInEmpty, buyUpgrade, updateGame, yAtDepth } from "./state.js";
import { drawGame, VIEW, SHOP_ROWS } from "./render.js";
import { SPECIES } from "./data.js";
import { ensureAudio, sfx } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 7);
const g = createGame(seed);
g.paused = false;
window.__abyssalLumen = g;

const keys = new Set();
let mouseX = null, mouseDown = false, creakT = 0;

function pressAction() {
  ensureAudio();
  if (g.phase === "title" || g.phase === "dawn") { startNight(g); sfx.splash(); return; }
  if (g.phase === "aim") beginCharge(g);
  else if (g.phase === "bite") { if (strike(g)) sfx.strike(); }
}
function releaseAction() {
  if (g.phase === "aim" && g.charging) { if (releaseCast(g)) { sfx.cast(); setTimeout(() => sfx.splash(), 260); } }
}
function buy(id) {
  ensureAudio();
  const r = buyUpgrade(g, id);
  if (r.ok) sfx.buy(); else sfx.denied();
  return r;
}

addEventListener("keydown", (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === " ") { e.preventDefault(); pressAction(); }
  if (k === "enter" && (g.phase === "title" || g.phase === "dawn")) pressAction();
  if (k === "r") reelInEmpty(g);
  if (k === "p") g.paused = !g.paused;
  const shopKeys = { 1: "rod", 2: "line", 3: "lantern", 4: "bait" };
  if (shopKeys[k]) buy(shopKeys[k]);
});
addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase(); keys.delete(k);
  if (k === " ") releaseAction();
});
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * VIEW.w / r.width, y: (e.clientY - r.top) * VIEW.h / r.height };
}
canvas.addEventListener("pointerdown", (e) => {
  const p = canvasPos(e); mouseDown = true; mouseX = p.x;
  const row = SHOP_ROWS.find((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
  if (row && g.phase !== "title") { buy(row.id); return; }
  pressAction();
});
addEventListener("pointerup", () => { mouseDown = false; releaseAction(); });
canvas.addEventListener("pointermove", (e) => { mouseX = canvasPos(e).x; });

// ---- staged scenes for screenshots (?shot=cover|battle|shop|log) ----
// Real game state, arranged mid-action: a hooked angler under tension,
// a part-filled collection, coins to spend, entries already in the log.
function stage(shot) {
  startNight(g);
  g.time = 42; g.nightLeft = 132; g.coins = 96; g.earned = 148; g.caught = 6; g.casts = 9; g.snapped = 1;
  g.levels = { rod: 2, line: 1, lantern: 2, bait: 1 };
  for (const id of ["ember-minnow", "glass-sardine", "lantern-jelly", "moon-krill-swarm", "violet-hatchetfish", "ribbon-eel"]) g.collection[id] = id === "ember-minnow" ? 3 : 1;
  g.log = [
    { name: "Ribbon Eel", value: 38, rarity: "rare", depth: 164, first: true },
    { name: "Violet Hatchet", value: 22, rarity: "uncommon", depth: 128, first: true },
    { name: "Lantern Jelly", value: 14, rarity: "uncommon", depth: 52, first: false },
  ];
  // Spread the ambient field through every depth band for the staged frame.
  const spots = [[120, 40], [760, 55], [860, 120], [180, 150], [700, 205], [110, 255], [830, 330], [240, 380], [760, 455], [150, 500], [520, 545], [860, 580], [330, 600], [640, 150], [430, 470]];
  g.creatures.forEach((c, i) => { if (spots[i]) { c.x = spots[i][0]; c.y = yAtDepth(spots[i][1]); c.dir = i % 2 ? -1 : 1; } });
  const angler = g.creatures.find((c) => c.species.id === "gloom-angler") || g.creatures[0];
  angler.species = SPECIES.find((s) => s.id === "gloom-angler");
  angler.x = 618; angler.y = yAtDepth(292); angler.dir = -1; angler.state = "biting";
  g.hooked = angler; g.phase = "battle";
  g.battle = { progress: 57, tension: 68, surgeT: 9, surging: shot === "battle" ? 0.8 : 0, snapAt: 114, strength: 1.55, name: "Gloom Angler" };
  g.hook = { x: angler.x, y: angler.y, vx: 0, vy: 0, depth: 292 };
  g.message = "Hooked Gloom Angler at 292m! HOLD to reel, RELEASE when it surges";
  g.toast = "NEW SPECIES! Ribbon Eel  +38 coins"; g.toastT = 9;
  if (shot === "shop") { g.coins = 164; g.message = "Spend the night's earnings: rod, line, lantern, star bait (1–4)"; }
  if (shot === "log") {
    g.phase = "sink"; g.battle = null; g.hooked = null;
    g.hook = { x: 560, y: yAtDepth(430), vx: 0, vy: 0, depth: 430 };
    g.message = "Steer the lure into the trench glow — rarities worth 100c+ live below 380m";
    g.toast = "Caught Violet Hatchet  +22 coins"; g.toastT = 9;
  }
  if (shot === "title") { const fresh = createGame(seed); Object.assign(g, fresh); g.time = 42; }
}
const shot = params.get("shot");
if (shot) stage(shot);

let last = performance.now(), prevPhase = g.phase, prevCaught = g.caught, prevSnapped = g.snapped;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!g.paused && !shot) {
    updateGame(g, dt, {
      left: keys.has("a") || keys.has("arrowleft"), right: keys.has("d") || keys.has("arrowright"),
      down: keys.has("s") || keys.has("arrowdown"),
      mouseX: mouseX !== null && mouseX < VIEW.panelX ? mouseX : null,
      reeling: keys.has(" ") || mouseDown,
    });
    if (g.phase === "bite" && prevPhase !== "bite") sfx.bite();
    if (g.caught > prevCaught) { sfx.catchFanfare(g.log[0] && g.log[0].value >= 58); sfx.coin(); }
    if (g.snapped > prevSnapped) sfx.snap();
    if (g.phase === "dawn" && prevPhase !== "dawn") sfx.dawn(g.dawn && g.dawn.met);
    if (g.phase === "battle" && (keys.has(" ") || mouseDown)) { creakT -= dt; if (creakT <= 0) { sfx.creak(g.battle.tension); creakT = 0.16; } }
    prevPhase = g.phase; prevCaught = g.caught; prevSnapped = g.snapped;
  } else if (shot) {
    g.time += dt; // gentle idle motion in staged scenes
  }
  drawGame(ctx, g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
