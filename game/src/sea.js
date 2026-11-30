// sea.js — the sea itself: deep teal water, animated swell, depth shading
// around islands, foam at the shores, and the chart lines of a sailor's map.
import { WORLD_W, WORLD_H } from './world.js';

/** Paint the water for the visible rectangle. */
export function drawSea(ctx, cam, vw, vh, time, islands) {
  // Deep teal base with a slow diagonal light drift.
  const g = ctx.createLinearGradient(cam.x, cam.y, cam.x + vw, cam.y + vh);
  g.addColorStop(0, '#0b4a54');
  g.addColorStop(0.5, '#0d5b66');
  g.addColorStop(1, '#0a4750');
  ctx.fillStyle = g;
  ctx.fillRect(cam.x, cam.y, vw, vh);

  // Chart grid: faint dotted longitude/latitude lines every 300 px.
  ctx.save();
  ctx.strokeStyle = 'rgba(214, 196, 150, 0.10)';
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 9]);
  ctx.beginPath();
  for (let x = Math.floor(cam.x / 300) * 300; x < cam.x + vw; x += 300) {
    ctx.moveTo(x, cam.y);
    ctx.lineTo(x, cam.y + vh);
  }
  for (let y = Math.floor(cam.y / 300) * 300; y < cam.y + vh; y += 300) {
    ctx.moveTo(cam.x, y);
    ctx.lineTo(cam.x + vw, y);
  }
  ctx.stroke();
  ctx.restore();

  // Depth shading: pale teal shallows ringing each island.
  for (const is of islands) {
    const dx = is.x - (cam.x + vw / 2);
    const dy = is.y - (cam.y + vh / 2);
    if (Math.abs(dx) > vw / 2 + is.r * 2.4 || Math.abs(dy) > vh / 2 + is.r * 2.4) continue;
    const rg = ctx.createRadialGradient(is.x, is.y, is.r * 0.7, is.x, is.y, is.r * 2.2);
    rg.addColorStop(0, 'rgba(94, 190, 178, 0.34)');
    rg.addColorStop(0.7, 'rgba(94, 190, 178, 0.12)');
    rg.addColorStop(1, 'rgba(94, 190, 178, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(is.x, is.y, is.r * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Animated swell: long sine wave strokes drifting with the wind.
  ctx.save();
  ctx.strokeStyle = 'rgba(160, 230, 220, 0.16)';
  ctx.lineWidth = 2;
  const spacing = 74;
  const startRow = Math.floor(cam.y / spacing) - 1;
  const endRow = Math.floor((cam.y + vh) / spacing) + 1;
  for (let row = startRow; row <= endRow; row++) {
    const y0 = row * spacing;
    ctx.beginPath();
    for (let x = cam.x - 40; x <= cam.x + vw + 40; x += 26) {
      const y = y0 + Math.sin(x * 0.008 + time * 0.9 + row * 1.7) * 7
        + Math.sin(x * 0.021 - time * 0.55 + row * 0.6) * 3;
      if (x === cam.x - 40) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // A big compass rose painted on the water at the chart's centre.
  drawWaterRose(ctx, WORLD_W / 2, WORLD_H / 2, 150, time);
}

/** A compass rose drawn on the water, slowly turning its inner star. */
export function drawWaterRose(ctx, x, y, r, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(214, 196, 150, 0.30)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.rotate(Math.sin(time * 0.08) * 0.05);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.09, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.09, 0);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? 'rgba(214, 196, 150, 0.20)' : 'rgba(214, 196, 150, 0.10)';
    ctx.fill();
  }
  ctx.restore();
}

/** Foam rings lapping an island's shore. */
export function drawShoreFoam(ctx, island, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(235, 250, 244, 0.5)';
  ctx.lineWidth = 2.5;
  for (let k = 0; k < 2; k++) {
    const rr = island.r + 6 + k * 9 + Math.sin(time * 1.3 + k * 2.1) * 3;
    ctx.globalAlpha = 0.55 - k * 0.22;
    ctx.beginPath();
    ctx.arc(island.x, island.y, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
