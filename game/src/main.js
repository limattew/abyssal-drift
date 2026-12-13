// Entry: canvas, input, the frame loop, and deterministic ?shot scenes
// used for the entry screenshots (start / play / end, seeded).
import { DriftGame } from './game.js';
import { drawScene, drawTitle, drawLedger, W, H } from './render.js';
import { SPECIES } from './fish.js';
import { runSelftest } from './selftest.js';

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1337);
const shot = params.get('shot');
const game = new DriftGame(seed);
const test = runSelftest();
game.selftest = test.label;
window.__selftest = test;
window.__game = game;

function presetCatch(name, kg, value) {
  return { species: SPECIES.find((s) => s.name === name), kg, cm: 90 + Math.round(kg * 2), value };
}

// Screenshot scenes: real game state, arranged deterministically.
function arrangeShot() {
  if (shot === 'start') {
    game.phase = 'title'; game.depth = 640; game.camera = 0;
    game.today = [presetCatch('Neon Lanternfish', 1.1, 31), presetCatch('Copper Viperfish', 3.2, 84), presetCatch('Prism Squid', 11, 297)];
    game.fish = presetCatch('Phantom Angler', 16, 750);
    game.message = '';
  } else if (shot === 'play') {
    game.startDay();
    game.today = [presetCatch('Neon Lanternfish', 1.1, 31), presetCatch('Copper Viperfish', 3.2, 84), presetCatch('Prism Squid', 11, 297)];
    game.phase = 'fight'; game.holding = true;
    if (seed === 4242) {           // deep variant: the deceiver goes slack
      game.fish = presetCatch('Phantom Angler', 17.5, 812);
      game.depth = 2860; game.tension = 24; game.tiers.lure = 1;
      game.message = 'Phantom Angler — it went slack… a trick. Ease off!';
    } else {                        // cover: epic fight in the green
      game.fish = presetCatch('Trench Viper', 25, 618);
      game.depth = 2140; game.tension = 55; game.tiers.lure = 1;
      game.message = 'Hooked: Trench Viper at 2140m! Hold to reel — mind the tension';
    }
    game.camera = Math.max(0, game.depth - 1400);
    game.timeLeft = 96; game.wallet = 486;
  } else if (shot === 'end') {
    game.day = 3; game.wallet = 1240; game.tiers = { winch: 1, line: 1, lure: 1, bait: 0 };
    game.today = [
      presetCatch('Glass Anchovy', 0.4, 15), presetCatch('Neon Lanternfish', 1.1, 31),
      presetCatch('Copper Viperfish', 3.6, 78), presetCatch('Void Jelly', 7.2, 104),
      presetCatch('Abyssal Hatchetfish', 2.1, 168), presetCatch('Prism Squid', 12.4, 322),
      presetCatch('Trench Viper', 25, 618),
    ];
    game.timeLeft = 0;
    game.endDay();
    game.wallet = 1240;             // endDay banked the catch; show the shop purse
  }
}
if (shot) arrangeShot();

const keys = new Set();
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === ' ') { e.preventDefault(); if (game.phase === 'ledger') game.nextDay(); else game.press(); }
  if (k === 'm') game.sound.muted = !game.sound.muted;
  if (k === 'escape' && game.phase !== 'title') game.phase = 'title';
  if (game.phase === 'ledger' && ['1', '2', '3', '4'].includes(k)) game.buy(Number(k) - 1);
  if (k === 'enter' && game.phase === 'ledger') game.nextDay();
});
addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase());
  if (e.key === ' ') game.release();
});

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener('pointerdown', (e) => {
  const p = canvasPos(e);
  if (game.phase === 'ledger') {
    const hit = game.shopRects.find((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
    if (hit) { game.buy(hit.index); return; }
    game.nextDay(); return;
  }
  game.press();
});
addEventListener('pointerup', () => game.release());
canvas.addEventListener('pointermove', (e) => {
  if (game.phase === 'aim') game.hookX = Math.max(430, Math.min(1080, canvasPos(e).x));
});

let last = performance.now(), frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) game.update(dt, keys);
  const t = shot ? 3.7 : now / 1000;
  if (game.phase === 'title') drawTitle(ctx, game, t);
  else if (game.phase === 'ledger') drawLedger(ctx, game, t);
  else drawScene(ctx, game, t);
  frames++;
  if (shot && frames >= 3) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
