// hud.js — the parchment side panel: crew and cargo, hull, gold, the wind
// compass, and the minimap chart; plus the docked trading panel.
import { cargoLoad, CARGO_CAPACITY, effectiveGuns, sailName } from './ship.js';
import { GOODS, priceAt } from './cargo.js';
import { WORLD_W, WORLD_H } from './world.js';

export const PANEL_X = 1000;
export const PANEL_W = 280;
export const VIEW_W = 1280;
export const VIEW_H = 800;

/** Draw the right-hand panel over the game. */
export function drawHud(ctx, state) {
  const p = state.player;
  ctx.save();
  // Parchment panel.
  ctx.fillStyle = '#e8d9b0';
  ctx.fillRect(PANEL_X, 0, PANEL_W, VIEW_H);
  ctx.fillStyle = '#d9c184';
  ctx.fillRect(PANEL_X, 0, 6, VIEW_H);
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 2;
  ctx.strokeRect(PANEL_X + 3, 3, PANEL_W - 6, VIEW_H - 6);

  const tx = PANEL_X + 20;
  ctx.fillStyle = '#2e2118';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('KAPAL MERAH', tx, 34);
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillStyle = '#6d4f2e';
  ctx.fillText('Bajak Laut Nusantara', tx, 52);

  let y = 84;
  // Hull bar.
  ctx.fillStyle = '#2e2118';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('Lambung', tx, y);
  ctx.fillStyle = '#fff';
  ctx.fillRect(tx + 80, y - 11, 150, 13);
  ctx.fillStyle = p.hull > 50 ? '#3f7031' : p.hull > 25 ? '#c98f2e' : '#a83226';
  ctx.fillRect(tx + 81, y - 10, 148 * Math.max(0, p.hull / 100), 11);
  ctx.strokeStyle = '#2e2118';
  ctx.lineWidth = 1;
  ctx.strokeRect(tx + 80, y - 11, 150, 13);
  ctx.fillStyle = '#2e2118';
  ctx.font = '12px Georgia, serif';
  ctx.fillText(`${Math.ceil(p.hull)}`, tx + 234, y);
  y += 26;

  const row = (label, value) => {
    ctx.fillStyle = '#2e2118';
    ctx.font = '13px Georgia, serif';
    ctx.fillText(label, tx, y);
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(String(value), PANEL_X + PANEL_W - 18, y);
    ctx.textAlign = 'left';
    y += 22;
  };
  row('Awak', `${p.crew} pelaut`);
  row('Emas', `${p.gold} keping`);
  row('Meriam', `${effectiveGuns(p)} / ${p.guns} per sisi`);
  row('Layar', sailName(p.sail));
  row('Skor', state.score);

  y += 6;
  // Cargo hold.
  ctx.fillStyle = '#2e2118';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('Muatan', tx, y);
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${cargoLoad(p)} / ${CARGO_CAPACITY}`, PANEL_X + PANEL_W - 18, y);
  ctx.textAlign = 'left';
  y += 20;
  for (const g of GOODS) {
    ctx.fillStyle = '#2e2118';
    ctx.font = '13px Georgia, serif';
    ctx.fillText(`${g.name}`, tx, y);
    ctx.textAlign = 'right';
    ctx.fillText(`× ${p.cargo[g.key]}`, PANEL_X + PANEL_W - 18, y);
    ctx.textAlign = 'left';
    y += 19;
  }
  ctx.fillStyle = '#2e2118';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('Harta karun', tx, y);
  ctx.textAlign = 'right';
  ctx.fillText(`× ${p.cargo.treasure}`, PANEL_X + PANEL_W - 18, y);
  ctx.textAlign = 'left';
  y += 26;

  drawCompass(ctx, PANEL_X + 72, y + 52, 52, state.wind);
  ctx.fillStyle = '#2e2118';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('Angin', PANEL_X + 140, y + 30);
  ctx.font = '13px Georgia, serif';
  ctx.fillText(state.windName, PANEL_X + 140, y + 50);
  ctx.fillText(`Kekuatan ${Math.round(state.wind.strength * 10) / 10}`, PANEL_X + 140, y + 70);
  ctx.font = 'italic 11px Georgia, serif';
  ctx.fillStyle = '#6d4f2e';
  ctx.fillText('Berlayar searah angin', PANEL_X + 140, y + 88);
  ctx.fillText('lebih cepat.', PANEL_X + 140, y + 102);
  y += 118;

  drawMinimap(ctx, PANEL_X + 20, y, PANEL_W - 40, 150, state);
  y += 168;

  ctx.fillStyle = '#6d4f2e';
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText('Tujuan: gali harta di tanda X.', tx, y);
  ctx.fillText('Q / E meriam, D sandar, F gali.', tx, y + 16);
  ctx.fillText('W / S layar, M suara, P jeda.', tx, y + 32);
  ctx.restore();
}

/** Compass rose with a wind arrow. */
export function drawCompass(ctx, cx, cy, r, wind) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#f4e9c8';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    ctx.fillStyle = i % 2 === 0 ? '#2e2118' : '#8a6a42';
    ctx.beginPath();
    ctx.moveTo(0, -r + 4);
    ctx.lineTo(4, 0);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#2e2118';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('U', 0, -r + 15);
  // Wind arrow: points where the wind blows toward.
  ctx.save();
  ctx.rotate(wind.angle + Math.PI / 2);
  ctx.fillStyle = '#a83226';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.62);
  ctx.lineTo(7, 2);
  ctx.lineTo(-7, 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** The minimap chart: islands, player, enemies, and the X. */
export function drawMinimap(ctx, x, y, w, h, state) {
  ctx.save();
  ctx.fillStyle = '#0d5b66';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  const sx = w / WORLD_W;
  const sy = h / WORLD_H;
  for (const is of state.islands) {
    ctx.fillStyle = '#d9c184';
    ctx.beginPath();
    ctx.arc(x + is.x * sx, y + is.y * sy, Math.max(3, is.r * sx), 0, Math.PI * 2);
    ctx.fill();
  }
  // Treasure X.
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 2;
  const tx = x + state.treasure.x * sx;
  const ty = y + state.treasure.y * sy;
  ctx.beginPath();
  ctx.moveTo(tx - 5, ty - 5);
  ctx.lineTo(tx + 5, ty + 5);
  ctx.moveTo(tx + 5, ty - 5);
  ctx.lineTo(tx - 5, ty + 5);
  ctx.stroke();
  for (const e of state.enemies) {
    ctx.fillStyle = '#ff5a4a';
    ctx.beginPath();
    ctx.arc(x + e.x * sx, y + e.y * sy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // The player as a white arrow.
  const p = state.player;
  ctx.save();
  ctx.translate(x + p.x * sx, y + p.y * sy);
  ctx.rotate(p.angle + Math.PI / 2);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(4, 5);
  ctx.lineTo(-4, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Viewport rectangle.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + state.cam.x * sx, y + state.cam.y * sy, 1000 * sx, 800 * sy);
  ctx.restore();
}

/** The docked trading panel, drawn over the centre of the sea view. */
export function drawDockPanel(ctx, state) {
  const is = state.dockedIsland;
  if (!is) return;
  const w = 460;
  const h = 480;
  const x = (1000 - w) / 2;
  const y = (800 - h) / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 20, 24, 0.55)';
  ctx.fillRect(0, 0, 1000, 800);
  ctx.fillStyle = '#e8d9b0';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#2e2118';
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`Pelabuhan — ${is.name}`, x + 24, y + 36);
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillStyle = '#6d4f2e';
  ctx.fillText(`Emas: ${state.player.gold} keping  •  Awak: ${state.player.crew}  •  Muatan: ${cargoLoad(state.player)} / ${CARGO_CAPACITY}`, x + 24, y + 58);

  const buttons = state.dockButtons = [];
  let by = y + 88;
  const addButton = (label, action) => {
    buttons.push({ x: x + 24, y: by - 18, w: w - 48, h: 26, label, action });
    by += 32;
  };
  for (const g of GOODS) {
    const price = priceAt(is, g.key);
    addButton(`Beli 1 ${g.name} — ${price} emas  (punya ${state.player.cargo[g.key]})`, `buy:${g.key}`);
    addButton(`Jual 1 ${g.name} — ${price} emas`, `sell:${g.key}`);
  }
  addButton(`Perbaiki lambung (+2 per 1 emas) — lambung ${Math.ceil(state.player.hull)}`, 'repair');
  addButton('Rekrut awak — 5 emas', 'recruit');
  addButton('Beli meriam — 40 emas (+1 per sisi)', 'cannon');
  addButton('Lepas sauh — kembali berlayar', 'leave');

  ctx.font = '13px Georgia, serif';
  for (const b of buttons) {
    const hover = state.input.mouse.x >= b.x && state.input.mouse.x <= b.x + b.w
      && state.input.mouse.y >= b.y && state.input.mouse.y <= b.y + b.h;
    ctx.fillStyle = hover ? '#f4e9c8' : '#d9c184';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 1;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = '#2e2118';
    ctx.fillText(b.label, b.x + 10, b.y + 18);
  }
  ctx.fillStyle = '#6d4f2e';
  ctx.font = 'italic 12px Georgia, serif';
  const msg = state.tradeMsg || 'Harga berubah di tiap pulau — beli murah, jual mahal.';
  ctx.fillText(msg, x + 24, y + h - 16);
  ctx.restore();
}
