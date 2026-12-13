// All drawing: a brass platform over a glowing trench. Canvas vectors only,
// no images, so screenshots stay crisp and the folder stays tiny.
import { clamp, lerp } from './rng.js';

export const W = 1280, H = 800;
const SURFACE = 148;              // y of the waterline
const money = (n) => '$' + Math.round(n).toLocaleString('en-US');

function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.fillStyle = `rgba(4,12,28,${alpha})`;
  ctx.strokeStyle = 'rgba(94,234,212,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
}
function text(ctx, s, x, y, size, color = '#e2f3ff', align = 'left', weight = 600) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// Screen y for a depth, given the camera follows the hook once it is deep.
export function depthY(state, depth) {
  const cam = state.camera;                       // depth shown at waterline
  return SURFACE + (depth - cam) * 0.16;
}

function water(ctx, state, t) {
  const g = ctx.createLinearGradient(0, SURFACE, 0, H);
  const deep = clamp(state.camera / 4200, 0, 1);
  g.addColorStop(0, deep > 0.4 ? '#071a3a' : '#0a2a52');
  g.addColorStop(0.45, '#061631');
  g.addColorStop(1, '#01030a');
  ctx.fillStyle = g; ctx.fillRect(0, SURFACE, W, H - SURFACE);
  // light rays near the surface
  if (state.camera < 900) {
    ctx.save(); ctx.globalAlpha = 0.10 * (1 - state.camera / 900);
    ctx.fillStyle = '#7dd3fc';
    for (let i = 0; i < 7; i++) {
      const x = 120 + i * 170 + Math.sin(t * 0.4 + i) * 18;
      ctx.beginPath(); ctx.moveTo(x, SURFACE); ctx.lineTo(x + 46, SURFACE);
      ctx.lineTo(x + 150, H); ctx.lineTo(x + 30, H); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  // depth bands + labels on the left ruler
  ctx.strokeStyle = 'rgba(125,211,252,0.13)'; ctx.lineWidth = 1;
  for (let d = Math.ceil(state.camera / 500) * 500; d <= state.camera + 4200; d += 500) {
    const y = depthY(state, d);
    if (y < SURFACE || y > H) continue;
    ctx.beginPath(); ctx.moveTo(64, y); ctx.lineTo(W - 24, y); ctx.stroke();
    text(ctx, d + 'm', 58, y, 12, 'rgba(186,230,253,0.75)', 'right', 500);
  }
  // marine snow + bubbles (seeded positions, drift by time)
  for (const p of state.particles) {
    const y = SURFACE + ((p.y + t * p.speed) % (H - SURFACE));
    ctx.fillStyle = p.bubble ? 'rgba(165,243,252,0.5)' : 'rgba(226,243,255,0.35)';
    ctx.beginPath(); ctx.arc(p.x + Math.sin(t + p.y) * 6, y, p.r, 0, 7); ctx.fill();
  }
  // hydrothermal vent glow at the trench floor when deep
  if (state.camera > 2600) {
    const y = depthY(state, 5000);
    const vg = ctx.createRadialGradient(980, y, 10, 980, y, 340);
    vg.addColorStop(0, 'rgba(249,115,22,0.5)'); vg.addColorStop(1, 'rgba(249,115,22,0)');
    ctx.fillStyle = vg; ctx.fillRect(560, y - 340, 720, 380);
  }
}

function platform(ctx, state, t) {
  // sky strip + brass deck
  const sky = ctx.createLinearGradient(0, 0, 0, SURFACE);
  sky.addColorStop(0, '#0b1e3f'); sky.addColorStop(1, '#123a63');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, SURFACE);
  ctx.fillStyle = '#fbbf24';
  for (let i = 0; i < 40; i++) { const x = (i * 173) % W; ctx.globalAlpha = 0.35 + 0.3 * Math.sin(t * 2 + i); ctx.fillRect(x, (i * 37) % 70 + 8, 2, 2); }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#8a5a2b'; ctx.fillRect(0, SURFACE - 26, W, 26);
  ctx.fillStyle = '#c98a3d'; ctx.fillRect(0, SURFACE - 26, W, 6);
  ctx.fillStyle = '#5f3c1a';
  for (let x = 24; x < W; x += 72) ctx.fillRect(x, SURFACE - 18, 8, 12);
  // crane mast + boom reaching over the water
  const mx = 300;
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(mx, SURFACE - 24); ctx.lineTo(mx, 34); ctx.lineTo(state.hookX, 30); ctx.stroke();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(217,164,65,0.7)';
  ctx.beginPath(); ctx.moveTo(mx, 60); ctx.lineTo(state.hookX, 30); ctx.stroke();
  // winch drum + cabin lamp
  ctx.fillStyle = '#374151'; ctx.beginPath(); ctx.arc(mx + 44, SURFACE - 44, 22, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(mx + 44, SURFACE - 44, 15, t * 2, t * 2 + 4.4); ctx.stroke();
  ctx.fillStyle = '#fef08a'; ctx.shadowColor = '#fde047'; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.arc(150, 74, 9, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = '#1f2937'; ctx.fillRect(104, 84, 96, 40);
  ctx.fillStyle = '#fde68a'; ctx.fillRect(118, 94, 26, 18); ctx.fillRect(156, 94, 26, 18);
  // waves
  ctx.strokeStyle = 'rgba(125,211,252,0.8)'; ctx.lineWidth = 2.5; ctx.beginPath();
  for (let x = 0; x <= W; x += 16) { const y = SURFACE + Math.sin(x * 0.03 + t * 2.4) * 3; x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.stroke();
}

// One glowing fish silhouette; shape varies a little by archetype.
export function drawFish(ctx, x, y, species, t, scale = 1, flip = 1) {
  const s = species.size * 34 * scale;
  const hue = species.hue;
  ctx.save(); ctx.translate(x, y); ctx.scale(flip, 1);
  ctx.shadowColor = `hsl(${hue} 95% 65%)`; ctx.shadowBlur = 22;
  const body = ctx.createLinearGradient(-s, 0, s, 0);
  body.addColorStop(0, `hsl(${hue} 85% 38%)`); body.addColorStop(1, `hsl(${hue} 95% 62%)`);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(s, 0);
  ctx.quadraticCurveTo(s * 0.25, -s * 0.52, -s * 0.62, -s * 0.2);
  ctx.quadraticCurveTo(-s * 0.95, 0, -s * 0.62, s * 0.2);
  ctx.quadraticCurveTo(s * 0.25, s * 0.52, s, 0);
  ctx.fill();
  // tail fin, wagging
  const wag = Math.sin(t * 7) * s * 0.18;
  ctx.beginPath(); ctx.moveTo(-s * 0.6, 0); ctx.lineTo(-s * 1.25, -s * 0.5 + wag);
  ctx.lineTo(-s * 1.1, wag * 0.4); ctx.lineTo(-s * 1.25, s * 0.5 + wag); ctx.closePath(); ctx.fill();
  // dorsal fin + gill arc
  ctx.beginPath(); ctx.moveTo(-s * 0.1, -s * 0.34); ctx.lineTo(s * 0.22, -s * 0.78); ctx.lineTo(s * 0.42, -s * 0.3); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = `hsla(${hue} 95% 80% / 0.8)`; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(s * 0.38, 0, s * 0.3, -1.1, 1.1); ctx.stroke();
  // photophores down the flank
  ctx.fillStyle = '#fef9c3';
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(s * 0.5 - i * s * 0.19, s * 0.14, 2.6, 0, 7); ctx.fill(); }
  // eye + teeth for the scary ones
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 0.68, -s * 0.12, s * 0.09, 0, 7); ctx.fill();
  ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(s * 0.7, -s * 0.12, s * 0.045, 0, 7); ctx.fill();
  if (species.style === 'diver' || species.style === 'deceiver') {
    ctx.fillStyle = '#f8fafc';
    for (let i = 0; i < 5; i++) { const tx = s * (0.98 - i * 0.11); ctx.beginPath(); ctx.moveTo(tx, s * 0.05); ctx.lineTo(tx - 4, s * 0.05); ctx.lineTo(tx - 2, s * 0.2); ctx.closePath(); ctx.fill(); }
  }
  if (species.name.includes('Angler') || species.name.includes('Larva')) {
    ctx.strokeStyle = `hsl(${hue} 95% 70%)`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(s * 0.55, -s * 0.3); ctx.quadraticCurveTo(s * 1.05, -s * 0.95, s * 1.3, -s * 0.55); ctx.stroke();
    ctx.fillStyle = '#fef08a'; ctx.shadowColor = '#fde047'; ctx.shadowBlur = 26;
    ctx.beginPath(); ctx.arc(s * 1.3, -s * 0.5, 7 + Math.sin(t * 5) * 1.6, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  }
  if (species.name.includes('Jelly')) {
    ctx.strokeStyle = `hsla(${hue} 90% 75% / 0.75)`; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-s * 0.5 + i * s * 0.2, s * 0.25); ctx.quadraticCurveTo(-s * 0.55 + i * s * 0.2 + Math.sin(t * 3 + i) * 8, s * 0.85, -s * 0.45 + i * s * 0.2, s * 1.25); ctx.stroke(); }
  }
  if (species.name.includes('Squid')) {
    ctx.strokeStyle = `hsla(${hue} 90% 75% / 0.8)`; ctx.lineWidth = 4;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-s * 0.62, -s * 0.18 + i * s * 0.09); ctx.quadraticCurveTo(-s * 1.3, -s * 0.3 + i * s * 0.16 + Math.sin(t * 4 + i) * 7, -s * 1.65, -s * 0.1 + i * s * 0.14); ctx.stroke(); }
  }
  ctx.restore();
}

function ambientFish(ctx, state, t) {
  for (const a of state.ambient) {
    const y = depthY(state, a.depth);
    if (y < SURFACE + 16 || y > H - 8) continue;
    const x = ((a.x + t * a.speed) % (W + 260)) - 130;
    ctx.save(); ctx.globalAlpha = a.alpha;
    drawFish(ctx, a.speed > 0 ? x : W - x, y + Math.sin(t * 1.4 + a.phase) * 7, a.species, t + a.phase, 0.8, a.speed > 0 ? 1 : -1);
    ctx.restore();
  }
}

function lineAndHook(ctx, state, t) {
  const topX = state.hookX, topY = 30;
  const hx = state.hookX + state.sway, hy = depthY(state, state.depth);
  const tension = state.tension;
  ctx.strokeStyle = tension > 82 ? '#f87171' : 'rgba(226,243,255,0.92)';
  ctx.lineWidth = tension > 82 ? 2.6 : 1.8;
  ctx.beginPath(); ctx.moveTo(topX, topY);
  const sag = state.phase === 'fight' ? 4 : 26;
  ctx.quadraticCurveTo((topX + hx) / 2 + Math.sin(t * 2) * 4, (topY + hy) / 2, hx, hy + sag * 0.1);
  ctx.stroke();
  // lure glow + hook
  ctx.fillStyle = '#fef08a'; ctx.shadowColor = '#facc15'; ctx.shadowBlur = 20;
  ctx.beginPath(); ctx.arc(hx, hy, 6, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(hx + 4, hy + 12, 8, Math.PI * 0.15, Math.PI * 1.45); ctx.stroke();
  return { hx, hy };
}

function hud(ctx, state) {
  panel(ctx, 18, 14, 430, 54);
  text(ctx, `DAY ${state.day}`, 36, 41, 22, '#fde68a', 'left', 800);
  const mm = Math.max(0, Math.floor(state.timeLeft / 60)), ss = Math.max(0, Math.floor(state.timeLeft % 60));
  text(ctx, `⏱ ${mm}:${String(ss).padStart(2, '0')}`, 150, 41, 22, state.timeLeft < 25 ? '#fca5a5' : '#e2f3ff', 'left', 700);
  text(ctx, `WALLET ${money(state.wallet)}`, 262, 41, 20, '#6ee7b7', 'left', 800);
  // depth readout
  panel(ctx, W - 238, 14, 220, 54);
  text(ctx, `DEPTH ${Math.round(state.depth)}m`, W - 128, 34, 21, '#7dd3fc', 'center', 800);
  text(ctx, `lure max ${state.lureMax}m`, W - 128, 56, 13, '#bae6fd', 'center', 500);
  // mini ledger strip: counted catch + day's worth, always on screen
  panel(ctx, W - 392, H - 66, 374, 50, 0.85);
  text(ctx, `🐟 CATCH ${state.today.length}`, W - 372, H - 41, 20, '#e2f3ff', 'left', 800);
  text(ctx, `TODAY ${money(state.todayValue)}`, W - 36, H - 41, 20, '#fde68a', 'right', 800);
  // gear line bottom-left
  panel(ctx, 18, H - 66, 470, 50, 0.8);
  text(ctx, `Winch ×${state.gear.winch} · Line ${state.gear.lineKg}kg · Bait +${Math.round(state.gear.rare * 100)}%`, 36, H - 41, 16, '#cbd5e1', 'left', 600);
  if (state.message) {
    panel(ctx, W / 2 - 330, 84, 660, 46, 0.82);
    text(ctx, state.message, W / 2, 107, 20, '#fef9c3', 'center', 700);
  }
}

function tensionBar(ctx, state) {
  const x = W / 2 - 260, y = H - 118, w = 520, h = 22;
  panel(ctx, x - 14, y - 34, w + 28, 72, 0.85);
  text(ctx, 'LINE TENSION — hold to reel, release to give line', W / 2, y - 16, 14, '#bae6fd', 'center', 700);
  ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill();
  ctx.fillStyle = 'rgba(74,222,128,0.55)'; ctx.fillRect(x + w * 0.3, y, w * 0.4, h);
  const t = clamp(state.tension, 0, 100);
  ctx.fillStyle = t > 82 || t < 12 ? '#ef4444' : t >= 30 && t <= 70 ? '#22c55e' : '#f59e0b';
  ctx.beginPath(); ctx.roundRect(x, y, w * t / 100, h, 9); ctx.fill();
  text(ctx, `${Math.round(t)}`, x + w + 4, y + h / 2, 16, '#fff', 'left', 800);
}

function chargeBar(ctx, state) {
  const x = W / 2 - 220, y = H - 118, w = 440;
  panel(ctx, x - 14, y - 34, w + 28, 72, 0.85);
  text(ctx, `CAST POWER → target ${Math.round(state.charge * state.lureMax)}m  (release to drop)`, W / 2, y - 16, 14, '#bae6fd', 'center', 700);
  ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(x, y, w, 22, 9); ctx.fill();
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#38bdf8'); g.addColorStop(0.6, '#a78bfa'); g.addColorStop(1, '#f472b6');
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, w * state.charge, 22, 9); ctx.fill();
}

export function drawScene(ctx, state, t) {
  water(ctx, state, t);
  platform(ctx, state, t);
  ambientFish(ctx, state, t);
  const { hx, hy } = lineAndHook(ctx, state, t);
  // the fish on the line (or circling the lure while it decides)
  if (state.fish) {
    const f = state.fish;
    if (state.phase === 'wait') {
      const orbit = state.biteIn < 0.9 ? 46 : 120;
      drawFish(ctx, hx + Math.cos(t * 2.2) * orbit, hy + 16 + Math.sin(t * 3.1) * 12, f.species, t, 1, Math.sin(t * 2.2) > 0 ? -1 : 1);
    } else if (state.phase === 'fight' || state.phase === 'caught') {
      const thrash = state.phase === 'fight' ? Math.sin(t * 11) * 10 : 0;
      drawFish(ctx, hx + 44 + thrash, hy + 26, f.species, t, 1.15, -1);
      if (state.phase === 'fight') {
        ctx.strokeStyle = 'rgba(186,230,253,0.65)'; ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(hx + 44, hy + 26, 52 + i * 20 + Math.sin(t * 6 + i) * 5, 0.4, 2.4); ctx.stroke(); }
      }
    }
  }
  if (state.biteFlash > 0) {
    text(ctx, '!', hx + 30, hy - 56, 64, '#fde047', 'center', 900);
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(hx, hy, 34 + (0.35 - state.biteFlash) * 90, 0, 7); ctx.stroke();
  }
  hud(ctx, state);
  if (state.phase === 'fight') tensionBar(ctx, state);
  if (state.phase === 'aim' && state.charging) chargeBar(ctx, state);
  if (state.banner) {
    panel(ctx, W / 2 - 360, 150, 720, 92, 0.9);
    text(ctx, state.banner.title, W / 2, 182, 34, '#fde68a', 'center', 900);
    text(ctx, state.banner.sub, W / 2, 218, 20, '#e2f3ff', 'center', 600);
  }
}

export function drawTitle(ctx, state, t) {
  drawScene(ctx, state, t);
  ctx.fillStyle = 'rgba(1,4,14,0.42)'; ctx.fillRect(0, 0, W, H);
  // giant angler silhouette behind the title
  const giant = { name: 'Phantom Angler', style: 'deceiver', hue: 45, size: 3.4 };
  ctx.save(); ctx.globalAlpha = 0.92;
  drawFish(ctx, W / 2 + 300, 470 + Math.sin(t * 1.2) * 12, giant, t, 1.5, -1);
  ctx.restore();
  text(ctx, 'ABYSSAL DRIFT', W / 2, 238, 86, '#f0f9ff', 'center', 900);
  text(ctx, 'deep-sea fishing · ten species · one brass platform · 180 seconds a day', W / 2, 300, 22, '#bae6fd', 'center', 600);
  panel(ctx, W / 2 - 390, 338, 780, 150, 0.86);
  const lines = [
    'HOLD mouse to charge a cast — release to drop the lure (A/D sway the line)',
    'When “!” flashes, CLICK within a blink to hook. Then HOLD to reel:',
    'keep tension in the green — 100 snaps the line, 0 lets it slip away.',
    'Sell the day in the ledger, upgrade winch / line / lure / bait, go deeper.',
  ];
  lines.forEach((s, i) => text(ctx, s, W / 2, 372 + i * 32, 19, '#e2f3ff', 'center', 600));
  text(ctx, '▶  CLICK OR PRESS SPACE TO FISH', W / 2, 548, 30, '#fde047', 'center', 900);
  text(ctx, `selftest ${state.selftest}`, W - 24, 96, 14, '#6ee7b7', 'right', 700);
}

export function drawLedger(ctx, state, t) {
  drawScene(ctx, state, t);
  ctx.fillStyle = 'rgba(1,4,14,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 150, 96, 980, 560, 0.94);
  text(ctx, `⚓ DAY ${state.day} LEDGER & HARBOUR SHOP`, W / 2, 140, 36, '#fde68a', 'center', 900);
  const rows = state.today.slice(-7);
  if (!rows.length) text(ctx, 'No catch today — the trench keeps its secrets.', 210, 210, 20, '#cbd5e1', 'left', 600);
  rows.forEach((c, i) => {
    const y = 196 + i * 34;
    drawFish(ctx, 238, y, c.species, t + i, 0.42, 1);
    text(ctx, c.species.name, 292, y, 19, '#e2f3ff', 'left', 700);
    text(ctx, `${c.kg}kg · ${c.cm}cm`, 545, y, 17, '#94a3b8', 'left', 500);
    text(ctx, money(c.value), 730, y, 19, '#6ee7b7', 'right', 800);
  });
  const ly = 196 + Math.max(rows.length, 1) * 34 + 16;
  text(ctx, `Catch ${state.today.length} fish · gross ${money(state.todayValue)} · harbour fee −$50 · net ${money(state.todayValue - 50)}`, 210, ly, 20, '#fde68a', 'left', 800);
  text(ctx, `Wallet ${money(state.wallet)}`, 1070, ly, 22, '#6ee7b7', 'right', 900);
  // shop cards (rects registered for clicks)
  state.shopRects = [];
  state.shop.forEach((item, i) => {
    const x = 190 + i * 232, y = 512, w = 216, h = 104;
    const owned = item.tier >= item.maxTier;
    const afford = state.wallet >= item.price;
    ctx.fillStyle = owned ? 'rgba(21,83,45,0.85)' : afford ? 'rgba(12,44,84,0.92)' : 'rgba(30,41,59,0.92)';
    ctx.strokeStyle = owned ? '#22c55e' : afford ? '#38bdf8' : '#475569';
    ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
    text(ctx, item.label, x + w / 2, y + 26, 19, '#f0f9ff', 'center', 800);
    text(ctx, item.desc, x + w / 2, y + 52, 14, '#bae6fd', 'center', 500);
    text(ctx, owned ? 'MAXED ✓' : `${money(item.price)}  [${i + 1}]`, x + w / 2, y + 80, 19, owned ? '#86efac' : afford ? '#fde047' : '#94a3b8', 'center', 900);
    state.shopRects.push({ x, y, w, h, index: i });
  });
  text(ctx, 'Click a card (or keys 1–4) to upgrade · SPACE / click NEXT DAY to fish again', W / 2, 648 - 8, 18, '#e2f3ff', 'center', 700);
}
