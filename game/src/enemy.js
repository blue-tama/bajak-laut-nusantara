// enemy.js — enemy ships: black sails on the horizon that close in,
// hold a broadside range, and fire back when the angle is right.
import { angleDiff, clamp, dist, WORLD_W, WORLD_H } from './world.js';
import { CANNON_RANGE } from './cannon.js';

const ENEMY_NAMES = ['Gagak Hitam', 'Hiu Karang', 'Badai Malam', 'Ular Laut', 'Tengkorak', 'Api Biru'];

export function makeEnemy(x, y, rng, level = 1) {
  const name = ENEMY_NAMES[Math.floor(rng() * ENEMY_NAMES.length)];
  return {
    kind: 'enemy',
    name,
    x, y,
    angle: rng() * Math.PI * 2,
    speed: 0,
    hull: 34 + level * 10,
    maxHull: 34 + level * 10,
    sail: 2,
    fireCooldown: 1 + rng(),
    fireSide: 'port',
    sinking: false,
    sinkT: 0,
    bob: rng() * Math.PI * 2,
    aggro: false,
  };
}

/** Spawn an enemy just past the horizon from the player. */
export function spawnEnemyAtHorizon(state, rng) {
  const a = rng() * Math.PI * 2;
  const d = 780 + rng() * 220;
  const x = clamp(state.player.x + Math.cos(a) * d, 80, WORLD_W - 80);
  const y = clamp(state.player.y + Math.sin(a) * d, 80, WORLD_H - 80);
  const e = makeEnemy(x, y, rng, 1 + Math.floor((state.sunkCount ?? 0) / 3));
  state.enemies.push(e);
  state.message = `Layar di ufuk! ${e.name} mendekat.`;
  state.messageT = 3;
  return e;
}

/** Steer toward the player, keep broadside range, fire when abeam. */
export function updateEnemy(state, e, dt) {
  if (e.sinking) {
    e.sinkT += dt;
    e.y += 12 * dt;
    return;
  }
  const p = state.player;
  const d = dist(e.x, e.y, p.x, p.y);
  if (d < 950) e.aggro = true;
  if (!e.aggro) {
    // Drift on the horizon until the player comes close.
    e.angle += Math.sin(state.time * 0.2 + e.bob) * 0.1 * dt;
    e.speed = 30;
  } else {
    const want = Math.atan2(p.y - e.y, p.x - e.x);
    // Approach, then circle at broadside range.
    const targetAngle = d > CANNON_RANGE * 0.9
      ? want
      : want + Math.PI / 2 + Math.sin(state.time * 0.3 + e.bob) * 0.5;
    e.angle += clamp(angleDiff(e.angle, targetAngle), -1.4 * dt, 1.4 * dt);
    const top = d > CANNON_RANGE ? 105 : 80;
    e.speed += (top - e.speed) * Math.min(1, dt * 1.2);
    e.fireCooldown -= dt;
    if (e.fireCooldown <= 0 && d < CANNON_RANGE + 40) {
      // Fire the side that faces the player.
      const toPlayer = angleDiff(e.angle, want);
      const side = Math.abs(toPlayer - Math.PI / 2) < Math.abs(toPlayer + Math.PI / 2) ? 'starboard' : 'port';
      const perp = side === 'port' ? -Math.PI / 2 : Math.PI / 2;
      const aim = Math.abs(angleDiff(e.angle + perp, want));
      if (aim < 0.5) {
        fireEnemyBroadside(state, e, side);
        e.fireCooldown = 2.2 + Math.random() * 0.8;
      } else {
        e.fireCooldown = 0.4;
      }
    }
  }
  e.x += Math.cos(e.angle) * e.speed * dt;
  e.y += Math.sin(e.angle) * e.speed * dt;
  e.x = clamp(e.x, 60, WORLD_W - 60);
  e.y = clamp(e.y, 60, WORLD_H - 60);
}

function fireEnemyBroadside(state, e, side) {
  const perp = side === 'port' ? -Math.PI / 2 : Math.PI / 2;
  const dir = e.angle + perp;
  for (let i = 0; i < 3; i++) {
    const along = (i - 1) * 11;
    const a = dir + (Math.random() - 0.5) * 0.5;
    state.balls.push({
      x: e.x + Math.cos(dir) * 16 + Math.cos(e.angle) * along,
      y: e.y + Math.sin(dir) * 16 + Math.sin(e.angle) * along,
      vx: Math.cos(a) * 400, vy: Math.sin(a) * 400,
      travelled: 0, range: CANNON_RANGE, fromPlayer: false, damage: 9,
    });
    state.smokes.push({ x: e.x + Math.cos(dir) * 16, y: e.y + Math.sin(dir) * 16, r: 6, life: 0.9, max: 0.9 });
  }
}

/** Remove sunk ships once they have gone under. */
export function pruneEnemies(state) {
  state.enemies = state.enemies.filter((e) => !(e.sinking && e.sinkT > 1.6));
}
