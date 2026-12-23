import { describe, expect, it } from 'vitest';
import { assemble } from '../src/core/assemble';
import { makeRecipe } from '../src/core/recipe';
import type { Detail } from '../src/core/types';
import { looseParts } from '../tools/floating';
import { hash, STYLES } from './kit';

describe.each(STYLES)('%s, %s', (type, style) => {
  it('is made of finite, closed solids that face outwards', () => {
    for (const detail of ['low', 'mid', 'high'] as Detail[]) for (const n of assemble({ ...makeRecipe(type, style), detail }).nodes) {
      if (!n.mesh) continue; const { pos, tri } = n.mesh; expect(pos.every(Number.isFinite), n.name).toBe(true); expect(Math.max(...tri)).toBeLessThan(pos.length / 3);
      // every directed edge needs its opposite, or there is a hole or a flipped triangle; corners are compared by place
      const id = new Map<string, number>(), at = (i: number) => { const k = [0, 1, 2].map(r => Math.round(pos[i * 3 + r] * 1e7)).join(); return id.get(k) ?? (id.set(k, id.size), id.size - 1); }, edges = new Map<string, number>();
      for (let t = 0; t < tri.length; t += 3) { const c = [at(tri[t]), at(tri[t + 1]), at(tri[t + 2])]; if (c[0] === c[1] || c[1] === c[2] || c[0] === c[2]) continue; for (let k = 0; k < 3; k++) { const a = c[k], b = c[(k + 1) % 3], key = a < b ? `${a},${b}` : `${b},${a}`; edges.set(key, (edges.get(key) ?? 0) + (a < b ? 1 : -1)); } }
      expect([...edges.values()].filter(v => v !== 0).length, `open edges in ${n.name}, ${detail}`).toBe(0);
    }
  });
  it('has nothing floating and nothing that does not fit', () => { const m = assemble(makeRecipe(type, style)); expect(m.dropped).toEqual([]); expect(looseParts(m).filter(x => !x.includes('attachment_nock'))).toEqual([]); }); // an arrow without a rest lies on the hand
  it('comes out the same every time', () => { const f = () => { const m = assemble(makeRecipe(type, style, 7)); return hash(...m.nodes.flatMap(n => [n.world.elements, n.mesh?.pos ?? [], n.mesh?.tri ?? []])); }; expect(f()).toBe(f()); });
});
