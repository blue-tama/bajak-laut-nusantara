// render.js — drawing helpers: ships with distinct silhouettes, sails,
// wakes, and the small marks that make a ship readable at a glance.
import { clamp } from './world.js';

/** Draw a ship at (x, y) facing `angle`. `style` picks the silhouette:
 * 'player' = red sails, parchment deck; 'enemy' = black sails, dark hull;
 * 'trader' = ochre sails. `sail` 0..3 scales the sails. */
export function drawShip(ctx, x, y, angle, style, sail, time, bobPhase = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2);
  const bob = Math.sin(time * 1.6 + bobPhase) * 0.012;
  ctx.rotate(bob);

  const hull = style === 'enemy' ? '#2b2320' : style === 'trader' ? '#5a3d22' : '#4a2c1c';
  const trim = style === 'enemy' ? '#17110f' : '#c9a86a';
  const sailColor = style === 'enemy' ? '#1d1a24' : style === 'trader' ? '#c98f2e' : '#a83226';
  const sailLight = style === 'enemy' ? '#2e2a38' : style === 'trader' ? '#e0aa3e' : '#c04534';

  // Wake: white foam trailing behind the stern.
  ctx.fillStyle = 'rgba(235, 250, 244, 0.35)';
  ctx.beginPath();
  ctx.moveTo(-7, 26);
  ctx.lineTo(0, 52 + sail * 4);
  ctx.lineTo(7, 26);
  ctx.closePath();
  ctx.fill();

  // Hull: a long pointed shape with a raised stern castle.
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.quadraticCurveTo(13, -18, 12, 6);
  ctx.quadraticCurveTo(11, 26, 0, 30);
  ctx.quadraticCurveTo(-11, 26, -12, 6);
  ctx.quadraticCurveTo(-13, -18, 0, -34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = trim;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Deck planks and stern castle.
  ctx.strokeStyle = 'rgba(201, 168, 106, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let yy = -22; yy <= 18; yy += 8) {
    ctx.moveTo(-9, yy);
    ctx.lineTo(9, yy);
  }
  ctx.stroke();
  ctx.fillStyle = style === 'enemy' ? '#241b18' : '#5d3a22';
  ctx.fillRect(-10, 18, 20, 10);

  // Masts and sails, scaled by the sail level.
  const s = clamp(0.25 + sail * 0.25, 0.25, 1);
  drawMast(ctx, 0, -14, 26 * s, sailColor, sailLight);
  drawMast(ctx, 0, 10, 20 * s, sailColor, sailLight);
  // Player flag: a small red pennant so the eye finds its own ship.
  if (style === 'player') {
    ctx.fillStyle = '#d23b2a';
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.lineTo(14, -40);
    ctx.lineTo(0, -36);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawMast(ctx, x, y, h, sailColor, sailLight) {
  ctx.strokeStyle = '#3a2415';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x, y - h - 6);
  ctx.lineTo(x, y + h * 0.4);
  ctx.stroke();
  // A billowing square sail, fuller in the middle. Narrower than the hull
  // so the brown deck stays visible from above.
  ctx.fillStyle = sailColor;
  ctx.beginPath();
  ctx.moveTo(x - 11, y - h);
  ctx.quadraticCurveTo(x, y - h - 5, x + 11, y - h);
  ctx.lineTo(x + 9, y + h * 0.55);
  ctx.quadraticCurveTo(x, y + h * 0.75, x - 9, y + h * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = sailLight;
  ctx.beginPath();
  ctx.moveTo(x - 11, y - h);
  ctx.quadraticCurveTo(x, y - h - 5, x, y - h);
  ctx.lineTo(x, y + h * 0.55);
  ctx.quadraticCurveTo(x - 4, y + h * 0.7, x - 9, y + h * 0.55);
  ctx.closePath();
  ctx.fill();
  // Sail seams.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - 10, y - h * 0.4);
  ctx.lineTo(x + 10, y - h * 0.4);
  ctx.moveTo(x - 10, y + h * 0.15);
  ctx.lineTo(x + 10, y + h * 0.15);
  ctx.stroke();
}

/** A small "X marks the spot" drawn on the water. */
export function drawTreasureX(ctx, x, y, time) {
  const pulse = 1 + Math.sin(time * 3) * 0.12;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-12, -12);
  ctx.lineTo(12, 12);
  ctx.moveTo(12, -12);
  ctx.lineTo(-12, 12);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 211, 77, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** A floating gold coin marker for a pickup. */
export function drawCoin(ctx, x, y, time) {
  const bob = Math.sin(time * 4) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = '#ffd34d';
  ctx.strokeStyle = '#a8760a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#a8760a';
  ctx.font = 'bold 9px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('G', 0, 0.5);
  ctx.restore();
}
