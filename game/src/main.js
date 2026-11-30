// main.js — the game loop and states: title, sailing, docked, sunk, won.
// Owns the shared state object every module reads and mutates.
import { makeRng, makeWind, updateWind, windName, WORLD_W, WORLD_H, clamp, dist } from './world.js';
import { makeInput, keyPressed, endFrame } from './input.js';
import { drawSea, drawShoreFoam } from './sea.js';
import { makePlayerShip, updatePlayerShip, cargoLoad } from './ship.js';
import { drawShip, drawTreasureX, drawCoin } from './render.js';
import { fireBroadside, updateBalls, drawFiringArcs, drawBalls } from './cannon.js';
import { updateEnemy, spawnEnemyAtHorizon, pruneEnemies } from './enemy.js';
import { makeIslands, nearestDockableIsland, collideIslands, drawIsland } from './islands.js';
import { buyGood, sellGood, repairHull, recruitCrew, buyCannon, scoreOf } from './cargo.js';
import { drawHud, drawDockPanel, PANEL_X, VIEW_W, VIEW_H } from './hud.js';
import { ensureAudio, playBoom, playSplash, playCoin, playClick, playHit, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const input = makeInput(canvas);
const rng = makeRng(20261130);

const state = {
  mode: 'title', // title | play | dock | over | win
  time: 0,
  score: 0,
  sunkCount: 0,
  wind: makeWind(rng),
  windName: 'Utara',
  islands: makeIslands(),
  player: makePlayerShip(WORLD_W / 2, WORLD_H / 2 + 500),
  enemies: [],
  balls: [],
  splashes: [],
  smokes: [],
  coins: [],
  cam: { x: 0, y: 0 },
  treasure: { x: 1800 + 190, y: 1300 + 60, dug: false },
  message: '',
  messageT: 0,
  lastFiredSide: 'starboard',
  lastFiredT: 9,
  dockedIsland: null,
  dockButtons: [],
  tradeMsg: '',
  shake: 0,
  spawnT: 6,
  scene: params.get('scene') || '',
  input,
};

function resetVoyage() {
  const p = state.player;
  Object.assign(p, makePlayerShip(WORLD_W / 2, WORLD_H / 2 + 500));
  state.enemies = [];
  state.balls = [];
  state.splashes = [];
  state.smokes = [];
  state.coins = [];
  state.sunkCount = 0;
  state.score = 0;
  state.treasure.dug = false;
  state.mode = 'play';
  state.message = 'Angkat sauh! Ikuti angin, cari tanda X.';
  state.messageT = 4;
}

/** Deterministic setups for screenshots: still real renders of the game. */
function applyScene() {
  const p = state.player;
  if (state.scene === 'battle') {
    state.mode = 'play';
    p.x = 1500; p.y = 1350; p.angle = -0.5; p.sail = 3; p.speed = 90;
    state.wind.angle = -0.6;
    state.wind.strength = 0.8;
    const e = { kind: 'enemy', name: 'Gagak Hitam', x: 1560, y: 1080, angle: 2.6, speed: 70, hull: 44, maxHull: 44, sail: 2, fireCooldown: 0.5, fireSide: 'port', sinking: false, sinkT: 0, bob: 1.2, aggro: true };
    state.enemies = [e];
    state.lastFiredSide = 'starboard';
    state.lastFiredT = 0.2;
    state.balls = [
      { x: 1520, y: 1240, vx: 300, vy: -290, travelled: 60, range: 270, fromPlayer: true, damage: 12 },
      { x: 1540, y: 1210, vx: 320, vy: -270, travelled: 90, range: 270, fromPlayer: true, damage: 12 },
    ];
    state.splashes = [{ x: 1580, y: 1150, r: 6, life: 0.4, max: 0.5 }];
    state.smokes = [{ x: 1510, y: 1290, r: 10, life: 0.7, max: 0.9 }];
    state.message = 'Gagak Hitam di haluan! Meriam siap!';
    state.messageT = 9;
  } else if (state.scene === 'port') {
    state.mode = 'dock';
    p.x = 620 + 190; p.y = 520 + 40; p.angle = 0.4; p.sail = 0; p.speed = 0;
    p.gold = 132; p.crew = 14; p.cargo = { rum: 8, spice: 5, silk: 2, treasure: 0 };
    state.dockedIsland = state.islands[0];
    state.tradeMsg = 'Rempah murah di sini — beli sekarang, jual di Pulau Sutra.';
  } else if (state.scene === 'treasure') {
    state.mode = 'play';
    p.x = 1978; p.y = 1352; p.angle = -2.2; p.sail = 0; p.speed = 0;
    p.gold = 210;
    state.treasure.x = 1990; state.treasure.y = 1360;
    state.message = 'Tanda X di depan! Tekan F untuk menggali.';
    state.messageT = 9;
  } else if (state.scene === 'sail') {
    state.mode = 'play';
    p.x = 1500; p.y = 1400; p.angle = -1.1; p.sail = 3; p.speed = 110;
    state.wind.angle = -1.2;
    state.wind.strength = 0.9;
    const e = { kind: 'enemy', name: 'Hiu Karang', x: 2050, y: 900, angle: 2.2, speed: 60, hull: 44, maxHull: 44, sail: 2, fireCooldown: 2, fireSide: 'port', sinking: false, sinkT: 0, bob: 0.4, aggro: false };
    state.enemies = [e];
    state.message = 'Angin bagus — layar penuh, haluan utara.';
    state.messageT = 9;
  }
  state.score = scoreOf(state);
}

function update(dt) {
  state.time += dt;
  state.lastFiredT += dt;
  if (state.messageT > 0) state.messageT -= dt;
  state.shake = Math.max(0, state.shake - dt * 20);
  updateWind(state.wind, dt, rng);
  state.windName = windName(state.wind.angle);
  state.score = scoreOf(state);

  if (state.mode === 'title') {
    if (keyPressed(input, 'enter', ' ') || input.mouse.clicked) {
      ensureAudio();
      playClick();
      resetVoyage();
    }
    return;
  }
  if (state.mode === 'over' || state.mode === 'win') {
    if (keyPressed(input, 'r', 'enter', ' ')) {
      playClick();
      resetVoyage();
    }
    return;
  }
  if (keyPressed(input, 'p')) {
    state.mode = state.mode === 'play' ? 'paused' : 'play';
    return;
  }
  if (state.mode === 'paused') return;
  if (keyPressed(input, 'm')) toggleMute();

  const p = state.player;
  if (state.mode === 'dock') {
    handleDockClicks();
    if (keyPressed(input, 'd', 'escape')) {
      state.mode = 'play';
      state.dockedIsland = null;
      state.message = 'Lepas sauh — selamat berlayar!';
      state.messageT = 2.5;
    }
    return;
  }

  // Sailing.
  updatePlayerShip(p, input, state.wind, dt);
  collideIslands(state.islands, p);

  // Demo scene: keep the battle alive so the screenshot always catches
  // cannonballs in flight, smoke, and a bright firing arc.
  if (state.scene === 'battle') {
    state.sceneT = (state.sceneT ?? 0) - dt;
    if (state.sceneT <= 0) {
      if (fireBroadside(state, p, 'starboard')) playBoom();
      for (const e of state.enemies) e.fireCooldown = 0.05;
      state.sceneT = 1.5;
    }
  }

  if (keyPressed(input, 'q')) {
    if (fireBroadside(state, p, 'port')) playBoom();
  }
  if (keyPressed(input, 'e')) {
    if (fireBroadside(state, p, 'starboard')) playBoom();
  }
  if (keyPressed(input, 'd')) {
    const is = nearestDockableIsland(state.islands, p);
    if (is && p.speed < 45) {
      state.mode = 'dock';
      state.dockedIsland = is;
      state.tradeMsg = '';
      playClick();
    } else if (is) {
      state.message = 'Terlalu cepat untuk sandar — turunkan layar!';
      state.messageT = 2;
    }
  }
  if (keyPressed(input, 'f')) {
    if (!state.treasure.dug && dist(p.x, p.y, state.treasure.x, state.treasure.y) < 70) {
      state.treasure.dug = true;
      p.cargo.treasure = 1;
      p.gold += 300;
      playCoin();
      state.mode = 'win';
      state.message = '';
    } else if (!state.treasure.dug) {
      state.message = 'Belum di tanda X — lihat peta kecil di panel.';
      state.messageT = 2;
    }
  }

  // Enemies arrive from the horizon.
  state.spawnT -= dt;
  if (state.spawnT <= 0 && state.enemies.length < 3 && state.scene === '') {
    spawnEnemyAtHorizon(state, rng);
    state.spawnT = 22 + rng() * 14;
  }
  for (const e of state.enemies) updateEnemy(state, e, dt);
  pruneEnemies(state);

  // Cannonballs, splashes, smoke.
  const ballsBefore = state.balls.length;
  updateBalls(state, dt);
  if (state.balls.length < ballsBefore && state.mode === 'play') {
    // A ball ended: splash sound if it was near the player.
    playSplash();
  }
  if (p.hull < 100 && state._lastHull !== p.hull && state._lastHull !== undefined) playHit();
  state._lastHull = p.hull;

  // Coins drift and get collected.
  for (const c of state.coins) {
    if (dist(p.x, p.y, c.x, c.y) < 40) {
      c.dead = true;
      p.gold += c.value;
      playCoin();
    }
  }
  state.coins = state.coins.filter((c) => !c.dead);

  // Camera follows the player, clamped to the world.
  state.cam.x = clamp(p.x - 500, 0, WORLD_W - 1000);
  state.cam.y = clamp(p.y - 400, 0, WORLD_H - 800);
}

function handleDockClicks() {
  if (!input.mouse.clicked) return;
  for (const b of state.dockButtons) {
    if (input.mouse.x >= b.x && input.mouse.x <= b.x + b.w
      && input.mouse.y >= b.y && input.mouse.y <= b.y + b.h) {
      const is = state.dockedIsland;
      if (b.action === 'leave') {
        state.mode = 'play';
        state.dockedIsland = null;
        state.tradeMsg = '';
      } else if (b.action === 'repair') state.tradeMsg = repairHull(state);
      else if (b.action === 'recruit') state.tradeMsg = recruitCrew(state);
      else if (b.action === 'cannon') state.tradeMsg = buyCannon(state);
      else if (b.action.startsWith('buy:')) state.tradeMsg = buyGood(state, is, b.action.slice(4));
      else if (b.action.startsWith('sell:')) state.tradeMsg = sellGood(state, is, b.action.slice(5));
      playClick();
      break;
    }
  }
}

function render() {
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  const cam = state.cam;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, PANEL_X, VIEW_H);
  ctx.clip();
  ctx.translate(-cam.x, -cam.y);
  drawSea(ctx, cam, PANEL_X, VIEW_H, state.time, state.islands);
  for (const is of state.islands) {
    drawShoreFoam(ctx, is, state.time);
    drawIsland(ctx, is, state.time);
  }
  if (!state.treasure.dug) drawTreasureX(ctx, state.treasure.x, state.treasure.y, state.time);
  for (const c of state.coins) drawCoin(ctx, c.x, c.y, state.time);
  drawFiringArcs(ctx, state.player, state, state.time);
  for (const e of state.enemies) {
    if (!e.sinking || e.sinkT < 1.2) {
      ctx.save();
      if (e.sinking) ctx.globalAlpha = Math.max(0, 1 - e.sinkT / 1.2);
      drawShip(ctx, e.x, e.y, e.angle, 'enemy', e.sail, state.time, e.bob);
      ctx.restore();
      // Enemy name and hull bar above the ship.
      ctx.fillStyle = 'rgba(20, 16, 12, 0.8)';
      ctx.font = 'bold 11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(e.name, e.x, e.y - 52);
      ctx.fillStyle = '#fff';
      ctx.fillRect(e.x - 22, e.y - 48, 44, 5);
      ctx.fillStyle = '#a83226';
      ctx.fillRect(e.x - 21, e.y - 47, 42 * Math.max(0, e.hull / e.maxHull), 3);
    }
  }
  drawShip(ctx, state.player.x, state.player.y, state.player.angle, 'player', state.player.sail, state.time);
  drawBalls(ctx, state);
  ctx.restore();

  // Dock hint when near a port.
  if (state.mode === 'play') {
    const is = nearestDockableIsland(state.islands, state.player);
    if (is) {
      ctx.fillStyle = 'rgba(20, 24, 20, 0.75)';
      ctx.fillRect(24, VIEW_H - 52, 330, 30);
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Tekan D untuk sandar di ${is.name}`, 36, VIEW_H - 32);
    }
  }

  // Toast message.
  if (state.messageT > 0 && state.message) {
    ctx.fillStyle = 'rgba(20, 24, 20, 0.75)';
    const w = ctx.measureText(state.message).width + 28;
    ctx.fillRect(24, 18, Math.min(w, 900), 30);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(state.message, 38, 38);
  }

  drawHud(ctx, state);
  if (state.mode === 'dock') drawDockPanel(ctx, state);

  if (state.mode === 'title') drawTitle(ctx);
  if (state.mode === 'paused') drawCenterCard(ctx, 'Jeda', 'Tekan P untuk lanjut berlayar.');
  if (state.mode === 'over') {
    drawCenterCard(ctx, 'Kapal Tenggelam!', `Skor akhir: ${state.score}  •  Kapal ditenggelamkan: ${state.sunkCount}\nTekan R untuk berlayar lagi.`);
  }
  if (state.mode === 'win') {
    drawCenterCard(ctx, 'Harta Ditemukan!', `Emas: ${state.player.gold}  •  Harta karun: 1  •  Skor: ${state.score}\nTekan R untuk pelayaran baru.`);
  }
  ctx.restore();
}

function drawTitle(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 26, 30, 0.72)';
  ctx.fillRect(0, 0, PANEL_X, VIEW_H);
  ctx.fillStyle = '#f4e9c8';
  ctx.textAlign = 'center';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('BAJAK LAUT', 500, 250);
  ctx.fillText('NUSANTARA', 500, 312);
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(300, 340);
  ctx.lineTo(700, 340);
  ctx.stroke();
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillStyle = '#d9c184';
  ctx.fillText('Angin, meriam, rempah — dan harta di tanda X.', 500, 378);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#f4e9c8';
  ctx.fillText('WASD / panah — kemudi & layar    •    Q / E — meriam kiri / kanan', 500, 440);
  ctx.fillText('D — sandar di pelabuhan    •    F — gali harta    •    M — suara', 500, 466);
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillStyle = '#ffd34d';
  ctx.fillText('Tekan Enter atau klik untuk berlayar', 500, 520 + Math.sin(state.time * 2) * 4);
  ctx.restore();
}

function drawCenterCard(ctx, title, body) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 26, 30, 0.6)';
  ctx.fillRect(0, 0, PANEL_X, VIEW_H);
  ctx.fillStyle = '#e8d9b0';
  const w = 480;
  const h = 190;
  const x = (PANEL_X - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#2e2118';
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(title, PANEL_X / 2, y + 52);
  ctx.font = '15px Georgia, serif';
  for (const [i, line] of body.split('\n').entries()) {
    ctx.fillText(line, PANEL_X / 2, y + 96 + i * 26);
  }
  ctx.restore();
}

// Boot: apply the demo scene (if any), then run.
applyScene();
if (state.scene === '') state.mode = 'title';

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  endFrame(input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A hook the screenshot driver uses to know the game is ready.
window.__gameReady = true;
