// ship.js — the player's ship: sailing physics against the wind, sail
// level, hull, crew, guns, and the loadout that trades cargo for speed.
import { clamp, windFactor, WORLD_W, WORLD_H } from './world.js';

export const MAX_HULL = 100;
export const CARGO_CAPACITY = 100;
export const MAX_GUNS_PER_SIDE = 8;

export function makePlayerShip(x, y) {
  return {
    x, y,
    angle: -Math.PI / 2, // facing north
    speed: 0,
    sail: 2, // 0 furled .. 3 full sail
    hull: MAX_HULL,
    crew: 12,
    gold: 40,
    guns: 4, // per side
    cargo: { rum: 6, spice: 2, silk: 0, treasure: 0 },
    fireCooldown: { port: 0, starboard: 0 },
    sunk: 0,
    wake: 0,
  };
}

/** Cargo units by weight: rum 1, spice 2, silk 2, treasure 5. */
export function cargoLoad(ship) {
  const c = ship.cargo;
  return c.rum * 1 + c.spice * 2 + c.silk * 2 + c.treasure * 5;
}

export function cargoWeightLabel(ship) {
  return `${cargoLoad(ship)} / ${CARGO_CAPACITY}`;
}

/** How many guns can actually fire: every cannon needs 2 crew. */
export function effectiveGuns(ship) {
  return Math.max(0, Math.min(ship.guns, Math.floor(ship.crew / 2)));
}

/** Steer and sail the ship one step. Returns nothing; mutates ship. */
export function updatePlayerShip(ship, input, wind, dt) {
  const turnRate = 1.9 * (0.55 + 0.45 * (ship.sail / 3));
  if (input.keys.has('arrowleft') || input.keys.has('a')) ship.angle -= turnRate * dt;
  if (input.keys.has('arrowright') || input.keys.has('d')) ship.angle += turnRate * dt;

  if (input.pressed.has('w') || input.pressed.has('arrowup')) ship.sail = clamp(ship.sail + 1, 0, 3);
  if (input.pressed.has('s') || input.pressed.has('arrowdown')) ship.sail = clamp(ship.sail - 1, 0, 3);

  const load = cargoLoad(ship);
  const loadPenalty = 1 - 0.28 * (load / CARGO_CAPACITY);
  const topSpeed = 150 * (ship.sail / 3) * loadPenalty;
  const target = topSpeed * windFactor(ship.angle, wind);
  ship.speed += (target - ship.speed) * Math.min(1, dt * 1.4);

  // The wind itself pushes the hull a little sideways.
  const push = 6 * wind.strength;
  ship.x += Math.cos(ship.angle) * ship.speed * dt + Math.cos(wind.angle) * push * dt;
  ship.y += Math.sin(ship.angle) * ship.speed * dt + Math.sin(wind.angle) * push * dt;
  ship.x = clamp(ship.x, 60, WORLD_W - 60);
  ship.y = clamp(ship.y, 60, WORLD_H - 60);

  ship.fireCooldown.port = Math.max(0, ship.fireCooldown.port - dt);
  ship.fireCooldown.starboard = Math.max(0, ship.fireCooldown.starboard - dt);
  ship.wake += dt;
}

/** Sail level as a word for the HUD. */
export function sailName(level) {
  return ['Furled', 'Half sail', 'Three-quarter', 'Full sail'][level] ?? 'Full sail';
}
