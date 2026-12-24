/** What travels with a weapon besides its shape: clear scopes, motions, clips, facts, simpler versions, papers and age. */
import { Matrix4, Ray, Vector3 } from 'three';
import { expect, it } from 'vitest';
// @ts-expect-error ships without types for this entry
import Ajv from 'ajv/dist/2020.js';
// @ts-expect-error the validator ships without types
import validator from 'gltf-validator';
import { bake, bakeInput } from '../src/bake/bake';
import { cullBuried } from '../src/bake/cull';
import { assemble, fits } from '../src/core/assemble';
import { CALIBRES } from '../src/core/calibres';
import { ATTACHMENTS, WEAPONS } from '../src/core/catalog';
import { weaponFacts } from '../src/core/facts';
import { motionOf } from '../src/core/motion';
import { ageOf, makeRecipe, randomRecipe, readRecipe, worn } from '../src/core/recipe';
import type { Model } from '../src/core/types';
import { makeClips, posed } from '../src/export/clips';
import { DEFAULT_EXPORT, exportFiles } from '../src/export/exporter';
import { LEVELS, lodModel } from '../src/export/lod';
import { sha256 } from '../src/export/manifest';
import schema from './noor.asset.schema.json';
import { STYLES } from './kit';

const node = (m: Model, id: string) => m.nodes.filter(n => n.kind === 'anchor' && (n.name === id || n.name.endsWith('_' + id))).pop();
/** slots of everything solid between the eye and 5 m in front of the muzzle; panes do not count */
function blocked(m: Model) {
  const eye = new Vector3().setFromMatrixPosition(node(m, 'sight_eye')!.world), hits: string[] = [], a = new Vector3(), b = new Vector3(), c = new Vector3(), at = new Vector3();
  for (const [x, y] of [[0, 0], [0.002, 0], [-0.002, 0], [0, 0.002], [0, -0.002]]) for (const n of m.nodes) if (n.mesh) {
    const ray = new Ray(eye.clone().add(new Vector3(x, y, 0)), new Vector3(0, 0, 1)).applyMatrix4(n.world.clone().invert()), { pos, tri, surf, surfaces } = n.mesh;
    for (let t = 0; t < tri.length; t += 3) { const s = surfaces[surf[t / 3]].slot; if (s !== 'clear' && ray.intersectTriangle(a.fromArray(pos, tri[t] * 3), b.fromArray(pos, tri[t + 1] * 3), c.fromArray(pos, tri[t + 2] * 3), false, at)) hits.push(`${n.name}:${s}`); }
  }
  return [...new Set(hits)];
}
const TUBES = ['scope', 'vintage_scope', 'prism_sight', 'red_dot', 'scope_lpvo', 'scope_long', 'red_dot_closed'];
it.each(TUBES)('one can look through the %s with clear glass, and not without', id => {
  const [t, s] = STYLES.find(([t, s]) => { const m = assemble(makeRecipe(t, s)).mounts.find(x => x.path === 'optic'); return m && t.startsWith('rifle') && fits(ATTACHMENTS[id], m, WEAPONS[t], s); })!, r = makeRecipe(t, s); r.attachments.optic = { type: id, slide: 0.5 };
  for (const detail of ['low', 'mid', 'high'] as const) expect(blocked(assemble({ ...r, detail }, { glass: true })), detail).toEqual([]);
  if (!id.startsWith('red_dot')) expect(blocked(assemble(r)).length).toBeGreaterThan(0);
});
it('one can look through a red dot with the magnifier behind it, and past it when it is flipped aside', () => {
  const r = makeRecipe('rifle_modern', 'grenadier'); for (const state of [0, 1]) { r.attachments['optic/behind'] = { type: 'magnifier', params: { state } }; for (const detail of ['low', 'mid', 'high'] as const) expect(blocked(assemble({ ...r, detail }, { glass: true })), `${state} ${detail}`).toEqual([]); }
});
it('every weapon that comes with a tube sight can be looked through', () => {
  const bad: string[] = []; for (const [t, s] of STYLES) { const r = makeRecipe(t, s); if (!TUBES.includes(r.attachments.optic?.type)) continue; const b = blocked(assemble(r, { glass: true })); if (b.length) bad.push(`${t}/${s}: ${b}`); } expect(bad).toEqual([]);
});

it('one can look through the long scope on every barrel that takes one, past hammer and iron sights', () => {
  let n = 0; for (const [t, s] of STYLES) { const r = makeRecipe(t, s); if (!assemble(r).mounts.some(m => m.kind === 'barrel_top')) continue; n++; r.attachments = { barrel_top: { type: 'tube_scope' } };
    for (const detail of ['low', 'mid', 'high'] as const) expect(blocked(assemble({ ...r, detail }, { glass: true })), `${t}/${s} ${detail}`).toEqual([]); } expect(n).toBeGreaterThan(3);
});
it('every motion is complete, and every gun has a moving trigger', () => {
  for (const [t, s] of STYLES) {
    const m = assemble(makeRecipe(t, s)); let trigger = false;
    for (const n of m.nodes) { const list = motionOf(m, n); for (const q of list) {
      const what = `${t}/${s} ${n.name} ${q.action}`; expect(Math.hypot(...q.axis), what).toBeCloseTo(1, 4); expect(Number.isFinite(q.amount) && q.amount > 0, what).toBe(true); expect(q.amount, what).toBeLessThan(q.type === 'turn' ? 6.3 : 1); if (q.after) expect(m.nodes.some(o => motionOf(m, o).some(x => x.action === q.after)), what).toBe(true); if (q.steps) expect(q.amount * q.steps, what).toBeCloseTo(Math.PI * 2, 4);
      if (n.name.startsWith('trigger')) trigger = true;
    } }
    if (WEAPONS[t].hold === 'gun' && m.nodes.some(n => n.name.startsWith('trigger'))) expect(trigger, `${t}/${s}`).toBe(true);
  }
});
it('a magazine leaves the gun downwards', () => { for (const [t, s] of STYLES) { const m = assemble(makeRecipe(t, s)), n = m.nodes.find(x => x.name === 'attachment_mag'), q = n && motionOf(m, n)[0]; if (!q) continue; const p = new Vector3().setFromMatrixPosition(posed(n.matrix, [[q, 1]])).sub(new Vector3().setFromMatrixPosition(n.matrix)).applyMatrix4(new Matrix4().extractRotation(m.nodes[n.parent].world)); expect(p.y, `${t}/${s}`).toBeLessThan(-0.03); } });
it('clips start and end at rest and only move parts that say they can', () => {
  let clips = 0; for (const [t, s] of STYLES) {
    const m = assemble(makeRecipe(t, s)); for (const c of makeClips(m, weaponFacts(m).action)) { clips++; for (const k of c.tracks) {
      const n = m.nodes[k.node], w = k.values.length / k.times.length, what = `${t}/${s} ${c.name} ${n.name}`, list = motionOf(m, n); expect(list.length, what).toBeGreaterThan(0); expect(w).toBe(k.path === 'rotation' ? 4 : 3);
      for (let i = 1; i < k.times.length; i++) expect(k.times[i], what).toBeGreaterThan(k.times[i - 1]); expect(k.values.every(Number.isFinite), what).toBe(true);
      if (list.some(q => q.steps || q.action === 'spin')) continue; // ends one step further, which looks the same
      const a = k.values.slice(0, w), b = k.values.slice(-w), same = (f: number) => a.every((v, i) => Math.abs(v - f * b[i]) < 1e-5); expect(same(1) || (w === 4 && same(-1)), what).toBe(true);
    } }
  } expect(clips).toBeGreaterThan(100);
});

it('basic facts are there and believable', () => {
  for (const [t, s] of STYLES) {
    const d = WEAPONS[t], f = weaponFacts(assemble(makeRecipe(t, s))), what = `${t}/${s} ${JSON.stringify(f)}`; expect(f.mass, what).toBeGreaterThan(0); expect(f.mass, what).toBeLessThan(d.family === 'Stationary' ? 3500 : d.family === 'Ammunition' ? 25 : 45);
    if (f.calibre) expect(CALIBRES[f.calibre], what).toBeTruthy(); if (f.rounds !== undefined) expect(Number.isInteger(f.rounds) && f.rounds >= 0 && f.rounds <= 1000, what).toBe(true);
    if (d.hold === 'gun' || d.hold === 'pistol') { expect(f.action, what).not.toBe('none'); expect(f.feed, what).not.toBe('none'); if (f.feed === 'magazine') expect(f.rounds, what).toBeGreaterThan(0); }
  }
  for (const k of Object.keys(CALIBRES)) for (const t of ['ammo_round', 'ammo_box']) expect(WEAPONS[t].styles[k], `${t} ${k}`).toBeTruthy();
});

it.each(Object.values(WEAPONS).map(d => d.id))('%s: simpler versions stay in budget and keep the size', id => {
  const r = makeRecipe(id), size = (m: Model) => { const lo = new Vector3(9, 9, 9), hi = new Vector3(-9, -9, -9), v = new Vector3(); for (const n of m.nodes) if (n.mesh) for (const i of n.mesh.tri) { v.fromArray(n.mesh.pos, i * 3).applyMatrix4(n.world); lo.min(v); hi.max(v); } return Math.max(...hi.sub(lo).toArray()); }, full = size(assemble(r));
  for (const l of LEVELS) { const m = lodModel(r, l), n = m.nodes.reduce((a, x) => a + (x.mesh?.tri.length ? cullBuried(x.mesh).tri.length / 3 : 0), 0); expect(n, `level ${l.level}`).toBeLessThanOrEqual(l.triangles * 1.1); expect(n).toBeGreaterThan(20); expect(Math.abs(size(m) / full - 1), `size at level ${l.level}`).toBeLessThan(0.12); }
}, 60000);

it('the manifest follows the Noor schema, its checksums are right and its id is stable', async () => {
  const test = new Ajv({ strict: false, validateFormats: false }).compile(schema), created = '2026-01-01T00:00:00Z', opt = { ...DEFAULT_EXPORT, texture: 512 as const, parts: true, glass: true, lods: true, clips: true, kit: true, created };
  for (const [t, s] of [['rifle_modern', 'marksman'], ['ammo_box', 'pistol'], ['grenade', 'modern']]) {
    const r = makeRecipe(t, s, 42), files = await exportFiles(r, opt), again = await exportFiles(r, { ...opt, texture: 1024, lods: false, kit: false }), of = (l: typeof files, end: string) => l.find(f => f.path.endsWith(end) && !f.path.includes('/'))!, read = (f: { bytes: Uint8Array }) => JSON.parse(new TextDecoder().decode(f.bytes));
    for (const f of files.filter(f => f.path.endsWith('.noor.json'))) { const x = read(f), dir = f.path.slice(0, f.path.lastIndexOf('/') + 1); expect(test(x), JSON.stringify(test.errors)).toBe(true); expect(x.recipe.seed).toBe(42); for (const e of x.files) expect(await sha256(files.find(q => q.path === dir + e.path)!.bytes), e.path).toBe(e.sha256); }
    for (const f of files.filter(f => f.path.endsWith('.glb'))) { const v = await validator.validateBytes(f.bytes, { maxIssues: 20 }); expect(v.issues.numErrors, f.path + JSON.stringify(v.issues.messages.slice(0, 2))).toBe(0); }
    expect(read(of(files, '.noor.json')).id).toBe(read(of(again, '.noor.json')).id); expect(read(of(files, '.recipe.json'))).toEqual(r); expect(readRecipe(new TextDecoder().decode(of(files, '.recipe.json').bytes)).notes).toEqual([]);
  }
}, 60000);

it('one number ages everything, and rust shows', () => {
  const n = makeRecipe('sword'); expect(worn(0.35)).toEqual({ wear: n.wear, dirt: n.dirt, rust: 0 }); expect(worn(0)).toEqual({ wear: 0, dirt: 0, rust: 0 }); expect(worn(1).rust).toBe(1);
  for (let i = 0; i < 10; i++) { const a = worn(i / 10), b = worn((i + 1) / 10); expect(b.wear).toBeGreaterThan(a.wear); expect(b.dirt).toBeGreaterThan(a.dirt); expect(b.rust).toBeGreaterThanOrEqual(a.rust); }
  const look = (rust: number) => bake(bakeInput(assemble({ ...makeRecipe('crowbar', 'black'), ...worn(0.35), rust })), 256).color; const a = look(0), b = look(1); let d = 0; for (let i = 0; i < a.length; i += 4) d += b[i] - b[i + 2] - (a[i] - a[i + 2]); expect(d / (a.length / 4)).toBeGreaterThan(5); // redder
  const r = { ...makeRecipe('axe'), ...worn(0.9) }; expect(ageOf(readRecipe(JSON.stringify(r)).recipe)).toEqual(worn(0.9));
});
it('the dice never roll loose ammunition', () => { for (let i = 1; i < 300; i++) expect(WEAPONS[randomRecipe(i).type].family).not.toBe('Ammunition'); });
