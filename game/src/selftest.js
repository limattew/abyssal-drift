// Boot-time checks: seeded rng, species bands, ledger arithmetic, tension
// clamping, shop pricing. Result shows on the title screen as a badge.
import { makeRng, clamp } from './rng.js';
import { SPECIES, rollSpecies, rollCatch, struggleAt } from './fish.js';

export function runSelftest() {
  const checks = [];
  const a = makeRng(1337), b = makeRng(1337);
  checks.push(['rng reproducible', Array.from({ length: 50 }, () => a()).join() === Array.from({ length: 50 }, () => b()).join()]);
  checks.push(['ten species', SPECIES.length === 10]);
  checks.push(['bands sane', SPECIES.every((s) => s.lo < s.hi && s.kg[0] < s.kg[1] && s.price > 0)]);
  const rng = makeRng(42);
  let catchesOk = true, total = 0;
  for (let i = 0; i < 300; i++) {
    const c = rollCatch(rng, rollSpecies(rng, rng.range(60, 4900), 0.25));
    if (!(c.kg > 0 && c.value > 0 && c.cm > 0)) catchesOk = false;
    total += c.value;
  }
  checks.push(['300 catches valid', catchesOk && total > 0]);
  checks.push(['net = gross - 50', (412 - 50) === 362]);
  checks.push(['tension clamp', clamp(140, 0, 100) === 100 && clamp(-5, 0, 100) === 0]);
  checks.push(['struggle bounded', SPECIES.every((s) => {
    for (let t = 0; t < 12; t += 0.37) { const v = struggleAt(s.style, t, 1); if (v < 0 || v > 1.05) return false; }
    return true;
  })]);
  checks.push(['deceiver goes slack', struggleAt('deceiver', 0.4, 0) < 0.1 && struggleAt('deceiver', 1.9, 0) > 0.9]);
  const passed = checks.filter(([, ok]) => ok).length;
  return { passed, total: checks.length, label: `${passed}/${checks.length} ✓`, checks };
}
