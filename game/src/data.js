// Abyssal Lumen — species, depth zones and shop data.
// Every creature is an invented glowing deep-sea animal; rarer ones live
// deeper, fight harder on the line, and are worth more in the night log.

export const ZONES = [
  { id: "twilight", name: "Twilight Shelf", min: 0, max: 70, tint: "#0b3a5c" },
  { id: "midnight", name: "Midnight Drift", min: 70, max: 190, tint: "#072845" },
  { id: "abyss", name: "Abyss Garden", min: 190, max: 380, tint: "#041a33" },
  { id: "trench", name: "The Trench", min: 380, max: 640, tint: "#020d22" },
];

export function zoneAtDepth(depth) {
  return ZONES.find((z) => depth >= z.min && depth < z.max) || ZONES[ZONES.length - 1];
}

// shape: how render.js draws it. strength: how hard it pulls (tension rate).
// surge: how often / how violently it lunges. value: coins + quota points.
export const SPECIES = [
  { id: "ember-minnow", name: "Ember Minnow", zone: 0, rarity: "common", value: 6, strength: 0.55, surge: 0.25, size: 0.7, shape: "fish", hue: "#ffb454", glow: "#ff8a3c" },
  { id: "glass-sardine", name: "Glass Sardine", zone: 0, rarity: "common", value: 8, strength: 0.65, surge: 0.35, size: 0.8, shape: "fish", hue: "#9fe8ff", glow: "#4fc3ff" },
  { id: "lantern-jelly", name: "Lantern Jelly", zone: 0, rarity: "uncommon", value: 14, strength: 0.7, surge: 0.2, size: 1.0, shape: "jelly", hue: "#ff9ad5", glow: "#ff5fb8" },
  { id: "moon-krill-swarm", name: "Moon Krill", zone: 1, rarity: "common", value: 12, strength: 0.8, surge: 0.45, size: 0.75, shape: "shrimp", hue: "#c8ffd8", glow: "#52ffa8" },
  { id: "violet-hatchetfish", name: "Violet Hatchet", zone: 1, rarity: "uncommon", value: 22, strength: 1.0, surge: 0.55, size: 0.95, shape: "hatchet", hue: "#c39aff", glow: "#8b5cff" },
  { id: "ribbon-eel", name: "Ribbon Eel", zone: 1, rarity: "rare", value: 38, strength: 1.25, surge: 0.7, size: 1.35, shape: "eel", hue: "#6ef2e2", glow: "#19d3c5" },
  { id: "prism-squid", name: "Prism Squid", zone: 2, rarity: "uncommon", value: 34, strength: 1.2, surge: 0.8, size: 1.15, shape: "squid", hue: "#ffd76e", glow: "#ff9d2e" },
  { id: "gloom-angler", name: "Gloom Angler", zone: 2, rarity: "rare", value: 58, strength: 1.55, surge: 0.9, size: 1.3, shape: "angler", hue: "#7ee08a", glow: "#b6ff4f" },
  { id: "starfall-ray", name: "Starfall Ray", zone: 2, rarity: "rare", value: 72, strength: 1.45, surge: 0.65, size: 1.6, shape: "ray", hue: "#8ab6ff", glow: "#5c8bff" },
  { id: "cinder-dragonfish", name: "Cinder Dragonfish", zone: 3, rarity: "epic", value: 120, strength: 1.9, surge: 1.1, size: 1.5, shape: "dragon", hue: "#ff7a6e", glow: "#ff3b30" },
  { id: "aurora-leviathan", name: "Aurora Leviathan", zone: 3, rarity: "epic", value: 180, strength: 2.1, surge: 1.0, size: 2.0, shape: "whale", hue: "#7affd4", glow: "#2ee6a8" },
  { id: "the-first-light", name: "The First Light", zone: 3, rarity: "legendary", value: 320, strength: 2.5, surge: 1.35, size: 1.25, shape: "orb", hue: "#fff3b0", glow: "#ffd60a" },
];

export const RARITY_WEIGHT = { common: 46, uncommon: 30, rare: 16, epic: 6, legendary: 2 };

export const UPGRADES = [
  { id: "rod", name: "Carbon Rod", icon: "🎣", blurb: "Reel faster, less strain", max: 5, baseCost: 30 },
  { id: "line", name: "Braided Line", icon: "🧵", blurb: "Higher snap threshold", max: 5, baseCost: 26 },
  { id: "lantern", name: "Lumen Lantern", icon: "🏮", blurb: "Creatures drift to your light", max: 5, baseCost: 24 },
  { id: "bait", name: "Star Bait", icon: "✦", blurb: "Rarer, deeper visitors", max: 5, baseCost: 34 },
];

export function upgradeCost(def, level) {
  if (level >= def.max) return null;
  return Math.round(def.baseCost * Math.pow(1.75, level));
}

export const NIGHT_SECONDS = 210;
export const NIGHT_QUOTA = 200;
