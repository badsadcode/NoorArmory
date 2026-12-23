/** Turns a recipe into files. */
import { Matrix4 } from 'three';
import { assemble, assembleAttachment } from '../core/assemble';
import { ATTACHMENTS } from '../core/catalog';
import { carryPose } from '../core/carry';
import type { Model, Recipe } from '../core/types';
import { bake, bakeInput, type Baked, type BakeInput } from '../bake/bake';
import { writeGLB, type GlbMesh, type GlbNode } from './glb';
import { encodePNG } from './png';

export interface OutFile { path: string; bytes: Uint8Array }
export interface ExportOptions {
  name: string; texture: 512 | 1024 | 2048 | 4096;
  /** one file, everything in one mesh with one material and one atlas: what AvatarLab and most importers like best */ complete: boolean;
  /** the complete file keeps moving parts and attachments as separate nodes, all on the same atlas */ parts: boolean;
  /** weapon without attachments plus one file per attachment */ kit: boolean;
  /** thin see-through panes as a second, blended material; otherwise they are left out */ glass: boolean;
}
export const DEFAULT_EXPORT: ExportOptions = { name: '', texture: 2048, complete: true, parts: false, kit: false, glass: false };
export type Baker = (i: BakeInput, size: number) => Promise<Baked> | Baked;
export const safeName = (s: string) => s.normalize('NFKD').replace(/[^\w-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'weapon';

/** what a game needs to know, on the root node */
export function weaponInfo(m: Model, b: Baked) {
  const w = m.nodes, find = (id: string) => w.filter(n => n.kind === 'anchor' && (n.name === id || n.name.endsWith('_' + id))), len = extent(m, b);
  const second = find('hand_l_grip').pop(), muzzle = find('muzzle_point').pop(), P = (n?: (typeof w)[number]) => (n ? [n.world.elements[12], n.world.elements[13], n.world.elements[14]].map(x => +x.toFixed(4)) : undefined);
  return { type: m.recipe.type, style: m.recipe.style, seed: m.recipe.seed, hold: holdOf(m), socket: m.def.socket, secondHand: P(second), muzzle: P(muzzle), carry: Object.fromEntries(m.def.carry.map(s => [s, carryPose(s, m.def.hold, len)])) };
}
/** long grips are for two hands */
export const holdOf = (m: Model) => (m.def.hold === 'one' && m.nodes.some(n => n.name === 'hand_l_grip') ? 'two' : m.def.hold);
export function bounds(m: Model, b: Baked) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], at = new Map(m.nodes.map(n => [n.name, n.world.elements]));
  for (const p of b.parts) { const e = at.get(p.name.replace(/_glass$/, ''))!; for (let i = 0; i < p.position.length; i += 3) for (let r = 0; r < 3; r++) { const v = e[r] * p.position[i] + e[4 + r] * p.position[i + 1] + e[8 + r] * p.position[i + 2] + e[12 + r]; if (v < lo[r]) lo[r] = v; if (v > hi[r]) hi[r] = v; } } return { lo, hi };
}
const extent = (m: Model, b: Baked) => { const { lo, hi } = bounds(m, b); return Math.max(...hi.map((h, i) => h - lo[i])); };

export async function textures(b: Baked) {
  const flip = (d: Uint8Array) => { const o = new Uint8Array(d.length), row = b.size * 4; for (let y = 0; y < b.size; y++) o.set(d.subarray(y * row, (y + 1) * row), (b.size - 1 - y) * row); return encodePNG(o, b.size, b.size); };
  const [color, orm, normal, emissive] = await Promise.all([flip(b.color), flip(b.orm), flip(b.normal), b.emissive ? flip(b.emissive) : undefined]); return { color, orm, normal, emissive };
}
const mergeInto = (list: { p: GlbMesh; m: Matrix4 }[]): GlbMesh | null => {
  if (!list.length) return null; const nv = list.reduce((a, x) => a + x.p.position.length, 0), P = new Float32Array(nv), N = new Float32Array(nv), U = new Float32Array(nv / 3 * 2), I = new Uint32Array(list.reduce((a, x) => a + x.p.index.length, 0)); let v = 0, i = 0;
  for (const { p, m } of list) { const e = m.elements, n = p.position.length / 3; for (let k = 0; k < n; k++) { const q = k * 3, o = (v + k) * 3; let l = 0; for (let r = 0; r < 3; r++) { P[o + r] = e[r] * p.position[q] + e[4 + r] * p.position[q + 1] + e[8 + r] * p.position[q + 2] + e[12 + r]; N[o + r] = e[r] * p.normal[q] + e[4 + r] * p.normal[q + 1] + e[8 + r] * p.normal[q + 2]; l += N[o + r] ** 2; } l = Math.sqrt(l) || 1; for (let r = 0; r < 3; r++) N[o + r] /= l; } U.set(p.uv, v * 2); for (let k = 0; k < p.index.length; k++) I[i + k] = p.index[k] + v; v += n; i += p.index.length; }
  return { position: P, normal: N, uv: U, index: I, clear: list[0].p.clear };
};
/** glTF nodes for a baked model. `merge`: one mesh at the grip; mounts and anchors stay as empty nodes. */
export function glbNodes(m: Model, b: Baked, name: string, o: { merge: boolean; glass: boolean; extras?: Record<string, unknown> }): GlbNode[] {
  const parts = b.parts.filter(p => !p.clear || o.glass), of = (n: string) => parts.filter(p => p.name === n || (p.clear && p.name === n + '_glass'));
  if (!o.merge) return m.nodes.map((n, i) => ({ name: i ? n.name : name, parent: n.parent, matrix: n.matrix, mesh: of(n.name), extras: i ? mountExtras(m, n.name) : o.extras }));
  const at = new Map(m.nodes.map(n => [n.name, n.world])), pick = (clear: boolean) => mergeInto(parts.filter(p => !!p.clear === clear).map(p => ({ p, m: at.get(p.name.replace(/_glass$/, ''))! })));
  return [{ name, parent: -1, matrix: new Matrix4(), mesh: [pick(false), pick(true)].filter(x => x !== null), extras: o.extras }, ...m.nodes.filter(n => n.kind === 'mount' || n.kind === 'anchor').map(n => ({ name: n.name, parent: 0, matrix: n.world, extras: mountExtras(m, n.name) }))];
}
const mountExtras = (m: Model, node: string) => { const x = m.mounts.find(q => 'mount_' + q.path.replace(/\//g, '_') === node); return x ? { mount: x.kind, ...(x.range ? { range: x.range } : {}), ...(x.item ? { attachment: x.item.type } : {}) } : undefined; };

export async function exportFiles(r: Recipe, opt: ExportOptions, run: Baker = bake, step: (label: string, done: number) => void = () => {}): Promise<OutFile[]> {
  const name = safeName(opt.name || r.name), files: OutFile[] = [], m = assemble(r), kit = opt.kit ? m.mounts.filter(x => x.item && ATTACHMENTS[x.item.type]) : [], total = (opt.complete ? 1 : 0) + (opt.kit ? 1 + kit.length : 0); let done = 0;
  const emit = async (path: string, model: Model, node: string, o: { merge: boolean }, tex: number) => { step(path, done++ / total); const b = await run(bakeInput(model), tex); files.push({ path, bytes: writeGLB(node, glbNodes(model, b, node, { ...o, glass: opt.glass, extras: model.def ? { armory: weaponInfo(model, b) } : undefined }), await textures(b)) }); };
  if (opt.complete) await emit(name + '.glb', m, name, { merge: !opt.parts }, opt.texture);
  if (opt.kit) {
    await emit(`${name}_kit/${name}_bare.glb`, assemble(r, { bare: true }), name, { merge: !opt.parts }, opt.texture);
    const used = new Set<string>(); // the same attachment may sit on two mounts
    for (const x of kit) { let f = safeName(x.path.replace(/\//g, '_') + '_' + x.item!.type); while (used.has(f)) f += '_2'; used.add(f); await emit(`${name}_kit/${f}.glb`, assembleAttachment(x.item!.type, x.item!, x.host ?? {}, r), f, { merge: !opt.parts }, Math.min(1024, opt.texture)); }
    files.push({ path: `${name}_kit/README.txt`, bytes: new TextEncoder().encode(`Put each attachment on the node of the weapon it belongs to, without moving or turning it.\n\n${kit.map(x => { const nm = 'mount_' + x.path.replace(/\//g, '_'), a = m.nodes.find(n => n.name === 'attachment_' + x.path.replace(/\//g, '_')); return `${nm}: ${ATTACHMENTS[x.item!.type].label}, ${((a?.matrix.elements[14] ?? 0) * 1000).toFixed(0)} mm along the node's +Z`; }).join('\n')}\n`) });
  }
  step('Done', 1); return files;
}
