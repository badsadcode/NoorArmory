import { expect, it } from 'vitest';
import { assemble, assembleAttachment, attachmentParams, fits, optionsFor, slidePos } from '../src/core/assemble';
import { ATTACHMENTS, WEAPONS } from '../src/core/catalog';
import { makeRecipe, prune, randomRecipe, readRecipe, restyle } from '../src/core/recipe';
import { looseParts } from '../tools/floating';
import { openEdges, STYLES } from './kit';

const MOUNTS = STYLES.flatMap(([t, s]) => assemble(makeRecipe(t, s)).mounts.map(m => ({ t, s, m })));
it('every attachment fits somewhere, and every mount takes something', () => {
  for (const a of Object.values(ATTACHMENTS)) expect(MOUNTS.some(x => fits(a, x.m, WEAPONS[x.t], x.s)), a.id).toBe(true);
  for (const x of MOUNTS) expect(optionsFor(x.m, WEAPONS[x.t], x.s).length, `${x.t} ${x.s} ${x.m.path}`).toBeGreaterThan(0);
});
it('every option of every mount can be put on, sits at the mount and comes off again', () => {
  const seen = new Set<string>(); for (const { t, s, m } of MOUNTS) for (const a of optionsFor(m, WEAPONS[t], s)) {
    const key = a.id + t + m.path + JSON.stringify(m.host ?? 0); if (seen.has(key)) continue; seen.add(key);
    const r = makeRecipe(t, s); r.detail = 'low'; r.attachments = Object.fromEntries(Object.entries(r.attachments).filter(([k]) => !k.startsWith(m.path + '/'))); r.attachments[m.path] = { type: a.id, slide: 0.5 };
    const x = assemble(r), n = x.nodes.find(n => n.kind === 'attachment' && n.owner === m.path); expect(x.dropped).toEqual([]); expect(n, key).toBeTruthy(); expect(x.nodes.filter(n => n.owner === m.path && n.mesh).every(n => n.mesh!.pos.every(Number.isFinite)), key).toBe(true);
    // the mounting point must lie inside its box, or within 2 cm of it
    const lo = [9, 9, 9], hi = [-9, -9, -9], at = n!.world.elements; for (const q of x.nodes) if (q.owner === m.path && q.mesh) { const e = q.world.elements, p = q.mesh.pos; for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { const v = e[k] * p[i] + e[4 + k] * p[i + 1] + e[8 + k] * p[i + 2] + e[12 + k] - at[12 + k]; lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); } } expect(Math.max(...lo, ...hi.map(h => -h)), key).toBeLessThan(0.02);
    delete r.attachments[m.path]; expect(assemble(r).nodes.some(n => n.owner === m.path)).toBe(false);
  }
});
it('attachments never slide off their rail', () => { for (const { m } of MOUNTS) if (m.range) for (const a of Object.values(ATTACHMENTS)) if (a.fits.includes(m.kind)) for (const slide of [-1, 0, 0.37, 1, 2]) { const L = a.length?.(attachmentParams(a, { type: a.id })) ?? 0, z = slidePos(m, slide, L), h = Math.min(L, m.range[1] - m.range[0]) / 2; expect(z - h).toBeGreaterThanOrEqual(m.range[0] - 1e-9); expect(z + h).toBeLessThanOrEqual(m.range[1] + 1e-9); } });
it('keeps to the era and the right side of the rail', () => {
  const musket = assemble(makeRecipe('musket', 'line')).mounts.flatMap(m => optionsFor(m, WEAPONS.musket, 'line').map(a => a.id)); expect(musket).not.toContain('suppressor'); expect(musket).not.toContain('red_dot');
  const r = assemble(makeRecipe('rifle_modern', 'carbine')), on = (id: string) => optionsFor(r.mounts.find(m => m.path === id)!, WEAPONS.rifle_modern, 'carbine').map(a => a.id); expect(on('optic')).toContain('scope'); expect(on('optic')).not.toContain('bipod'); expect(on('under')).toContain('bipod'); expect(on('under')).not.toContain('scope');
});
it('guns from before accessory rails have something to choose from too', () => {
  for (const [t, s] of STYLES) { const d = WEAPONS[t]; if (!['gunpowder', 'frontier'].includes(d.styles[s].era) || !['gun', 'pistol'].includes(d.hold)) continue; const n = assemble(makeRecipe(t, s)).mounts.filter(m => !m.owner).reduce((k, m) => k + optionsFor(m, d, s).length, 0); expect(n, `${t}/${s}`).toBeGreaterThanOrEqual(d.hold === 'gun' ? 5 : 1); }
});
it('parts for old weapons are closed and in one piece with every slider at either end', () => {
  const kinds = ['barrel_top', 'tang', 'inlay', 'muzzle_clamp', 'barrel_clamp', 'grip_foot', 'lock', 'winch', 'bayonet', 'side_plate'], bad = new Set<string>(), seen = new Set<string>();
  for (const { t, s, m } of MOUNTS) if (kinds.includes(m.kind) && !m.owner) for (const a of optionsFor(m, WEAPONS[t], s)) { const key = a.id + t; if (seen.has(key)) continue; seen.add(key);
    for (const params of [{}, ...a.params.flatMap(q => [{ [q.id]: q.min }, { [q.id]: q.max }])] as Record<string, number>[]) { const r = makeRecipe(t, s); r.attachments = { [m.path]: { type: a.id, slide: 0.5, params } }; const x = assemble(r), what = `${key} ${JSON.stringify(params)}`; for (const n of x.nodes) if (n.owner && n.mesh && openEdges(n.mesh)) bad.add(what + ' open'); for (const l of looseParts(x)) bad.add(`${what} loose ${l}`); } }
  expect([...bad]).toEqual([]);
}, 120000);
it('attachments also stand alone', () => { for (const a of Object.values(ATTACHMENTS)) { const h = MOUNTS.find(x => fits(a, x.m, WEAPONS[x.t], x.s))!.m.host ?? {}; expect(assembleAttachment(a.id, { type: a.id }, h, makeRecipe('sword')).nodes[0].mesh!.tri.length + 1, a.id).toBeGreaterThan(20); } });
it('dice only roll weapons that hold together, the same ones for the same seed', () => { for (let i = 1; i <= 120; i++) { const r = randomRecipe(i), m = assemble(r); expect(m.dropped).toEqual([]); expect(m.nodes.every(n => !n.mesh || n.mesh.pos.every(Number.isFinite))).toBe(true); if (i <= 20) expect(randomRecipe(i)).toEqual(r); } });
it('projects survive saving, and damaged ones are repaired or refused', () => {
  for (let i = 1; i <= 25; i++) { const r = randomRecipe(i), b = readRecipe(JSON.stringify(r)); expect(b.notes).toEqual([]); expect(assemble(b.recipe).nodes.length).toBe(assemble(r).nodes.length); expect(b.recipe.params).toEqual(r.params); }
  const r = makeRecipe('rifle_modern', 'carbine') as any; r.attachments.optic = { type: 'death_ray' }; r.params = { barrel: 'long', guard: 1e9 }; r.mats = { metal: { type: 'cheese', color: 'red' } }; const b = readRecipe(JSON.stringify(r)); expect(b.notes.join()).toContain('death_ray'); expect(b.recipe.attachments.optic).toBeUndefined(); expect(b.recipe.mats).toEqual({}); expect(assemble(b.recipe).nodes[0].mesh!.pos.every(Number.isFinite)).toBe(true);
  expect(() => readRecipe('{}')).toThrow(); expect(() => readRecipe('nope')).toThrow(); expect(() => readRecipe('{"version":1,"type":"spoon"}')).toThrow();
});
it('changing style keeps what still fits', () => { const r = makeRecipe('rifle_modern', 'carbine'); r.attachments.left = { type: 'laser' }; expect(restyle(r, 'tan').attachments.left?.type).toBe('laser'); for (const d of Object.values(WEAPONS)) for (const s of Object.keys(d.styles)) expect(assemble(restyle(makeRecipe(d.id), s)).dropped).toEqual([]); expect(prune(r)).toBeTruthy(); });
it('no attachment brings a mount with the name of one on the weapon: games that look nodes up by name would take the wrong one', () => {
  const brings = new Map<string, string[]>(), bad = new Set<string>(); for (const { t, s, m } of MOUNTS) if (!m.path.includes('/')) for (const a of optionsFor(m, WEAPONS[t], s)) {
    if (!brings.has(a.id)) { const r = makeRecipe(t, s); r.detail = 'low'; r.attachments = { [m.path]: { type: a.id, slide: 0.5 } }; brings.set(a.id, assemble(r).mounts.filter(x => x.path.startsWith(m.path + '/')).map(x => x.id)); }
    for (const id of brings.get(a.id)!) if (MOUNTS.some(x => x.t === t && x.s === s && x.m.path === id)) bad.add(`${t}: ${a.id} brings ${id}`);
  }
  expect([...bad]).toEqual([]);
});
