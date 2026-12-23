/** Triangle budgets, and proof that removing buried triangles never opens a hole anyone can see. */
import { describe, expect, it } from 'vitest';
import { cullBuried } from '../src/bake/cull';
import { assemble } from '../src/core/assemble';
import { WEAPONS } from '../src/core/catalog';
import type { Mesh } from '../src/core/mesh';
import { makeRecipe } from '../src/core/recipe';
import { Rng } from '../src/core/rng';

/** distance to the first surface along a ray, or Infinity */
function first(m: Mesh, o: number[], d: number[]) {
  let best = Infinity; const { pos: P, tri: T } = m;
  for (let t = 0; t < T.length; t += 3) {
    const [a, b, c] = [T[t] * 3, T[t + 1] * 3, T[t + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const hx = d[1] * vz - d[2] * vy, hy = d[2] * vx - d[0] * vz, hz = d[0] * vy - d[1] * vx, det = ux * hx + uy * hy + uz * hz; if (Math.abs(det) < 1e-16) continue;
    const sx = o[0] - P[a], sy = o[1] - P[a + 1], sz = o[2] - P[a + 2], u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue;
    const gx = sy * uz - sz * uy, gy = sz * ux - sx * uz, gz = sx * uy - sy * ux, v = (d[0] * gx + d[1] * gy + d[2] * gz) / det; if (v < 0 || u + v > 1) continue;
    const k = (vx * gx + vy * gy + vz * gz) / det; if (k > 0 && k < best) best = k;
  }
  return best;
}

describe('triangle budgets', () => {
  const BUDGET = { low: 6500, mid: 18000, high: 24000 }; // the heaviest weapon with everything fitted
  for (const def of Object.values(WEAPONS)) it(def.id, () => {
    for (const style of Object.keys(def.styles)) {
      const n = (['low', 'mid', 'high'] as const).map(detail => { const c = assemble({ ...makeRecipe(def.id, style), detail }).nodes.reduce((s, x) => s + (x.mesh ? cullBuried(x.mesh).tri.length / 3 : 0), 0); expect(c, `${style} at ${detail}`).toBeLessThanOrEqual(BUDGET[detail]); return c; });
      expect(n[0], style).toBeLessThanOrEqual(n[1]); expect(n[1], style).toBeLessThanOrEqual(n[2]);
    }
  });
});

describe('buried triangles', () => {
  for (const def of Object.values(WEAPONS)) it(`${def.id} looks the same from outside`, () => {
    const r0 = new Rng(7), next = () => r0.next();
    for (const node of assemble(makeRecipe(def.id, Object.keys(def.styles)[0])).nodes) {
      if (!node.mesh?.tri.length) continue; const m = node.mesh, c = cullBuried(m); if (c === m) continue;
      for (let i = 0; i < 150; i++) { // aim at a random spot of the original surface from outside
        const t = Math.floor(next() * m.tri.length / 3) * 3, at = [0, 1, 2].map(k => (m.pos[m.tri[t] * 3 + k] + m.pos[m.tri[t + 1] * 3 + k] + m.pos[m.tri[t + 2] * 3 + k]) / 3), z = next() * 2 - 1, a = next() * Math.PI * 2, r = Math.sqrt(1 - z * z), d = [r * Math.cos(a), r * Math.sin(a), z], o = at.map((x, k) => x - d[k] * 5);
        const x = first(m, o, d), y = first(c, o, d); expect(x === y || Math.abs(x - y) < 1e-4, `${node.name}: ${x} became ${y}`).toBe(true);
      }
    }
  });
});
