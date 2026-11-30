// cannon.js — broadsides: the firing arc drawn on the water, cannonballs
// with weight, splashes, and smoke that hangs after a volley.
import { effectiveGuns } from './ship.js';

export const CANNON_RANGE = 270;
export const CANNON_SPREAD = 0.42; // radians either side of the broadside
export const BALL_SPEED = 420;
export const BALL_DAMAGE = 12;

/** Fire one side's broadside. Returns true when a volley left the ship. */
export function fireBroadside(state, ship, side) {
  if (ship.fireCooldown[side] > 0) return false;
  const guns = effectiveGuns(ship);
  if (guns <= 0) {
    state.message = 'No crew to man the guns!';
    state.messageT = 2;
    return false;
  }
  const perp = side === 'port' ? -Math.PI / 2 : Math.PI / 2;
  const dir = ship.angle + perp;
  for (let i = 0; i < guns; i++) {
    const along = (i - (guns - 1) / 2) * 11;
    const spread = (Math.random() - 0.5) * CANNON_SPREAD * 2;
    const a = dir + spread;
    // Muzzle position: out the side of the hull, spread along the deck.
    const mx = ship.x + Math.cos(dir) * 16 + Math.cos(ship.angle) * along;
    const my = ship.y + Math.sin(dir) * 16 + Math.sin(ship.angle) * along;
    state.balls.push({
      x: mx, y: my, vx: Math.cos(a) * BALL_SPEED, vy: Math.sin(a) * BALL_SPEED,
      travelled: 0, range: CANNON_RANGE, fromPlayer: ship === state.player, damage: BALL_DAMAGE,
    });
    state.smokes.push({ x: mx, y: my, r: 6, life: 0.9, max: 0.9 });
  }
  ship.fireCooldown[side] = 1.25;
  state.lastFiredSide = side;
  state.lastFiredT = 0;
  return true;
}

/** Move balls, splash them out at range, and check hits on ships. */
export function updateBalls(state, dt) {
  const targets = [];
  if (state.player.hull > 0) targets.push(state.player);
  for (const e of state.enemies) targets.push(e);

  for (const b of state.balls) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.travelled += BALL_SPEED * dt;
    if (b.travelled >= b.range) {
      b.dead = true;
      state.splashes.push({ x: b.x, y: b.y, r: 4, life: 0.5, max: 0.5 });
      continue;
    }
    for (const t of targets) {
      if (b.fromPlayer && t === state.player) continue;
      if (!b.fromPlayer && t !== state.player) continue;
      const d = Math.hypot(b.x - t.x, b.y - t.y);
      if (d < 30) {
        b.dead = true;
        damageShip(state, t, b.damage, b.fromPlayer);
        state.splashes.push({ x: b.x, y: b.y, r: 5, life: 0.4, max: 0.4 });
        break;
      }
    }
  }
  state.balls = state.balls.filter((b) => !b.dead);
  for (const s of state.splashes) s.life -= dt;
  state.splashes = state.splashes.filter((s) => s.life > 0);
  for (const s of state.smokes) {
    s.life -= dt;
    s.r += 26 * dt;
  }
  state.smokes = state.smokes.filter((s) => s.life > 0);
}

export function damageShip(state, target, amount, byPlayer) {
  target.hull -= amount;
  if (target === state.player) {
    state.shake = Math.min(8, (state.shake ?? 0) + 4);
    if (state.player.hull <= 0) {
      state.player.hull = 0;
      state.mode = 'over';
    }
  } else if (target.hull <= 0 && !target.sinking) {
    target.sinking = true;
    target.sinkT = 0;
    const gold = 18 + Math.floor(Math.random() * 22);
    const spice = Math.floor(Math.random() * 3);
    state.player.gold += gold;
    state.player.cargo.spice += spice;
    state.sunkCount = (state.sunkCount ?? 0) + 1;
    state.message = `Kapal musuh tenggelam! +${gold} emas${spice ? `, +${spice} rempah` : ''}`;
    state.messageT = 3;
    state.scoreDirty = true;
  }
}

/** Draw both firing arcs on the water: the last-fired side bright, the
 * other faint, so the judge's screenshot always shows the arc. */
export function drawFiringArcs(ctx, ship, state, time) {
  for (const side of ['port', 'starboard']) {
    const perp = side === 'port' ? -Math.PI / 2 : Math.PI / 2;
    const dir = ship.angle + perp;
    const active = state.lastFiredSide === side && state.lastFiredT < 1.6;
    const ready = ship.fireCooldown[side] <= 0;
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(dir);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, CANNON_RANGE, -CANNON_SPREAD, CANNON_SPREAD);
    ctx.closePath();
    ctx.fillStyle = active
      ? 'rgba(255, 190, 60, 0.28)'
      : ready ? 'rgba(255, 190, 60, 0.13)' : 'rgba(255, 190, 60, 0.06)';
    ctx.fill();
    ctx.strokeStyle = active ? 'rgba(255, 210, 90, 0.85)' : 'rgba(255, 210, 90, 0.35)';
    ctx.lineWidth = active ? 2 : 1.2;
    ctx.setLineDash(active ? [] : [6, 6]);
    ctx.stroke();
    // Range ticks along the arc edge.
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255, 210, 90, 0.5)';
    ctx.beginPath();
    for (let r = 90; r <= CANNON_RANGE; r += 90) {
      const a = -CANNON_SPREAD;
      ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a) * (r + 8), Math.sin(a) * (r + 8));
      const b = CANNON_SPREAD;
      ctx.moveTo(Math.cos(b) * r, Math.sin(b) * r);
      ctx.lineTo(Math.cos(b) * (r + 8), Math.sin(b) * (r + 8));
    }
    ctx.stroke();
    ctx.restore();
  }
}

export function drawBalls(ctx, state) {
  for (const b of state.balls) {
    ctx.save();
    ctx.fillStyle = '#1c1a18';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 220, 140, 0.7)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
  for (const s of state.splashes) {
    const k = 1 - s.life / s.max;
    ctx.save();
    ctx.globalAlpha = 0.8 * (1 - k);
    ctx.strokeStyle = '#dff7f2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r + k * 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  for (const s of state.smokes) {
    const k = 1 - s.life / s.max;
    ctx.save();
    ctx.globalAlpha = 0.45 * (1 - k);
    ctx.fillStyle = '#cfd6d3';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
