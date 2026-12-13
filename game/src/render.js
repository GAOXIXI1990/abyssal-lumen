// Abyssal Lumen — canvas rendering. One 1280x720 frame holds the whole
// game: boat + line + glowing deep on the left, quota / collection / shop /
// catch log on the right, so a screenshot shows the complete loop at once.
import { SPECIES, UPGRADES, upgradeCost, ZONES } from "./data.js";
import { WORLD, depthAtY, discoveredCount } from "./state.js";

export const VIEW = { w: 1280, h: 720, panelX: 940 };

const stars = Array.from({ length: 90 }, (_, i) => ({
  x: (i * 173) % 940, y: (i * 67) % 104, r: (i % 3) * 0.7 + 0.6, tw: i * 0.7,
}));
const plankton = Array.from({ length: 130 }, (_, i) => ({
  x: (i * 211) % 940, y: 130 + ((i * 149) % 550), r: (i % 4) * 0.6 + 0.8, ph: i * 1.3,
}));

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size, color, align = "left", weight = 700) {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(s, x, y);
}

export function drawCreature(ctx, c, t, scaleMul = 1) {
  const sp = c.species, s = sp.size * 26 * scaleMul, dir = c.dir || 1;
  ctx.save(); ctx.translate(c.x, c.y + Math.sin(t * 2 + c.phase) * 3); ctx.scale(dir, 1);
  ctx.shadowColor = sp.glow; ctx.shadowBlur = 22;
  ctx.fillStyle = sp.hue; ctx.strokeStyle = sp.glow; ctx.lineWidth = 2;
  const wag = Math.sin(t * 6 + c.phase) * 0.18;
  if (sp.shape === "jelly") {
    ctx.beginPath(); ctx.arc(0, 0, s * 0.62, Math.PI, 0); ctx.closePath(); ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1;
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) { ctx.moveTo(i * s * 0.22, 2); ctx.quadraticCurveTo(i * s * 0.22 + wag * 18, s * 0.7, i * s * 0.18, s * 1.15); }
    ctx.stroke();
  } else if (sp.shape === "eel" || sp.shape === "dragon") {
    ctx.beginPath(); ctx.lineWidth = s * 0.34; ctx.lineCap = "round";
    ctx.moveTo(-s * 1.3, Math.sin(t * 5 + c.phase) * 8);
    ctx.quadraticCurveTo(-s * 0.4, -s * 0.5, s * 0.5, 0); ctx.quadraticCurveTo(s * 0.95, s * 0.2, s * 1.15, -s * 0.12);
    ctx.strokeStyle = sp.hue; ctx.stroke(); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(s * 1.05, -s * 0.14, 3.4, 0, 7); ctx.fillStyle = "#fff"; ctx.fill();
    if (sp.shape === "dragon") { ctx.fillStyle = sp.glow; for (let i = 0; i < 5; i++) { ctx.beginPath(); const x = -s + i * s * 0.45; ctx.moveTo(x, -s * 0.22); ctx.lineTo(x + 6, -s * 0.62); ctx.lineTo(x + 12, -s * 0.18); ctx.fill(); } }
  } else if (sp.shape === "squid") {
    ctx.beginPath(); ctx.ellipse(0, -s * 0.25, s * 0.5, s * 0.78, 0, 0, 7); ctx.fill();
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { ctx.moveTo(i * s * 0.16, s * 0.45); ctx.quadraticCurveTo(i * s * 0.3 + wag * 14, s * 0.95, i * s * 0.2, s * 1.3); } ctx.stroke();
    ctx.beginPath(); ctx.arc(s * 0.18, -s * 0.05, 4, 0, 7); ctx.fillStyle = "#06202e"; ctx.fill();
  } else if (sp.shape === "ray") {
    ctx.beginPath(); ctx.moveTo(s * 1.25, 0); ctx.quadraticCurveTo(0, -s * 0.95, -s * 1.15, -s * 0.1);
    ctx.quadraticCurveTo(0, s * 0.75, s * 1.25, 0); ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.moveTo(-s * 1.1, 0); ctx.quadraticCurveTo(-s * 1.8, wag * 30, -s * 2.1, s * 0.4); ctx.stroke();
  } else if (sp.shape === "shrimp") {
    ctx.beginPath(); ctx.lineWidth = s * 0.3; ctx.lineCap = "round"; ctx.strokeStyle = sp.hue;
    ctx.arc(0, 0, s * 0.55, -0.4, 2.4); ctx.stroke(); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(s * 0.5, -s * 0.4); ctx.lineTo(s * 1.15, -s * 0.85); ctx.moveTo(s * 0.5, -s * 0.3); ctx.lineTo(s * 1.2, -s * 0.35); ctx.stroke();
  } else if (sp.shape === "orb") {
    const pulse = 1 + Math.sin(t * 3) * 0.12;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.55 * pulse, 0, 7); ctx.fillStyle = "#fff8d6"; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, s * 0.85 * pulse, 0, 7); ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;
  } else { // fish / hatchet / angler / whale
    const tall = sp.shape === "hatchet" ? 0.85 : sp.shape === "whale" ? 0.52 : 0.46;
    ctx.beginPath(); ctx.ellipse(0, 0, s, s * tall, 0, 0, 7); ctx.fill();
    ctx.beginPath(); // tail
    ctx.moveTo(-s * 0.92, 0); ctx.lineTo(-s * 1.5, -s * 0.55 + wag * 22); ctx.lineTo(-s * 1.42, s * 0.5 + wag * 22); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s * 0.1, -s * tall * 0.8); ctx.lineTo(s * 0.25, -s * (tall + 0.42)); ctx.lineTo(s * 0.45, -s * tall * 0.7); ctx.fill(); // dorsal
    ctx.shadowBlur = 0; ctx.beginPath(); ctx.arc(s * 0.58, -s * 0.12, Math.max(3, s * 0.11), 0, 7); ctx.fillStyle = "#04121f"; ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.62, -s * 0.16, 1.8, 0, 7); ctx.fillStyle = "#fff"; ctx.fill();
    // glowing lateral dots — the signature of every lumen species
    ctx.fillStyle = sp.glow; ctx.shadowColor = sp.glow; ctx.shadowBlur = 12;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-s * 0.7 + i * s * 0.27, s * 0.18 + Math.sin(i * 1.4) * 3, 2.6, 0, 7); ctx.fill(); }
    if (sp.shape === "angler") {
      ctx.strokeStyle = sp.hue; ctx.beginPath(); ctx.moveTo(s * 0.5, -s * 0.42);
      ctx.quadraticCurveTo(s * 0.95, -s * 1.05, s * 1.35, -s * 0.72); ctx.stroke();
      ctx.beginPath(); ctx.arc(s * 1.38, -s * 0.7, 7 + Math.sin(t * 4) * 1.6, 0, 7); ctx.fillStyle = "#eaffb0"; ctx.fill();
      ctx.fillStyle = "#fff"; for (let i = 0; i < 5; i++) { ctx.beginPath(); const x = s * 0.55 + i * s * 0.14; ctx.moveTo(x, s * 0.3); ctx.lineTo(x + 4, s * 0.52); ctx.lineTo(x + 8, s * 0.3); ctx.fill(); }
    }
  }
  ctx.restore();
}

function drawScene(ctx, g, t) {
  const W = WORLD.w;
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD.surfaceY);
  sky.addColorStop(0, "#050a24"); sky.addColorStop(1, "#123a63");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, WORLD.surfaceY);
  for (const s of stars) { ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.8 + s.tw)); ctx.fillStyle = "#dbeafe"; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  // moon + halo
  ctx.save(); ctx.shadowColor = "#fde68a"; ctx.shadowBlur = 46;
  ctx.fillStyle = "#fef3c7"; ctx.beginPath(); ctx.arc(822, 52, 27, 0, 7); ctx.fill(); ctx.restore();
  ctx.fillStyle = "#0a1c3d"; ctx.beginPath(); ctx.arc(808, 44, 23, 0, 7); ctx.fill();
  text(ctx, "ABYSSAL LUMEN", 26, 34, 30, "#fef9c3", "left", 900);
  text(ctx, "night fishing the glowing deep", 27, 60, 14, "#93c5fd", "left", 600);

  // water body with depth-zone bands
  const sea = ctx.createLinearGradient(0, WORLD.surfaceY, 0, VIEW.h);
  sea.addColorStop(0, "#0e4a73"); sea.addColorStop(0.32, "#083358"); sea.addColorStop(0.62, "#05203f"); sea.addColorStop(1, "#010714");
  ctx.fillStyle = sea; ctx.fillRect(0, WORLD.surfaceY, W, VIEW.h - WORLD.surfaceY);
  // moonlight shaft
  ctx.save(); ctx.globalAlpha = 0.1; ctx.fillStyle = "#bae6fd";
  ctx.beginPath(); ctx.moveTo(770, WORLD.surfaceY); ctx.lineTo(880, WORLD.surfaceY); ctx.lineTo(760, VIEW.h); ctx.lineTo(520, VIEW.h); ctx.closePath(); ctx.fill(); ctx.restore();
  // zone labels + depth ruler
  const zoneY = [150, 268, 428, 618];
  ZONES.forEach((z, i) => {
    text(ctx, `${z.name}  ${z.min}–${z.max}m`, 16, zoneY[i], 13, "rgba(186,230,253,0.75)", "left", 700);
  });
  ctx.strokeStyle = "rgba(147,197,253,0.25)"; ctx.setLineDash([4, 7]);
  [70, 190, 380].forEach((d) => { const y = WORLD.surfaceY + (d / 640) * (WORLD.floorY - WORLD.surfaceY); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); });
  ctx.setLineDash([]);
  // plankton sparkle
  for (const p of plankton) { ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 1.2 + p.ph)); ctx.fillStyle = "#7dd3fc"; ctx.beginPath(); ctx.arc(p.x, p.y + Math.sin(t + p.ph) * 4, p.r, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  // trench floor + glowing coral
  ctx.fillStyle = "#03101f"; ctx.beginPath(); ctx.moveTo(0, VIEW.h);
  for (let x = 0; x <= W; x += 47) ctx.lineTo(x, 694 + Math.sin(x * 0.021) * 12);
  ctx.lineTo(W, VIEW.h); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 16; i++) {
    const x = 30 + i * 58, y = 700 + Math.sin(x * 0.021) * 10;
    ctx.save(); ctx.shadowColor = i % 2 ? "#f472b6" : "#22d3ee"; ctx.shadowBlur = 14;
    ctx.strokeStyle = i % 2 ? "#f9a8d4" : "#67e8f9"; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y - 16); ctx.moveTo(x, y); ctx.lineTo(x + 6, y - 22); ctx.moveTo(x, y); ctx.lineTo(x + 1, y - 12); ctx.stroke(); ctx.restore();
  }
  // surface waves
  ctx.strokeStyle = "rgba(186,230,253,0.85)"; ctx.lineWidth = 2.5; ctx.beginPath();
  for (let x = 0; x <= W; x += 8) { const y = WORLD.surfaceY + Math.sin(x * 0.045 + t * 2.2) * 3; x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.stroke();

  // creatures (hooked one last, biggest)
  for (const c of g.creatures) if (c !== g.hooked && c.state !== "gone") drawCreature(ctx, c, t);
  if (g.hooked && g.phase !== "aim") drawCreature(ctx, g.hooked, t, 1.18);

  drawBoatAndLine(ctx, g, t);
}

function rodTip(g, t) {
  const bend = g.phase === "battle" ? Math.min(46, g.battle.tension * 0.42) : g.charging ? g.charge * 26 : 6;
  return { x: 392 - bend * 0.4, y: 52 + bend + Math.sin(t * 1.6) * 2 };
}

function drawBoatAndLine(ctx, g, t) {
  const bob = Math.sin(t * 1.6) * 3, tip = rodTip(g, t);
  // hull
  ctx.fillStyle = "#3b2314"; ctx.beginPath();
  ctx.moveTo(196, 104 + bob); ctx.lineTo(392, 104 + bob); ctx.lineTo(356, 134 + bob); ctx.lineTo(232, 134 + bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#6b3f22"; ctx.fillRect(190, 96 + bob, 208, 11);
  // fisher silhouette + hat + lantern
  ctx.fillStyle = "#0b1220";
  ctx.beginPath(); ctx.arc(292, 62 + bob, 13, 0, 7); ctx.fill();
  ctx.fillRect(280, 72 + bob, 24, 30);
  ctx.fillRect(268, 50 + bob, 48, 6); ctx.fillRect(280, 38 + bob, 24, 13);
  ctx.strokeStyle = "#0b1220"; ctx.lineWidth = 8; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(300, 80 + bob); ctx.lineTo(336, 66 + bob); ctx.stroke();
  ctx.save(); ctx.shadowColor = "#fbbf24"; ctx.shadowBlur = 30;
  ctx.fillStyle = "#fde68a"; rr(ctx, 214, 74 + bob, 17, 22, 4); ctx.fill(); ctx.restore();
  // rod
  ctx.strokeStyle = "#d6a35c"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(330, 70 + bob); ctx.quadraticCurveTo(382, 46 + bob, tip.x, tip.y + bob); ctx.stroke();

  // line to hook / hooked fish
  const target = (g.phase === "battle" || g.phase === "bite") && g.hooked
    ? { x: g.hooked.x, y: g.hooked.y } : g.hook;
  if (g.phase !== "title" && g.phase !== "dawn") {
    ctx.strokeStyle = g.phase === "battle" && g.battle.tension > 72 ? "#f87171" : "rgba(254,249,195,0.95)";
    ctx.lineWidth = g.phase === "battle" ? 2.6 : 1.8;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y + bob);
    const sag = g.phase === "battle" ? 0 : 26;
    ctx.quadraticCurveTo((tip.x + target.x) / 2, (tip.y + target.y) / 2 + sag, target.x, target.y);
    ctx.stroke();
    // glowing lure
    ctx.save(); ctx.shadowColor = "#fde047"; ctx.shadowBlur = 24;
    ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.arc(target.x, target.y, g.phase === "bite" ? 8 : 5.5, 0, 7); ctx.fill(); ctx.restore();
    if (g.phase === "sink" || g.phase === "bite") {
      text(ctx, `${depthAtY(target.y)}m`, target.x + 16, target.y - 4, 15, "#fef9c3", "left", 800);
    }
  }
  if (g.phase === "bite") {
    ctx.save(); ctx.shadowColor = "#facc15"; ctx.shadowBlur = 18;
    text(ctx, "!", target.x, target.y - 52, 54, "#fde047", "center", 900); ctx.restore();
  }
}

function drawGauges(ctx, g, t) {
  if (g.phase === "aim" && g.charging) {
    rr(ctx, 300, 150, 340, 22, 11); ctx.fillStyle = "rgba(2,12,27,0.8)"; ctx.fill();
    rr(ctx, 303, 153, 334 * g.charge, 16, 8); ctx.fillStyle = g.charge > 0.82 ? "#f87171" : "#facc15"; ctx.fill();
    text(ctx, "CAST POWER — release!", 470, 140, 15, "#fef9c3", "center", 800);
  }
  if (g.phase === "battle" && g.battle) {
    const b = g.battle, x = 348, y = 152, w = 440;
    rr(ctx, x - 14, y - 34, w + 28, 96, 14); ctx.fillStyle = "rgba(2,12,27,0.82)"; ctx.fill();
    ctx.strokeStyle = b.surging > 0 ? "#f87171" : "rgba(125,211,252,0.6)"; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, b.surging > 0 ? `⚠ ${b.name} SURGES — RELEASE!` : `Reeling ${b.name} — hold / release`, x + w / 2, y - 16, 17, b.surging > 0 ? "#fca5a5" : "#e0f2fe", "center", 900);
    // tension bar with snap marker
    text(ctx, "TENSION", x, y + 12, 12, "#fca5a5", "left", 800);
    rr(ctx, x + 76, y + 3, w - 76, 17, 8); ctx.fillStyle = "#1e293b"; ctx.fill();
    const tw = (w - 76) * Math.min(1, b.tension / b.snapAt);
    rr(ctx, x + 76, y + 3, Math.max(8, tw), 17, 8);
    ctx.fillStyle = b.tension / b.snapAt > 0.78 ? "#ef4444" : b.tension / b.snapAt > 0.5 ? "#f59e0b" : "#38bdf8"; ctx.fill();
    text(ctx, "SNAP", x + w, y + 12, 11, "#f87171", "right", 900);
    // progress bar
    text(ctx, "LANDED", x, y + 40, 12, "#86efac", "left", 800);
    rr(ctx, x + 76, y + 31, w - 76, 17, 8); ctx.fillStyle = "#1e293b"; ctx.fill();
    rr(ctx, x + 76, y + 31, Math.max(8, (w - 76) * b.progress / 100), 17, 8); ctx.fillStyle = "#4ade80"; ctx.fill();
    text(ctx, `${Math.round(b.progress)}%`, x + w, y + 40, 12, "#bbf7d0", "right", 900);
  }
  if (g.toastT > 0 && g.toast) {
    ctx.save(); ctx.globalAlpha = Math.min(1, g.toastT);
    rr(ctx, 170, 640, 600, 40, 20); ctx.fillStyle = "rgba(69,26,3,0.88)"; ctx.fill();
    ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, g.toast, 470, 661, 19, "#fef9c3", "center", 900); ctx.restore();
  }
  // bottom hint bar
  rr(ctx, 14, 682, 912, 30, 10); ctx.fillStyle = "rgba(2,12,27,0.78)"; ctx.fill();
  text(ctx, g.message, 470, 698, 15.5, "#e0f2fe", "center", 700);
}

export const SHOP_ROWS = UPGRADES.map((u, i) => ({ id: u.id, x: 958, y: 392 + i * 52, w: 304, h: 46 }));

function drawPanel(ctx, g, t) {
  const x = VIEW.panelX;
  const grad = ctx.createLinearGradient(x, 0, VIEW.w, 0);
  grad.addColorStop(0, "#0a1e38"); grad.addColorStop(1, "#061426");
  ctx.fillStyle = grad; ctx.fillRect(x, 0, VIEW.w - x, VIEW.h);
  ctx.strokeStyle = "rgba(125,211,252,0.45)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, VIEW.h); ctx.stroke();

  const mm = String(Math.floor(Math.max(0, g.nightLeft) / 60)), ss = String(Math.floor(Math.max(0, g.nightLeft) % 60)).padStart(2, "0");
  text(ctx, "🌙 NIGHT LEFT", x + 18, 28, 14, "#93c5fd", "left", 800);
  text(ctx, `${mm}:${ss}`, x + 322, 30, 30, g.nightLeft < 30 ? "#f87171" : "#fef9c3", "right", 900);
  text(ctx, `🪙 ${g.coins} coins`, x + 18, 62, 20, "#fde68a", "left", 900);
  text(ctx, `🎣 caught ${g.caught}`, x + 322, 62, 17, "#bae6fd", "right", 800);
  // quota
  text(ctx, `Harbour quota  ${g.earned} / ${g.quota}`, x + 18, 92, 15, "#e0f2fe", "left", 800);
  rr(ctx, x + 18, 104, 304, 15, 7); ctx.fillStyle = "#1e293b"; ctx.fill();
  rr(ctx, x + 18, 104, Math.max(10, 304 * Math.min(1, g.earned / g.quota)), 15, 7);
  ctx.fillStyle = g.earned >= g.quota ? "#4ade80" : "#facc15"; ctx.fill();
  if (g.snapped) text(ctx, `💥 snapped ${g.snapped}`, x + 322, 92, 13, "#fca5a5", "right", 700);

  // collection
  text(ctx, `✦ LUMEN COLLECTION  ${discoveredCount(g)}/${SPECIES.length}`, x + 18, 142, 16, "#fef9c3", "left", 900);
  SPECIES.forEach((sp, i) => {
    const cx = x + 18 + (i % 4) * 78, cy = 156 + Math.floor(i / 4) * 62;
    const found = g.collection[sp.id] > 0;
    rr(ctx, cx, cy, 70, 54, 10);
    ctx.fillStyle = found ? "rgba(14,60,92,0.95)" : "rgba(15,23,42,0.9)"; ctx.fill();
    ctx.strokeStyle = found ? sp.glow : "rgba(100,116,139,0.5)"; ctx.lineWidth = found ? 2 : 1; ctx.stroke();
    if (found) drawCreature(ctx, { species: sp, x: cx + 35, y: cy + 21, dir: 1, phase: i }, t, 0.52);
    else text(ctx, "?", cx + 35, cy + 21, 22, "#475569", "center", 900);
    text(ctx, found ? `${sp.name.split(" ").slice(-1)[0]} ×${g.collection[sp.id]}` : `${sp.value}c · ${["shelf", "drift", "abyss", "trench"][sp.zone]}`, cx + 35, cy + 45, 10.5, found ? "#e0f2fe" : "#64748b", "center", 700);
  });

  // shop
  text(ctx, "⚓ HARBOUR SHOP  (keys 1–4 / click)", x + 18, 376, 16, "#fef9c3", "left", 900);
  UPGRADES.forEach((u, i) => {
    const row = SHOP_ROWS[i], lvl = g.levels[u.id], cost = upgradeCost(u, lvl);
    const afford = cost !== null && g.coins >= cost;
    rr(ctx, row.x, row.y, row.w, row.h, 11);
    ctx.fillStyle = afford ? "rgba(69,45,6,0.92)" : "rgba(15,32,54,0.95)"; ctx.fill();
    ctx.strokeStyle = afford ? "#facc15" : "rgba(100,116,139,0.55)"; ctx.lineWidth = afford ? 2 : 1; ctx.stroke();
    text(ctx, `${i + 1} ${u.icon} ${u.name}`, row.x + 12, row.y + 15, 15.5, "#fef9c3", "left", 900);
    text(ctx, u.blurb, row.x + 12, row.y + 34, 11.5, "#93c5fd", "left", 600);
    text(ctx, "●".repeat(lvl) + "○".repeat(u.max - lvl), row.x + 196, row.y + 15, 12, "#facc15", "left", 700);
    text(ctx, cost === null ? "MAX" : `${cost}c`, row.x + row.w - 12, row.y + 24, 17, afford ? "#fde68a" : "#64748b", "right", 900);
  });

  // log
  text(ctx, "✎ TONIGHT'S LOG", x + 18, 614, 15, "#fef9c3", "left", 900);
  if (!g.log.length) text(ctx, "Nothing landed yet — the deep is glowing…", x + 18, 640, 13, "#7d93b2", "left", 600);
  g.log.slice(0, 3).forEach((e, i) => {
    text(ctx, `${e.first ? "★ " : ""}${e.name}`, x + 18, 638 + i * 24, 14, "#e0f2fe", "left", 700);
    text(ctx, `+${e.value}c`, x + 322, 638 + i * 24, 14, "#fde68a", "right", 800);
  });
}

function drawOverlay(ctx, g) {
  if (g.phase === "title") {
    rr(ctx, 150, 210, 640, 300, 22); ctx.fillStyle = "rgba(3,10,26,0.88)"; ctx.fill();
    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, "ABYSSAL LUMEN", 470, 262, 46, "#fef9c3", "center", 900);
    text(ctx, "One night. One lantern. Twelve glowing species in the deep.", 470, 300, 17, "#bae6fd", "center", 600);
    text(ctx, "Charge a cast → steer the lure down → strike the bite", 470, 338, 16, "#e0f2fe", "center", 700);
    text(ctx, "Reel against the tension gauge — surges snap careless lines", 470, 364, 16, "#e0f2fe", "center", 700);
    text(ctx, `Land ${g.quota} coins of lumen before dawn · fill the collection`, 470, 390, 16, "#fde68a", "center", 800);
    rr(ctx, 350, 422, 240, 52, 26); ctx.fillStyle = "#facc15"; ctx.fill();
    text(ctx, "▶  START THE NIGHT", 470, 449, 19, "#422006", "center", 900);
    text(ctx, "SPACE / mouse · A D steer · 1–4 shop · R reel in · P pause", 470, 494, 13.5, "#93c5fd", "center", 600);
  }
  if (g.phase === "dawn" && g.dawn) {
    rr(ctx, 150, 196, 640, 328, 22); ctx.fillStyle = "rgba(3,10,26,0.9)"; ctx.fill();
    ctx.strokeStyle = g.dawn.met ? "#4ade80" : "#f59e0b"; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, g.dawn.met ? "🌅 QUOTA MET!" : "🌅 DAWN BREAKS", 470, 248, 42, "#fef9c3", "center", 900);
    text(ctx, `Earned ${g.dawn.earned} / ${g.dawn.quota} coins`, 470, 296, 22, "#fde68a", "center", 900);
    text(ctx, `Caught ${g.dawn.caught} creatures · ${g.dawn.species}/${SPECIES.length} species in the collection`, 470, 332, 17, "#e0f2fe", "center", 700);
    text(ctx, `Lines snapped: ${g.dawn.snapped} · Casts: ${g.casts}`, 470, 362, 16, "#93c5fd", "center", 600);
    text(ctx, g.dawn.met ? "The harbour master pays in full — and asks about the trench." : "Tip: Star Bait + a long cast reaches trench rarities worth 100c+.", 470, 398, 15, "#bae6fd", "center", 600);
    rr(ctx, 350, 428, 240, 52, 26); ctx.fillStyle = "#facc15"; ctx.fill();
    text(ctx, "↻  FISH ANOTHER NIGHT", 470, 455, 18, "#422006", "center", 900);
  }
  if (g.paused) {
    rr(ctx, 320, 300, 300, 90, 18); ctx.fillStyle = "rgba(3,10,26,0.88)"; ctx.fill();
    text(ctx, "⏸ PAUSED — P to resume", 470, 346, 20, "#fef9c3", "center", 900);
  }
}

export function drawGame(ctx, g) {
  const t = g.time;
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  drawScene(ctx, g, t);
  drawGauges(ctx, g, t);
  drawPanel(ctx, g, t);
  drawOverlay(ctx, g);
}
