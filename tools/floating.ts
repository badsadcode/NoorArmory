/** Looks for pieces that touch nothing: npx tsx tools/floating.ts. The tests use looseParts() too. */
import { assemble } from '../src/core/assemble';
import { WEAPONS } from '../src/core/catalog';
import { makeRecipe } from '../src/core/recipe';
import type { Model } from '../src/core/types';

/** groups of solids that keep more than `gap` metres of distance from everything else, judged by sampled surface points */
export function looseParts(m: Model, gap = 0.0015) {
  const solids: { pts: number[][]; lo: number[]; hi: number[]; at: string }[] = [];
  for (const n of m.nodes) { if (!n.mesh) continue; const { pos, tri, surf, surfaces } = n.mesh, up = Array.from({ length: pos.length / 3 }, (_, i) => i), root = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let t = 0; t < tri.length; t += 3) { up[root(tri[t])] = root(tri[t + 1]); up[root(tri[t + 2])] = root(tri[t + 1]); }
    const by = new Map<number, (typeof solids)[number]>(), e = n.world.elements, V = (i: number) => [0, 1, 2].map(r => e[r] * pos[i * 3] + e[4 + r] * pos[i * 3 + 1] + e[8 + r] * pos[i * 3 + 2] + e[12 + r]);
    for (let t = 0; t < tri.length; t += 3) { const k = root(tri[t]); let s = by.get(k); if (!s) { by.set(k, (s = { pts: [], lo: [9, 9, 9], hi: [-9, -9, -9], at: `${n.name}:${surfaces[surf[t / 3]].slot}` })); solids.push(s); } for (const p of [V(tri[t]), V(tri[t + 1]), V(tri[t + 2])]) { s.pts.push(p); p.forEach((x, r) => { s!.lo[r] = Math.min(s!.lo[r], x); s!.hi[r] = Math.max(s!.hi[r], x); }); } } }
  // boxes first: cheap, and enough for everything that is plainly attached to nothing
  const g = solids.map((_, i) => i), root = (i: number): number => { while (g[i] !== i) i = g[i] = g[g[i]]; return i; };
  for (let a = 0; a < solids.length; a++) for (let b = a + 1; b < solids.length; b++) { const A = solids[a], B = solids[b]; if ([0, 1, 2].every(r => A.lo[r] - gap <= B.hi[r] && B.lo[r] - gap <= A.hi[r])) g[root(a)] = root(b); }
  const count = new Map<number, number[]>(); solids.forEach((_, i) => count.set(root(i), [...(count.get(root(i)) ?? []), i])); const groups = [...count.values()].sort((a, b) => b.length - a.length);
  return groups.slice(1).map(l => `${solids[l[0]].at} near ${solids[l[0]].lo.map((x, r) => ((x + solids[l[0]].hi[r]) / 2).toFixed(3)).join(', ')}`);
}
if (process.argv[1]?.includes('floating')) for (const d of Object.values(WEAPONS)) for (const s of Object.keys(d.styles)) { const m = assemble(makeRecipe(d.id, s)), l = looseParts(m); if (l.length || m.dropped.length) console.log(d.id, s, l.slice(0, 4), m.dropped); }
