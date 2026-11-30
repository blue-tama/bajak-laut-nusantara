// islands.js — the islands and their ports: where cargo is traded,
// hulls are repaired, crews are recruited, and the treasure is buried.
import { dist } from './world.js';

export const ISLAND_DEFS = [
  { name: 'Pulau Rempah', x: 620, y: 520, r: 110, prices: { rum: 0.8, spice: 0.7, silk: 1.3 } },
  { name: 'Pulau Sutra', x: 2980, y: 480, r: 120, prices: { rum: 1.2, spice: 1.1, silk: 0.7 } },
  { name: 'Pulau Karang', x: 1760, y: 420, r: 90, prices: { rum: 1.0, spice: 1.4, silk: 1.0 } },
  { name: 'Pulau Badai', x: 700, y: 2050, r: 130, prices: { rum: 1.3, spice: 0.9, silk: 1.2 } },
  { name: 'Pulau Emas', x: 2920, y: 2080, r: 115, prices: { rum: 0.9, spice: 1.2, silk: 0.9 } },
  { name: 'Pulau Harta', x: 1800, y: 1300, r: 100, prices: { rum: 1.1, spice: 1.0, silk: 1.1 } },
];

export function makeIslands() {
  return ISLAND_DEFS.map((d) => ({ ...d, prices: { ...d.prices } }));
}

/** The nearest island within docking range of the ship, or null. */
export function nearestDockableIsland(islands, ship) {
  let best = null;
  let bestD = 170;
  for (const is of islands) {
    const d = dist(ship.x, ship.y, is.x, is.y) - is.r;
    if (d < bestD) {
      bestD = d;
      best = is;
    }
  }
  return best;
}

/** Push a ship out of an island's solid ground. */
export function collideIslands(islands, ship) {
  for (const is of islands) {
    const d = dist(ship.x, ship.y, is.x, is.y);
    const min = is.r * 0.82;
    if (d < min && d > 0.01) {
      const push = (min - d) / d;
      ship.x += (ship.x - is.x) * push;
      ship.y += (ship.y - is.y) * push;
      ship.speed *= 0.4;
    }
  }
}

/** Draw one island: sand, palms, and a little port. */
export function drawIsland(ctx, island, time) {
  const { x, y, r } = island;
  ctx.save();
  // Sand ring and green heart.
  ctx.fillStyle = '#d9c184';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d8a4a';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.78, 0, Math.PI * 2);
  ctx.fill();
  // A rocky hill.
  ctx.fillStyle = '#7a6a55';
  ctx.beginPath();
  ctx.arc(x - r * 0.2, y - r * 0.15, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Palms: three little trees swaying.
  for (let i = 0; i < 3; i++) {
    const px = x + (i - 1) * r * 0.4;
    const py = y + r * 0.35 - i * 6;
    drawPalm(ctx, px, py, time + i);
  }
  // The port: a wooden jetty and a flag on the shore.
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(x + r * 0.55, y - 6, r * 0.75, 12);
  ctx.fillStyle = '#6d4f2e';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(x + r * 0.6 + i * r * 0.18, y - 9, 3, 18);
  }
  ctx.fillStyle = '#a83226';
  ctx.beginPath();
  ctx.moveTo(x + r * 0.1, y - r * 0.55);
  ctx.lineTo(x + r * 0.1 + 18, y - r * 0.55 + 5);
  ctx.lineTo(x + r * 0.1, y - r * 0.55 + 10);
  ctx.closePath();
  ctx.fill();
  // Island name on the chart.
  ctx.fillStyle = 'rgba(30, 32, 26, 0.85)';
  ctx.font = 'italic bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(island.name, x, y + r + 18);
  ctx.restore();
}

function drawPalm(ctx, x, y, t) {
  const sway = Math.sin(t * 1.2) * 0.08;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.strokeStyle = '#6d4f2e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -14);
  ctx.stroke();
  ctx.strokeStyle = '#3f7031';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.55;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.quadraticCurveTo(Math.cos(a) * 10, -14 + Math.sin(a) * 8, Math.cos(a) * 16, -14 + Math.sin(a) * 12);
    ctx.stroke();
  }
  ctx.restore();
}
