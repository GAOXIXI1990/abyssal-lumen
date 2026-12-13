// Real-browser play test + screenshot capture (puppeteer-core + Chrome):
//   PUPPETEER_CORE=<path> CHROME=<path> GAME_URL=http://localhost:18088 \
//     node tests/browser-play.mjs [--shots]
// Drives the actual page with keyboard/mouse: title -> cast -> sink ->
// (staged bite via the game's own state) -> strike -> reel battle ->
// shop purchase, asserting state moves and no page errors occur.
// --shots writes the four staged scenes into screenshots/ as JPEGs.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const puppeteer = require(process.env.PUPPETEER_CORE || "puppeteer-core");
const base = process.env.GAME_URL || "http://localhost:18088";
const here = dirname(fileURLToPath(import.meta.url));
const takeShots = process.argv.includes("--shots");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function assert(cond, label, extra) {
  if (!cond) throw new Error(`assert failed: ${label} ${JSON.stringify(extra)}`);
  console.log("ok -", label);
}

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME, headless: "new",
  args: ["--no-sandbox", "--disable-gpu"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1360, height: 860 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
const state = () => page.evaluate(() => {
  const g = window.__abyssalLumen;
  return { phase: g.phase, coins: g.coins, caught: g.caught, casts: g.casts,
    hookDepth: g.hook.depth, levels: { ...g.levels },
    battle: g.battle ? { progress: g.battle.progress, tension: g.battle.tension } : null };
});

await page.goto(`${base}/?seed=7`, { waitUntil: "networkidle0" });
await sleep(400);
assert((await state()).phase === "title", "title screen loads");

// Start the night, charge and release a cast.
await page.keyboard.press("Enter"); await sleep(200);
assert((await state()).phase === "aim", "night starts in aim");
await page.keyboard.down(" "); await sleep(650); await page.keyboard.up(" ");
await sleep(300);
let s = await state();
assert((s.phase === "sink" || s.phase === "bite") && s.casts === 1, "cast released, lure in the water", s);
if (s.phase === "sink") {
  await page.keyboard.down("s"); await sleep(1600); await page.keyboard.up("s");
  s = await state();
  if (s.phase === "sink") assert(s.hookDepth > 60, "lure dives with S", s);
}
if ((await state()).phase === "sink") {
  // Place the lure on a creature (game's own coordinates) and let it bite.
  await page.evaluate(() => {
    const g = window.__abyssalLumen;
    const c = g.creatures[0];
    g.hook.x = c.x; g.hook.y = c.y;
  });
  await sleep(500);
}
s = await state();
assert(s.phase === "bite", "creature bites", s);
await page.keyboard.press(" "); await sleep(250);
s = await state();
assert(s.phase === "battle" && s.battle, "strike hooks the fish", s);

// Reel in pulses, easing when tension climbs, until it resolves.
for (let i = 0; i < 90; i++) {
  s = await state();
  if (s.phase !== "battle") break;
  if (s.battle.tension < 62) { await page.keyboard.down(" "); await sleep(420); await page.keyboard.up(" "); }
  else await sleep(420);
}
s = await state();
assert(s.phase === "aim" && (s.caught === 1 || s.casts === 1), "battle resolves (catch or snap)", s);
console.log("   battle outcome:", JSON.stringify(s));

// Shop purchase with number key.
await page.evaluate(() => { window.__abyssalLumen.coins = 200; });
await page.keyboard.press("3"); await sleep(200);
s = await state();
assert(s.levels.lantern === 1 && s.coins === 176, "shop: lantern bought for 24c", s);

// Pause toggles.
await page.keyboard.press("p"); await sleep(120);
assert(await page.evaluate(() => window.__abyssalLumen.paused), "pause on");
await page.keyboard.press("p");

if (takeShots) {
  const dir = join(here, "..", "screenshots");
  mkdirSync(dir, { recursive: true });
  const scenes = [
    ["1-cover.jpg", "cover"], ["2-surge.jpg", "battle"],
    ["3-shop.jpg", "shop"], ["4-trench.jpg", "log"],
  ];
  for (const [name, shot] of scenes) {
    await page.goto(`${base}/?shot=${shot}&seed=7`, { waitUntil: "networkidle0" });
    await sleep(700);
    const el = await page.$("#game");
    await el.screenshot({ path: join(dir, name), type: "jpeg", quality: 86 });
    console.log("shot -", name);
  }
}

assert(errors.length === 0, "no page errors", errors);
await browser.close();
console.log("browser play test passed");
