// Abyssal Drift state machine: title -> aim -> sink -> wait -> fight ->
// caught -> (next cast | ledger/shop) -> next day. One day is 180 seconds.
import { makeRng, clamp } from './rng.js';
import { SPECIES, rollSpecies, rollCatch, struggleAt } from './fish.js';
import { SoundBank } from './audio.js';

const DAY_SECONDS = 180;
const HARBOUR_FEE = 50;
// shop ladders: [label, description, prices for tier 1,2]
const SHOP_DEFS = [
  { key: 'winch', label: '⚙ WINCH', desc: 'reel speed ×1.5 / ×2.3', prices: [300, 1200] },
  { key: 'line', label: '🧵 LINE', desc: 'holds 120kg / 300kg fish', prices: [250, 950] },
  { key: 'lure', label: '🔦 LURE', desc: 'reach 3500m / 5000m', prices: [400, 1500] },
  { key: 'bait', label: '🦐 BAIT', desc: 'rare fish +25% / +60%', prices: [150, 500] },
];

export class DriftGame {
  constructor(seed) {
    this.rng = makeRng(seed);
    this.sound = new SoundBank();
    this.day = 1;
    this.wallet = 120;
    this.tiers = { winch: 0, line: 0, lure: 0, bait: 0 };
    this.today = [];
    this.timeLeft = DAY_SECONDS;
    this.phase = 'title';
    this.hookX = 760; this.sway = 0; this.depth = 0; this.camera = 0;
    this.charge = 0; this.charging = false; this.holding = false;
    this.targetDepth = 0; this.fish = null; this.biteIn = 0; this.biteFlash = 0;
    this.tension = 0; this.fightTime = 0; this.phaseTime = 0;
    this.message = ''; this.banner = null; this.selftest = '…';
    this.shopRects = [];
    // decorative life, seeded so screenshots are stable
    const decor = makeRng(seed ^ 0x9e3779b9);
    this.particles = Array.from({ length: 90 }, () => ({
      x: decor.range(70, 1250), y: decor.range(0, 640),
      r: decor.range(1, 3.2), speed: decor.range(4, 16), bubble: decor.chance(0.3),
    }));
    this.ambient = Array.from({ length: 14 }, (_, i) => ({
      species: SPECIES[Math.min(9, Math.floor(i * 0.75))],
      depth: 160 + i * 340 + decor.range(-60, 60),
      x: decor.range(0, 1400), speed: decor.range(14, 42) * (i % 2 ? -1 : 1),
      phase: decor.range(0, 6.28), alpha: 0.5,
    }));
  }

  get gear() {
    return {
      winch: [1, 1.5, 2.3][this.tiers.winch],
      lineKg: [50, 120, 300][this.tiers.line],
      rare: [0, 0.25, 0.6][this.tiers.bait],
    };
  }
  get lureMax() { return [2000, 3500, 5000][this.tiers.lure]; }
  get todayValue() { return this.today.reduce((sum, c) => sum + c.value, 0); }
  get shop() {
    return SHOP_DEFS.map((d) => ({
      ...d, tier: this.tiers[d.key], maxTier: 2,
      price: d.prices[this.tiers[d.key]] ?? 0,
    }));
  }

  startDay() {
    this.today = []; this.timeLeft = DAY_SECONDS;
    this.phase = 'aim'; this.depth = 0; this.camera = 0; this.fish = null;
    this.banner = null;
    this.message = 'Hold to charge a cast, release to drop the lure';
  }

  press() {
    this.sound.wake();
    if (this.phase === 'title') { this.startDay(); return; }
    if (this.phase === 'ledger') return;              // clicks handled as shop
    this.holding = true;
    if (this.phase === 'aim') { this.charging = true; this.charge = 0; }
    if (this.phase === 'wait' && this.biteFlash > 0) this.hookFish();
  }

  release() {
    this.holding = false;
    if (this.phase === 'aim' && this.charging) {
      this.charging = false;
      this.targetDepth = Math.max(60, this.charge * this.lureMax);
      this.phase = 'sink'; this.phaseTime = 0;
      this.message = `Lure sinking to ${Math.round(this.targetDepth)}m… (A/D sway)`;
      this.sound.cast();
    }
  }

  hookFish() {
    this.phase = 'fight'; this.fightTime = 0; this.tension = 42; this.biteFlash = 0;
    this.message = `Hooked: ${this.fish.species.name}! Hold to reel — mind the tension`;
    this.sound.hook();
  }

  landFish() {
    const c = this.fish;
    this.today.push(c);
    this.phase = 'caught'; this.phaseTime = 0;
    this.banner = {
      title: `🎣 ${c.species.name}  ·  ${c.kg}kg  ·  $${c.value}`,
      sub: `Catch #${this.today.length} today · day's worth $${this.todayValue} · ${c.cm}cm of ${c.species.rarity} trench life`,
    };
    this.message = '';
    this.sound.coin();
  }

  loseFish(why) {
    this.phase = 'caught'; this.phaseTime = 0;
    this.banner = { title: why, sub: `The ${this.fish.species.name} keeps the deep. Cast again.` };
    this.fish = null;
    this.sound.snap();
  }

  endDay() {
    this.wallet += this.todayValue - HARBOUR_FEE;
    this.phase = 'ledger'; this.depth = 420; this.camera = 0;
    this.banner = null; this.message = '';
    // a specimen on the line beside the ledger, for the harbour crowd
    this.fish = { species: SPECIES[6], kg: 25, cm: 142, value: 600 };
    this.phase = 'ledger';
  }

  buy(index) {
    const item = this.shop[index];
    if (!item || item.tier >= item.maxTier || this.wallet < item.price) return false;
    this.wallet -= item.price;
    this.tiers[item.key]++;
    this.sound.buy();
    return true;
  }

  nextDay() { this.day++; this.fish = null; this.startDay(); }

  update(dt, keys) {
    this.phaseTime += dt;
    if (this.biteFlash > 0) this.biteFlash -= dt;
    // camera eases toward the hook once it leaves the sunlit band
    const camTarget = clamp(this.depth - 1400, 0, 3700);
    this.camera += (camTarget - this.camera) * Math.min(1, dt * 2.2);
    if (['aim', 'sink', 'wait', 'fight', 'caught'].includes(this.phase)) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0 && this.phase !== 'caught') { this.endDay(); return; }
    }
    const swayDir = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
    this.sway = clamp(this.sway + swayDir * dt * 260, -190, 190);
    if (!swayDir) this.sway *= Math.pow(0.4, dt);

    switch (this.phase) {
      case 'aim':
        this.depth = Math.max(0, this.depth - dt * 900);
        if (this.charging) this.charge = clamp(this.charge + dt * 0.55, 0, 1);
        break;
      case 'sink': {
        this.depth += dt * 620;
        if (this.depth >= this.targetDepth) {
          this.depth = this.targetDepth;
          const species = rollSpecies(this.rng, this.depth, this.gear.rare);
          this.fish = rollCatch(this.rng, species);
          this.biteIn = this.rng.range(1.5, 4) + this.depth / 1600;
          this.phase = 'wait';
          this.message = 'Something is circling the lure… watch for “!”';
          this.sound.splash();
        }
        break;
      }
      case 'wait': {
        this.biteIn -= dt;
        if (this.biteIn <= 0 && this.biteFlash <= 0 && this.phaseTime > 0) {
          if (this.biteIn > -0.32) {           // the hook window
            if (this.biteFlash === 0) this.sound.bite();
            this.biteFlash = 0.32;
            this.message = 'NOW! Click to hook!';
          } else {
            this.fish = null; this.phase = 'aim'; this.charge = 0;
            this.message = 'It turned away. Cast again.';
          }
        }
        break;
      }
      case 'fight': {
        this.fightTime += dt;
        const f = this.fish;
        const struggle = struggleAt(f.species.style, this.fightTime, f.kg);
        const weightPull = clamp(f.kg / this.gear.lineKg, 0.05, 1.6);
        if (this.holding) {
          this.tension += dt * (26 + struggle * 46) * (0.6 + weightPull);
          this.depth -= dt * 150 * this.gear.winch * (1.15 - struggle * 0.55);
        } else {
          this.tension -= dt * (34 - struggle * 16);
          this.depth += dt * 46 * struggle;
        }
        this.tension = clamp(this.tension, 0, 100);
        if (this.tension > 84 && Math.floor(this.fightTime * 4) !== Math.floor((this.fightTime - dt) * 4)) this.sound.warn();
        if (this.tension >= 100) this.loseFish('💥 LINE SNAPPED!');
        else if (this.tension <= 0 && this.fightTime > 1.2) this.loseFish('🫧 IT SLIPPED THE HOOK…');
        else if (this.depth <= 0) { this.depth = 0; this.landFish(); }
        break;
      }
      case 'caught':
        if (this.phaseTime > 2.6) {
          this.banner = null; this.fish = null; this.charge = 0;
          if (this.timeLeft <= 0) this.endDay();
          else { this.phase = 'aim'; this.message = 'Hold to charge the next cast'; }
        }
        break;
      default: break;
    }
  }
}
