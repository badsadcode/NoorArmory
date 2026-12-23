import { expect, it } from 'vitest';
import { assemble } from '../src/core/assemble';
import { WEAPONS } from '../src/core/catalog';
import { makeRecipe } from '../src/core/recipe';
import { looseParts } from '../tools/floating';
import { STYLES } from './kit';

it('covers every family', () => { expect(new Set(Object.values(WEAPONS).map(w => w.family)).size).toBe(11); });
it('stays in one piece when each slider goes to its ends', () => {
  const bad: string[] = []; for (const [type, style] of STYLES) for (const p of WEAPONS[type].params) for (const v of p.options ? p.options.map((_, i) => i) : [p.min, p.max]) { const m = assemble({ ...makeRecipe(type, style), detail: 'low', params: { [p.id]: v } }); if (!m.nodes.every(n => !n.mesh || n.mesh.pos.every(Number.isFinite))) bad.push(`${type} ${style} ${p.id}=${v} NaN`); const l = looseParts(m).filter(x => !x.includes('attachment_nock')); if (l.length) bad.push(`${type} ${style} ${p.id}=${v}: ${l[0]}`); }
  expect(bad).toEqual([]);
});
