/** Checks on finished files. Split over six test files so that they run side by side. */
import { Matrix4, Quaternion, Triangle, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
// @ts-expect-error the validator ships without types
import validator from 'gltf-validator';
import { bake, bakeInput } from '../src/bake/bake';
import { assemble } from '../src/core/assemble';
import { WEAPONS } from '../src/core/catalog';
import { makeRecipe, randomRecipe } from '../src/core/recipe';
import type { Family } from '../src/core/types';
import { DEFAULT_EXPORT, exportFiles } from '../src/export/exporter';
import { hash, STYLES } from './kit';

/** longest side in metres that is believable for the family */
const SIZE: Record<Family, [number, number]> = { Handguns: [0.14, 0.45], 'Long guns': [0.38, 1.95], Knives: [0.17, 0.5], Swords: [0.6, 1.75], 'Axes & blunt': [0.3, 1.5], Polearms: [1.5, 3.2], Bows: [0.8, 2.0], Crossbows: [0.5, 1.1], Staves: [1.2, 2.2], Throwables: [0.08, 0.4], Ammunition: [0.015, 0.42], Stationary: [0.7, 6] };
const glb = (b: Uint8Array) => { const v = new DataView(b.buffer, b.byteOffset), n = v.getUint32(12, true); return { json: JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + n))), bin: b.subarray(20 + n + 8) }; };
const check = async (b: Uint8Array, what: string) => { const r = await validator.validateBytes(b, { maxIssues: 20 }); expect(r.issues.numErrors, what + ' ' + JSON.stringify(r.issues.messages.slice(0, 3))).toBe(0); };

/** how far a point is from the exported surface */
function surfaceDistance(json: any, bin: Uint8Array, P: Float32Array, q: Vector3) {
  const a = json.accessors[json.meshes[0].primitives[0].indices], v = json.bufferViews[a.bufferView], d = new DataView(bin.buffer, bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0)), wide = a.componentType === 5125, t = new Triangle(), c = new Vector3(); let best = 9;
  const at = (i: number) => (wide ? d.getUint32(i * 4, true) : d.getUint16(i * 2, true)) * 3;
  for (let i = 0; i < a.count; i += 3) { t.a.fromArray(P, at(i)); t.b.fromArray(P, at(i + 1)); t.c.fromArray(P, at(i + 2)); best = Math.min(best, t.closestPointToPoint(q, c).distanceTo(q)); }
  return best;
}

export function exportChecks(mine: (i: number) => boolean) {
  describe.each(STYLES.filter(([t], i) => mine(i) && WEAPONS[t].hold !== 'placed'))('%s, %s', (type, style) => {
    it('exports one clean mesh of the right size, held at the grip', async () => {
      const r = makeRecipe(type, style), [f] = await exportFiles(r, { ...DEFAULT_EXPORT, texture: 512 }); await check(f.bytes, f.path);
      const { json, bin } = glb(f.bytes); expect(json.meshes.length).toBe(1); expect(json.meshes[0].primitives.length).toBe(1); expect(json.materials.length).toBe(1); expect(json.nodes[json.scenes[0].nodes[0]].matrix ?? json.nodes[json.scenes[0].nodes[0]].translation).toBeUndefined();
      const read = (k: string, n: number) => { const a = json.accessors[json.meshes[0].primitives[0].attributes[k]], v = json.bufferViews[a.bufferView], s = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), out = new Float32Array(a.count * n), d = new DataView(bin.buffer, bin.byteOffset + s); for (let i = 0; i < out.length; i++) out[i] = d.getFloat32(i * 4, true); return out; }, P = read('POSITION', 3), N = read('NORMAL', 3), T = read('TEXCOORD_0', 2);
      const lo = [9, 9, 9], hi = [-9, -9, -9]; let badN = 0; for (let i = 0; i < P.length; i += 3) { for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[i + k]); hi[k] = Math.max(hi[k], P[i + k]); } if (Math.abs(Math.hypot(N[i], N[i + 1], N[i + 2]) - 1) > 1e-3) badN++; }
      expect(badN).toBe(0); expect(T.every(x => x >= 0 && x <= 1)).toBe(true); expect(json.accessors[json.meshes[0].primitives[0].indices].count / 3).toBeLessThan(150000); // AvatarLab's limit
      const d = WEAPONS[type], size = hi.map((h, i) => h - lo[i]), long = Math.max(...size), [a, most] = SIZE[d.family], b = r.attachments.foot?.type.startsWith('stock_') ? 0.75 : most; expect(long).toBeGreaterThan(a); expect(long).toBeLessThan(b);
      const near = (q: number[]) => surfaceDistance(json, bin, P, new Vector3(...q)); expect(near([0, 0, 0]), 'something to hold at the origin').toBeLessThan(d.family === 'Throwables' ? 0.045 : 0.03);
      const info = json.nodes[json.scenes[0].nodes[0]].extras.armory; expect(info.socket).toBe(d.hold === 'bow' ? 'hand_l_socket' : 'hand_r_socket');
      if (d.hold === 'gun' || d.hold === 'pistol') { expect(info.muzzle[2]).toBeGreaterThan(0.05); expect(Math.abs(info.muzzle[0])).toBeLessThan(0.02); expect(hi[2]).toBeGreaterThanOrEqual(info.muzzle[2] - 0.02); expect(info.muzzle[1]).toBeGreaterThan(0.03); } else if (d.hold === 'bow') { expect(size[1]).toBeGreaterThan(0.7); } else if (d.family !== 'Throwables' && d.family !== 'Ammunition') { expect(size[1]).toBe(long); if (d.family !== 'Staves') expect(hi[1]).toBeGreaterThan(-lo[1]); } // a staff is held at hand height above the ground
      if (info.hold === 'gun') { expect(near(info.secondHand), 'something under the left hand').toBeLessThan(0.04); }
    });
    it('bakes the same picture twice', () => { const f = () => { const b = bake(bakeInput(assemble(makeRecipe(type, style, 3))), 256); return hash(b.color, b.orm, b.normal, ...b.parts.flatMap(p => [p.position, p.normal, p.uv, p.index])); }; expect(f()).toBe(f()); });
  });
  describe.each(STYLES.filter(([t], i) => mine(i) && WEAPONS[t].hold === 'placed'))('%s, %s (stands on the ground)', (type, style) => {
    it('exports parts that turn inside each other, standing on the ground', async () => {
      const r = makeRecipe(type, style), files = await exportFiles(r, { ...DEFAULT_EXPORT, texture: 512 }), f = files[0]; await check(f.bytes, f.path); const { json } = glb(f.bytes), root = json.nodes[json.scenes[0].nodes[0]], info = root.extras.armory;
      expect(info.socket).toBe('ground'); expect(json.materials.length).toBe(1); expect(root.matrix ?? root.translation).toBeUndefined();
      // where every node stands, and the box around all of it
      const lo = new Vector3(99, 99, 99), hi = new Vector3(-99, -99, -99), up = new Map<string, string>();
      const walk = (i: number, at: Matrix4, over: string) => { const n = json.nodes[i], m = at.clone().multiply(new Matrix4().compose(new Vector3(...(n.translation ?? [0, 0, 0])), new Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new Vector3(1, 1, 1))); up.set(n.name, over); if (n.mesh !== undefined) for (const p of json.meshes[n.mesh].primitives) { const a = json.accessors[p.attributes.POSITION]; for (let k = 0; k < 8; k++) { const q = new Vector3(...[0, 1, 2].map(b => (k >> b & 1 ? a.max : a.min)[b]) as [number, number, number]).applyMatrix4(m); lo.min(q); hi.max(q); } } for (const c of n.children ?? []) walk(c, m, n.name); };
      walk(json.scenes[0].nodes[0], new Matrix4(), ''); const inside = (n: string, over: string) => { for (let x = up.get(n); x; x = up.get(x)) if (x === over) return true; return false; };
      expect(lo.y).toBeGreaterThan(-0.12); expect(lo.y).toBeLessThan(0.01); // boxes of tilted parts reach a little further than the parts
      const long = Math.max(...hi.sub(lo).toArray()); expect(long).toBeGreaterThan(SIZE.Stationary[0]); expect(long).toBeLessThan(SIZE.Stationary[1]);
      expect(info.muzzle[1]).toBeGreaterThan(0.3); const turning = up.has('elevate') ? 'elevate' : 'traverse'; expect(inside('muzzle_point', turning), 'the muzzle follows the aim').toBe(true); if (up.has('elevate') && up.has('traverse')) expect(inside('elevate', 'traverse')).toBe(true);
      for (const h of ['sight_eye', 'eject_point']) if (up.has(h)) expect(inside(h, turning), h).toBe(true); for (const h of ['hand_l_grip', 'hand_r_grip', 'seat_point']) if (up.has(h)) expect(inside(h, 'traverse'), h).toBe(true);
    });
    it('bakes the same picture twice', () => { const f = () => { const b = bake(bakeInput(assemble(makeRecipe(type, style, 3))), 256); return hash(b.color, b.orm, b.normal, ...b.parts.flatMap(p => [p.position, p.normal, p.uv, p.index])); }; expect(f()).toBe(f()); });
  });
  it('separate parts, kits and glass are valid too, and the kit fits back together', async () => {
    const list = [makeRecipe('rifle_modern', 'marksman'), makeRecipe('pistol', 'tactical'), makeRecipe('bow_modern', 'compound'), makeRecipe('sword', 'longsword'), makeRecipe('crossbow', 'modern'), makeRecipe('staff', 'wizard'), ...[3, 4, 5, 6].map(i => randomRecipe(i))].filter((_, i) => mine(i));
    for (const r of list) { const files = await exportFiles(r, { ...DEFAULT_EXPORT, texture: 512, kit: true, parts: true, glass: true }); for (const f of files) if (f.path.endsWith('.glb')) await check(f.bytes, f.path); const bare = glb(files.find(f => f.path.endsWith('_bare.glb'))!.bytes).json, m = assemble(r); expect(files.filter(f => f.path.endsWith('.glb')).length).toBe(2 + m.mounts.filter(x => x.item).length); for (const x of m.mounts.filter(x => !x.owner)) expect(bare.nodes.some((n: { name: string }) => n.name === 'mount_' + x.path), x.path).toBe(true); }
  });
}
