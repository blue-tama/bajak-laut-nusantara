// cargo.js — the economy: crew, gold, and the cargo hold. A full hold
// slows the ship; every cannon needs crew; ports trade at local prices.
import { cargoLoad, CARGO_CAPACITY } from './ship.js';

export const GOODS = [
  { key: 'rum', name: 'Rum', unit: 1, base: 6 },
  { key: 'spice', name: 'Rempah', unit: 2, base: 16 },
  { key: 'silk', name: 'Sutra', unit: 2, base: 28 },
];

export function goodsName(key) {
  const g = GOODS.find((x) => x.key === key);
  return g ? g.name : key;
}

/** Price of a good at an island: the island's factor times the base. */
export function priceAt(island, key) {
  const g = GOODS.find((x) => x.key === key);
  const factor = island.prices[key] ?? 1;
  return Math.max(2, Math.round(g.base * factor));
}

/** Free hold space, in units. */
export function freeHold(ship) {
  return CARGO_CAPACITY - cargoLoad(ship);
}

/** Buy one unit of a good at a port. Returns a message for the HUD. */
export function buyGood(state, island, key) {
  const ship = state.player;
  const g = GOODS.find((x) => x.key === key);
  const price = priceAt(island, key);
  if (ship.gold < price) return 'Emas tidak cukup.';
  if (freeHold(ship) < g.unit) return 'Muatan penuh — jual dulu sebagian.';
  ship.gold -= price;
  ship.cargo[key] += 1;
  return `Beli 1 ${g.name} — ${price} emas.`;
}

/** Sell one unit of a good at a port. */
export function sellGood(state, island, key) {
  const ship = state.player;
  const g = GOODS.find((x) => x.key === key);
  if (ship.cargo[key] <= 0) return `Tidak ada ${g.name} di muatan.`;
  const price = priceAt(island, key);
  ship.gold += price;
  ship.cargo[key] -= 1;
  return `Jual 1 ${g.name} + ${price} emas.`;
}

/** Repair the hull: 1 gold per 2 hull points. */
export function repairHull(state) {
  const ship = state.player;
  const missing = 100 - ship.hull;
  if (missing <= 0) return 'Lambung sudah utuh.';
  const cost = Math.min(ship.gold, Math.ceil(missing / 2));
  if (cost <= 0) return 'Emas tidak cukup untuk perbaikan.';
  ship.hull = Math.min(100, ship.hull + cost * 2);
  ship.gold -= cost;
  return `Perbaiki lambung +${cost * 2} — ${cost} emas.`;
}

/** Recruit one crew member for 5 gold. */
export function recruitCrew(state) {
  const ship = state.player;
  if (ship.crew >= 30) return 'Awak sudah penuh (30).';
  if (ship.gold < 5) return 'Emas tidak cukup untuk merekrut.';
  ship.gold -= 5;
  ship.crew += 1;
  return 'Satu pelaut bergabung! +1 awak.';
}

/** Buy one cannon per side for 40 gold (max 8 per side). */
export function buyCannon(state) {
  const ship = state.player;
  if (ship.guns >= 8) return 'Meriam sudah maksimal (8 per sisi).';
  if (ship.gold < 40) return 'Emas tidak cukup — meriam 40 emas.';
  ship.gold -= 40;
  ship.guns += 1;
  return 'Meriam baru terpasang! +1 per sisi.';
}

/** The score: gold, treasure, and ships sunk. */
export function scoreOf(state) {
  const p = state.player;
  return p.gold + p.cargo.treasure * 150 + (state.sunkCount ?? 0) * 25;
}
