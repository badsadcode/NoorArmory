/** Parts that run through each other, and the export of everything that fits. */
import { expect, it } from 'vitest';
// @ts-expect-error the validator ships without types
import validator from 'gltf-validator';
import { assemble, optionsFor } from '../src/core/assemble';
import { WEAPONS } from '../src/core/catalog';
import { bodies, bodyAt, bodyOf, carries, clashes, shared, SHARED } from '../src/core/clash';
import { Builder } from '../src/core/mesh';
import { makeRecipe, randomRecipe } from '../src/core/recipe';
import type { Recipe } from '../src/core/types';
import { planChoices, type Slot } from '../src/export/choices';
import { DEFAULT_EXPORT, exportFiles } from '../src/export/exporter';
import { Matrix4 } from 'three';
import { STYLES } from './kit';

const names = (r: Recipe) => clashes(assemble(r)).map(c => `${c.a}=${r.attachments[c.a].type} x ${c.b}=${r.attachments[c.b].type}`);
it('measures shared volume', () => {
  const box = (x: number) => { const g = new Builder(); g.box(x, 0, 0, 0.02, 0.02, 0.02, 0); return bodyOf([{ mesh: g.mesh, world: new Matrix4() }]); };
  expect(shared(box(0), box(0.01)) * 1e9).toBeGreaterThan(3600); expect(shared(box(0), box(0.01)) * 1e9).toBeLessThan(4400); expect(shared(box(0), box(0.021))).toBe(0);
});
it('no style of the library has attachments that run through each other', () => { expect(STYLES.flatMap(([t, s]) => names(makeRecipe(t, s)).map(c => `${t}/${s} ${c}`))).toEqual([]); });
it('the dice keep attachments apart', () => { for (let i = 1; i <= 400; i++) expect(names(randomRecipe(i)), `seed ${i}`).toEqual([]); });
it('a long scope next to another one is a clash, and the picker sees it before it is put on', () => {
  const r = makeRecipe('rifle_modern', 'carbine'); r.attachments = { optic: { type: 'scope_lpvo', slide: 0.5 } }; const m = assemble(r), at = m.mounts.find(x => x.path === 'front_rail')!, long = { type: 'scope_long', slide: 0.5 };
  expect(shared(bodyAt(at, long, r), bodies(m).get('optic')!)).toBeGreaterThan(SHARED); r.attachments.front_rail = long; expect(names(r)).toEqual(['optic=scope_lpvo x front_rail=scope_long']); expect(carries('optic', 'optic/lens_front')).toBe(true); expect(carries('optic', 'optic2')).toBe(false);
});

/** puts a choice such as "optic:scope/lens_front:lens_cap" on the recipe */
const wear = (r: Recipe, choice: string, types: (part: string) => string) => { let path = ''; for (const s of choice.split('/')) { const [id, part] = s.split(':'); path += (path && '/') + id; r.attachments[path] = { type: types(part), slide: 0.5 }; } };
it.each([['rifle_modern', 'recon'], ['rifle_pulse', 'trooper'], ['pistol', 'tactical'], ['sword', 'longsword'], ['bow_modern', 'compound']])('the plan for %s, %s is complete and agrees with the app', (t, s) => {
  const r = makeRecipe(t, s), m = assemble(r), p = planChoices(r), files = new Set(p.files.map(f => f.name)); expect(files.size).toBe(p.files.length); expect(planChoices(r)).toEqual(p);
  for (const x of m.mounts.filter(x => !x.owner)) expect(p.mounts.find(q => q.id === x.id)?.options.map(o => p.parts[o.part].type) ?? [], x.id).toEqual(optionsFor(x, WEAPONS[t], s).map(a => a.id));
  const all = (l: Slot[]) => l.flatMap(q => q.options.map(o => o.part)), used = new Set([...all(p.mounts), ...Object.values(p.parts).flatMap(x => all(x.mounts))]); expect([...used].sort()).toEqual(Object.keys(p.parts).sort()); for (const x of Object.values(p.parts)) expect(files.has(x.file)).toBe(true);
  expect(Object.fromEntries(Object.entries(p.loadout).map(([k, v]) => [k, p.parts[v].type]))).toEqual(Object.fromEntries(Object.entries(r.attachments).map(([k, a]) => [k, a.type])));
  for (const [k] of Object.entries(p.loadout)) if (!k.includes('/')) { const z = p.mounts.find(q => q.id === k)!.options.find(o => o.part === p.loadout[k])!.z; expect(z).toBeCloseTo(m.nodes.find(n => n.name === 'attachment_' + k)!.matrix.elements[14], 3); }
  // clashes in the list are clashes in the app: on a weapon that wears nothing else, so that every part sits at 0.5
  const bare = { ...r, attachments: {} }, q = planChoices(bare); for (const [a, b] of q.clashes.filter((_, i) => i % Math.ceil(q.clashes.length / 40) === 0)) { const x = structuredClone(bare); wear(x, a, n => q.parts[n].type); wear(x, b, n => q.parts[n].type); expect(clashes(assemble(x)).length, `${a} x ${b}`).toBeGreaterThan(0); }
}, 60000);
it('colours and changes of the own attachments, also of those on attachments, reach the plan', () => {
  const r = makeRecipe('rifle_modern', 'recon'), cap = Object.keys(r.attachments).find(k => k.includes('/'))!; r.attachments[cap] = { ...r.attachments[cap], mats: { body: { type: 'paint', color: '#ff0000' } } };
  const p = planChoices(r); expect(p.files.find(f => f.name === p.parts[p.loadout[cap]].file)!.inst.mats).toEqual({ body: { type: 'paint', color: '#ff0000' } });
});
it('writes valid files, and every node the list names is there', async () => {
  const r = makeRecipe('pistol', 'tactical'), out = await exportFiles(r, { ...DEFAULT_EXPORT, name: 'P', texture: 512, complete: false, choices: true, glass: true }), get = (n: string) => out.find(f => f.path === 'P_choices/' + n)!.bytes, json = (b: Uint8Array) => JSON.parse(new TextDecoder().decode(b)), nodes = (b: Uint8Array) => json(b.subarray(20, 20 + new DataView(b.buffer, b.byteOffset).getUint32(12, true))).nodes.map((n: { name: string }) => n.name);
  const list = json(get('P.choices.json')); for (const f of out.filter(f => f.path.endsWith('.glb'))) expect((await validator.validateBytes(f.bytes)).issues.numErrors, f.path).toBe(0);
  for (const q of list.weapon.mounts) expect(nodes(get(list.weapon.file + '.glb'))).toContain(q.node);
  for (const x of Object.values<{ file: string; triangles: number; mounts: Slot[] }>(list.parts)) { expect(x.triangles).toBeGreaterThan(0); const n = nodes(get(x.file + '.glb')); for (const q of x.mounts) expect(n).toContain(q.node); expect(out.some(f => f.path === `P_choices/${x.file}.noor.json`)).toBe(true); }
  await expect(exportFiles(r, { ...DEFAULT_EXPORT, choices: true }, undefined, () => { throw new Error('stopped'); })).rejects.toThrow('stopped');
}, 120000);
