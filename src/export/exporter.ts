/** Turns a recipe into files. */
import { Matrix4 } from 'three';
import { assemble, assembleAttachment } from '../core/assemble';
import { ATTACHMENTS, WEAPONS } from '../core/catalog';
import { carryPose } from '../core/carry';
import { styleOf } from '../core/assemble';
import { weaponFacts } from '../core/facts';
import { motionOf } from '../core/motion';
import type { Model, Recipe } from '../core/types';
import { bake, bakeInput, type Baked, type BakeInput } from '../bake/bake';
import { CHOICES_README, planChoices } from './choices';
import { makeClips } from './clips';
import { writeGLB, type GlbClip, type GlbMesh, type GlbNode } from './glb';
import { LEVELS, lodModel, NEAR } from './lod';
import { manifestBytes, recipeBytes, type Papers } from './manifest';
import { encodePNG } from './png';

export interface OutFile { path: string; bytes: Uint8Array }
export interface ExportOptions {
  name: string; texture: 512 | 1024 | 2048 | 4096;
  /** one file, everything in one mesh with one material and one atlas: what AvatarLab and most importers like best */ complete: boolean;
  /** the complete file keeps moving parts and attachments as separate nodes, all on the same atlas. Stationary guns always do */ parts: boolean;
  /** weapon without attachments plus one file per attachment */ kit: boolean;
  /** bare weapon, every part that fits it, and a list of what goes where (choices.ts) */ choices: boolean;
  /** thin see-through panes as a second, blended material; otherwise they are left out. Scopes are then hollow, so one can look through them */ glass: boolean;
  /** simpler versions of the complete file for a distance: <name>.lod1.glb, <name>.lod2.glb */ lods: boolean;
  /** Fire, Cycle and Reload as animations; only with `parts` */ clips: boolean;
  /** <name>.noor.json and <name>.recipe.json (Noor Interchange) */ manifest: boolean;
  /** time stamp in the manifest; default: now */ created?: string;
}
export const DEFAULT_EXPORT: ExportOptions = { name: '', texture: 2048, complete: true, parts: false, kit: false, choices: false, glass: false, lods: false, clips: false, manifest: true };
export type Baker = (i: BakeInput, size: number) => Promise<Baked> | Baked;
export const safeName = (s: string) => s.normalize('NFKD').replace(/[^\w-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'weapon';

/** what a game needs to know, on the root node */
export function weaponInfo(m: Model, b: Baked) {
  const w = m.nodes, find = (id: string) => w.filter(n => n.kind === 'anchor' && (n.name === id || n.name.endsWith('_' + id))), len = extent(m, b);
  const second = find('hand_l_grip').pop(), muzzle = find('muzzle_point').pop(), P = (n?: (typeof w)[number]) => (n ? [n.world.elements[12], n.world.elements[13], n.world.elements[14]].map(x => +x.toFixed(4)) : undefined);
  return { type: m.recipe.type, style: m.recipe.style, seed: m.recipe.seed, hold: holdOf(m), socket: m.def.socket, secondHand: P(second), muzzle: P(muzzle), ...(find('second_muzzle').length ? { secondMuzzle: P(find('second_muzzle').pop()) } : {}), carry: Object.fromEntries(m.def.carry.map(s => [s, carryPose(s, m.def.hold, len)])), ...weaponFacts(m) };
}
/** where the origin is: loose ammunition stands on its underside, a magazine hangs from its mouth, stationary guns stand on the ground, everything else sits in the hand */
export const pivotOf = (type: string): Papers['pivot'] => (WEAPONS[type]?.hold === 'placed' ? 'ground' : type.startsWith('ammo_') ? 'bottom' : type === 'magazine' ? 'mount' : 'grip');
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
  if (!o.merge) return m.nodes.map((n, i) => ({ name: i ? n.name : name, parent: n.parent, matrix: n.matrix, mesh: of(n.name), extras: i ? partExtras(m, n) ?? mountExtras(m, n.name) : o.extras }));
  const at = new Map(m.nodes.map(n => [n.name, n.world])), pick = (clear: boolean) => mergeInto(parts.filter(p => !!p.clear === clear).map(p => ({ p, m: at.get(p.name.replace(/_glass$/, ''))! })));
  return [{ name, parent: -1, matrix: new Matrix4(), mesh: [pick(false), pick(true)].filter(x => x !== null), extras: o.extras }, ...m.nodes.filter(n => n.kind === 'mount' || n.kind === 'anchor').map(n => ({ name: n.name, parent: 0, matrix: n.world, extras: mountExtras(m, n.name) }))];
}
/** how a separate part moves, in the node's own space; see core/motion.ts */
const partExtras = (m: Model, n: Model['nodes'][number]) => { if (!m.def) return undefined; const q = motionOf(m, n); return q.length ? { noor: { v: 1, motion: q } } : undefined; };
const mountExtras = (m: Model, node: string) => { const x = m.mounts.find(q => 'mount_' + q.path.replace(/\//g, '_') === node); return x ? { mount: x.kind, ...(x.range ? { range: x.range } : {}), ...(x.item ? { attachment: x.item.type } : {}) } : undefined; };

export async function exportFiles(r: Recipe, opt: ExportOptions, run: Baker = bake, step: (label: string, done: number) => void = () => {}): Promise<OutFile[]> {
  const name = safeName(opt.name || r.name), files: OutFile[] = [], glass = { glass: opt.glass }, m = assemble(r, glass), kit = opt.kit ? m.mounts.filter(x => x.item && ATTACHMENTS[x.item.type]) : [], created = opt.created ?? new Date().toISOString();
  if (opt.choices) { step('Working out what fits', 0); await new Promise(ok => setTimeout(ok, 30)); } const plan = opt.choices ? planChoices(r) : null; // the pause lets the window draw the label
  const total = (opt.complete ? 1 : 0) + (opt.complete && opt.lods ? LEVELS.length : 0) + (opt.kit ? 1 + kit.length : 0) + (plan ? 1 + plan.files.length : 0); let done = 0;
  const split = opt.parts || m.def.hold === 'placed'; // in one piece, a stationary gun could not aim
  type Extra = { merge?: boolean; clips?: GlbClip[]; noor?: Record<string, unknown> };
  /** bakes one model and adds it as a file */
  const emit = async (path: string, model: Model, node: string, tex: number, x: Extra = {}) => {
    step(path, done++ / total); const b = await run(bakeInput(model), tex), extras: { armory?: ReturnType<typeof weaponInfo>; noor?: object } = { ...(model.def ? { armory: weaponInfo(model, b) } : {}), ...(x.noor ? { noor: { v: 1, ...x.noor } } : {}) };
    const bytes = writeGLB(node, glbNodes(model, b, node, { merge: x.merge ?? !(split && model.def), glass: opt.glass, extras: Object.keys(extras).length ? { ...extras } : undefined }), await textures(b), x.clips); files.push({ path, bytes });
    const { lo, hi } = bounds(model, b); return { info: extras.armory, bytes, bounds: { min: lo, max: hi }, triangles: b.parts.reduce((a, p) => a + (p.clear && !opt.glass ? 0 : p.index.length / 3), 0) };
  };
  const style = styleOf(m.def, r.style), tags = [...new Set(['weapon', m.def.family.toLowerCase(), style.era, r.type, ...m.def.tags.split(' ')])], recipe = recipeBytes(r), key = `${r.type}/${r.style}/${r.seed}/${name}`;
  const papers = async (dir: string, p: Pick<Papers, 'name' | 'key' | 'files' | 'bounds' | 'lods' | 'tags' | 'pivot' | 'info'>, recipeFile: string) => { files.push({ path: `${dir}${p.name}.noor.json`, bytes: await manifestBytes({ ...p, files: [...p.files, { path: recipeFile, bytes: recipe, role: 'recipe' }], recipe: r, recipeFile, created }) }); };
  const info = { type: r.type, style: r.style, ...weaponFacts(m) };

  if (opt.complete) {
    const size = (b: { min: number[]; max: number[] }) => Math.max(...b.max.map((h, i) => h - b.min[i]));
    const clips = split && opt.clips ? makeClips(m, info.action) : undefined, main = await emit(name + '.glb', m, name, opt.texture, { clips }), len = size(main.bounds);
    const mine: Papers['files'] = [{ path: name + '.glb', bytes: main.bytes, role: 'model' }], lods: Papers['lods'] = [{ level: 0, triangles: main.triangles }];
    if (opt.lods) for (const l of LEVELS) {
      if (l.triangles > lods.at(-1)!.triangles * 0.75) { done++; continue; } // already as simple as that
      const far = l.far ? +(l.far * len).toFixed(2) : 0, level = lods.length, path = `${name}.lod${level}.glb`, x = await emit(path, lodModel(r, l), name, Math.min(l.texture, opt.texture), { merge: m.def.hold !== 'placed', noor: { lod: level, ...(far ? { max_distance: far } : {}) } });
      mine.push({ path, bytes: x.bytes, role: 'lod', lod: level }); lods.push({ level, triangles: x.triangles, ...(far ? { max_distance: far } : {}) });
    }
    if (lods.length > 1) { lods[0].max_distance = +(NEAR * len).toFixed(2); delete lods.at(-1)!.max_distance; }
    if (opt.manifest) { files.push({ path: name + '.recipe.json', bytes: recipe }); await papers('', { name, key, files: mine, bounds: main.bounds, lods, tags, pivot: pivotOf(r.type), info: { ...info, ...(clips?.length ? { clips: clips.map(c => c.name) } : {}) } }, name + '.recipe.json'); }
  }
  const recipeFile = name + '.recipe.json', bareInfo = (b: Model) => ({ type: r.type, style: r.style, ...weaponFacts(b) });
  /** the papers of one file in a folder with several */
  const one = async (dir: string, f: string, x: Awaited<ReturnType<typeof emit>>, pivot: Papers['pivot'], more: Record<string, unknown>, tag: string[]) => { if (opt.manifest) await papers(dir, { name: f, key: `${key}/${f}`, files: [{ path: f + '.glb', bytes: x.bytes, role: 'model' }], bounds: x.bounds, lods: [{ level: 0, triangles: x.triangles }], tags: tag, pivot, info: more }, recipeFile); };
  if (opt.kit) {
    const dir = name + '_kit/', bareModel = assemble(r, { bare: true, ...glass }), bare = await emit(`${dir}${name}_bare.glb`, bareModel, name, opt.texture);
    if (opt.manifest) files.push({ path: dir + recipeFile, bytes: recipe }); await one(dir, name + '_bare', bare, pivotOf(r.type), bareInfo(bareModel), tags);
    const used = new Set<string>(); // the same attachment may sit on two mounts
    for (const x of kit) {
      let f = safeName(x.path.replace(/\//g, '_') + '_' + x.item!.type); while (used.has(f)) f += '_2'; used.add(f);
      const a = await emit(`${dir}${f}.glb`, assembleAttachment(x.item!.type, x.item!, x.host ?? {}, r, opt.glass), f, Math.min(1024, opt.texture)); await one(dir, f, a, 'mount', { attachment: x.item!.type, mount: 'mount_' + x.path.replace(/\//g, '_') }, ['weapon attachment', ATTACHMENTS[x.item!.type].group.toLowerCase(), x.item!.type]);
    }
    files.push({ path: `${name}_kit/README.txt`, bytes: new TextEncoder().encode(`Put each attachment on the node of the weapon it belongs to, without moving or turning it.\n\n${kit.map(x => { const nm = 'mount_' + x.path.replace(/\//g, '_'), a = m.nodes.find(n => n.name === 'attachment_' + x.path.replace(/\//g, '_')); return `${nm}: ${ATTACHMENTS[x.item!.type].label}, ${((a?.matrix.elements[14] ?? 0) * 1000).toFixed(0)} mm along the node's +Z`; }).join('\n')}\n`) });
  }
  if (plan) {
    const dir = name + '_choices/', list = name + '.choices.json', bareModel = assemble(r, { bare: true, ...glass }), size = Math.min(opt.texture, Math.max(512, opt.texture / 4)), text = (s: string) => new TextEncoder().encode(s);
    const bare = await emit(`${dir}${name}_bare.glb`, bareModel, name, opt.texture); if (opt.manifest) files.push({ path: dir + recipeFile, bytes: recipe }); await one(dir, name + '_bare', bare, pivotOf(r.type), { ...bareInfo(bareModel), choices: list }, tags);
    for (const f of plan.files) {
      const a = await emit(`${dir}${f.name}.glb`, assembleAttachment(f.type, f.inst, f.host, r, opt.glass), f.name, size); for (const p of Object.values(plan.parts)) if (p.file === f.name) p.triangles = a.triangles;
      await one(dir, f.name, a, 'mount', { attachment: f.type }, ['weapon attachment', ATTACHMENTS[f.type].group.toLowerCase(), f.type]);
    }
    files.push({ path: dir + list, bytes: text(JSON.stringify({ version: 1, weapon: { name: r.name, file: name + '_bare', info: bare.info, triangles: bare.triangles, mounts: plan.mounts, loadout: plan.loadout }, parts: plan.parts, clashes: plan.clashes }, null, 1) + '\n') }, { path: dir + 'README.txt', bytes: text(CHOICES_README(name)) });
  }
  step('Done', 1); return files;
}
