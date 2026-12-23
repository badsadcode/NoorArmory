import { describe, expect, it } from 'vitest';
import { assemble } from '../src/core/assemble';
import { makeRecipe } from '../src/core/recipe';
import { WEAPONS } from '../src/core/catalog';
import type { Detail } from '../src/core/types';
import { looseParts } from '../tools/floating';
import { hash, openEdges, STYLES } from './kit';

describe.each(STYLES)('%s, %s', (type, style) => {
  it('is made of finite, closed solids that face outwards', () => {
    for (const detail of ['low', 'mid', 'high'] as Detail[]) for (const n of assemble({ ...makeRecipe(type, style), detail }).nodes) {
      if (!n.mesh) continue; const { pos, tri } = n.mesh; expect(pos.every(Number.isFinite), n.name).toBe(true); expect(Math.max(...tri)).toBeLessThan(pos.length / 3);
      expect(openEdges(n.mesh), `open edges in ${n.name}, ${detail}`).toBe(0);
    }
  });
  it('has nothing floating and nothing that does not fit', () => { const m = assemble(makeRecipe(type, style)); expect(m.dropped).toEqual([]); expect(looseParts(m).filter(x => !x.includes('attachment_nock'))).toEqual([]); }); // an arrow without a rest lies on the hand
  it('comes out the same every time', () => { const f = () => { const m = assemble(makeRecipe(type, style, 7)); return hash(...m.nodes.flatMap(n => [n.world.elements, n.mesh?.pos ?? [], n.mesh?.tri ?? []])); }; expect(f()).toBe(f()); });
});
it.each(Object.values(WEAPONS).map(d => [d.id, d] as const))('%s stays closed with any slider at either end', (id, d) => {
  for (const style of Object.values(d.styles)[0].era === 'future' ? Object.keys(d.styles) : [Object.keys(d.styles)[0]]) for (const p of d.params) for (const v of [p.min, p.max]) for (const n of assemble({ ...makeRecipe(id, style), params: { [p.id]: v } }).nodes) if (n.mesh) expect(openEdges(n.mesh), `${style}, ${p.id} = ${v}, ${n.name}`).toBe(0);
});
