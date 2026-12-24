/** Recipe -> Model: runs the build functions, hangs attachments on mounts and works out where every node ends up. */
import { Matrix4 } from 'three';
import { ATTACHMENTS, WEAPONS } from './catalog';
import { Builder, vecMatrix, type Mesh } from './mesh';
import { clamp, hashText, lerp, Rng } from './rng';
import { charmMount } from './sleeve';
import type { AttachmentDef, AttachmentInst, BuildCtx, Era, Inside, MatInst, Model, ModelNode, MountDef, Params, Recipe, ResolvedMount, StyleDef, WeaponDef } from './types';

const defaults = (list: { id: string; def: number }[]): Params => Object.fromEntries(list.map(p => [p.id, p.def]));
const clampParams = (d: { params: { id: string; min: number; max: number }[] }, p: Params) => { for (const q of d.params) p[q.id] = clamp(p[q.id], q.min, q.max); return p; };
export const styleOf = (d: WeaponDef, id: string): StyleDef => d.styles[id] ?? Object.values(d.styles)[0];
export const weaponParams = (d: WeaponDef, r: Pick<Recipe, 'style' | 'params'>): Params => clampParams(d, { ...defaults(d.params), ...styleOf(d, r.style).params, ...r.params });
export const weaponMats = (d: WeaponDef, r: Pick<Recipe, 'style' | 'mats'>): Record<string, MatInst> => ({ ...Object.fromEntries(Object.entries(d.slots).map(([k, s]) => [k, s.mat])), ...styleOf(d, r.style).mats, ...r.mats });
export const attachmentParams = (d: AttachmentDef, a: AttachmentInst): Params => clampParams(d, { ...defaults(d.params), ...a.params });
export const attachmentMats = (d: AttachmentDef, a: AttachmentInst) => ({ ...Object.fromEntries(Object.entries(d.slots).map(([k, s]) => [k, s.mat])), ...a.mats });

/** may this attachment go on this mount of this weapon? */
/** invented eras borrow attachments: both kinds of science fiction share parts and take modern ones, other fiction takes any gun part */
const BORROWS: Partial<Record<Era, Era[]>> = { future: ['modern', 'scifi'], scifi: ['modern', 'future'], fiction: ['modern', 'wartime', 'frontier'] };
const inEra = (list: Era[] | undefined, era: Era) => !list || list.includes(era) || !!BORROWS[era]?.some(e => list.includes(e));
export function fits(a: AttachmentDef, m: MountDef & { world?: Matrix4 }, d: WeaponDef, style: string) {
  const up = m.world ? m.world.elements[5] : 1; // how far the mount's own "up" points up on the weapon
  if (a.facing && (m.kind === 'rail' || m.kind === 'slot') && (a.facing === 'up' ? up < 0.5 : up > -0.5)) return false;
  if (a.room && m.range && m.range[1] - m.range[0] < a.room) return false;
  return a.fits.includes(m.kind) && inEra(a.eras, styleOf(d, style).era) && (!a.when || a.when(m.host ?? {}));
}
export const optionsFor = (m: MountDef & { world?: Matrix4 }, d: WeaponDef, style: string) => Object.values(ATTACHMENTS).filter(a => fits(a, m, d, style));

/** where along its rail an attachment sits; long ones stop before the end */
export function slidePos(m: MountDef, slide: number, length: number) {
  if (!m.range) return 0; const [a, b] = m.range, h = Math.min(length, b - a) / 2;
  const t = lerp(a + h, b - h, clamp(slide, 0, 1));
  return m.kind === 'rail' ? clamp(Math.round(t / 0.01) * 0.01, Math.min(a + h, b - h), Math.max(a + h, b - h)) : t; // rails click into 10 mm slots
}

export interface AssembleOptions { /** leave the attachments off but keep their mounts */ bare?: boolean; /** scopes you can look through */ glass?: boolean }
export function assemble(recipe: Recipe, opt: AssembleOptions = {}): Model {
  const def = WEAPONS[recipe.type]; if (!def) throw new Error('Unknown weapon type: ' + recipe.type);
  const nodes: ModelNode[] = [], mounts: ResolvedMount[] = [], used = new Set<string>();
  const mats: Model['mats'] = { '': weaponMats(def, recipe) }, model: Model = { recipe, def, nodes, mounts, mats, dropped: [] };

  const node = (n: Omit<ModelNode, 'world'>) => { nodes.push({ ...n, world: n.parent < 0 ? n.matrix.clone() : nodes[n.parent].world.clone().multiply(n.matrix) }); return nodes.length - 1; };
  /** builds a weapon or attachment into the node `self`, then whatever hangs on it */
  const run = (self: number, owner: string, build: (c: BuildCtx) => void, p: Params, host: Record<string, number>, seedText: string) => {
    const make = () => new Builder(recipe.detail, opt.glass, def.coarse), g = make(), mine: [MountDef, number][] = [], prefix = owner ? owner.replace(/\//g, '_') + '_' : '';
    /** what a build function can add to the node `to`; a part gets the same again for itself, so parts can sit on parts */
    const inside = (to: number): Inside => ({
      part(name, pivot, fn, motion, rot) { const b = make(), n = node({ name: prefix + name, owner, parent: to, matrix: vecMatrix(pivot, rot), kind: 'part', motion }); fn(b, inside(n)); if (b.mesh.tri.length) nodes[n].mesh = b.mesh; else if (n === nodes.length - 1) nodes.pop(); },
      mount(m) { mine.push([m, to]); if (m.kind === 'sling' && m.host?.charm !== 0) mine.push([charmMount(m.pos, 0.004, 0.007, m.pos[0] > 0.005 ? 1 : 0), to]); }, // whatever holds a sling can hold a charm
      anchor(id, pos, rot) { node({ name: prefix + id, owner, parent: to, matrix: vecMatrix(pos, rot), kind: 'anchor' }); },
    });
    build({
      g, p, host, style: recipe.style, rng: new Rng(hashText(seedText) ^ recipe.seed),
      ...inside(self),
    });
    if (g.mesh.tri.length) nodes[self].mesh = g.mesh as Mesh;
    for (const [m, to] of mine) {
      const path = owner ? `${owner}/${m.id}` : m.id, inst = recipe.attachments[path], a = inst && ATTACHMENTS[inst.type];
      const at = vecMatrix(m.pos, m.rot), n = node({ name: 'mount_' + path.replace(/\//g, '_'), owner, parent: to, matrix: at, kind: 'mount' });
      const rm: ResolvedMount = { ...m, path, owner, world: nodes[n].world }; mounts.push(rm);
      if (!inst) continue; used.add(path);
      if (!a || !fits(a, rm, def, recipe.style)) { model.dropped.push(path); continue; }
      rm.item = inst; if (opt.bare) continue;
      const ap = attachmentParams(a, inst), z = slidePos(m, inst.slide ?? 0.5, a.length?.(ap) ?? 0);
      if (m.range) rm.host = { ...m.host, back: z - m.range[0] }; // how much rail is left behind it
      mats[path] = attachmentMats(a, inst);
      const an = node({ name: 'attachment_' + path.replace(/\//g, '_'), owner: path, parent: n, matrix: new Matrix4().makeTranslation(0, 0, z), kind: 'attachment' });
      run(an, path, a.build, ap, rm.host ?? {}, a.id + path);
    }
  };
  const root = node({ name: 'weapon', owner: '', parent: -1, matrix: new Matrix4(), kind: 'body' });
  run(root, '', def.build, weaponParams(def, recipe), {}, def.id);
  for (const k of Object.keys(recipe.attachments)) if (!used.has(k)) model.dropped.push(k);
  return model;
}

/** one attachment by itself, origin at its mounting face: for thumbnails and for separate export */
export function assembleAttachment(type: string, inst: AttachmentInst, host: Record<string, number>, look: Pick<Recipe, 'seed' | 'wear' | 'dirt' | 'rust' | 'detail'>, glass = false): Model {
  const a = ATTACHMENTS[type], g = new Builder(look.detail, glass), nodes: ModelNode[] = [], I = () => new Matrix4();
  nodes.push({ name: 'attachment', owner: '', parent: -1, matrix: I(), world: I(), kind: 'attachment' });
  const mounts: ResolvedMount[] = [], add = (to: number, name: string, m: Matrix4, kind: ModelNode['kind'], motion?: ModelNode['motion']) => nodes.push({ name, owner: '', parent: to, matrix: m, world: nodes[to].world.clone().multiply(m), kind, motion }) - 1;
  const inside = (to: number): Inside => ({ // the same as in assemble(), without other attachments
    part(name, pivot, fn, motion, rot) { const b = new Builder(look.detail, glass), n = add(to, name, vecMatrix(pivot, rot), 'part', motion); fn(b, inside(n)); nodes[n].mesh = b.mesh; },
    mount(m) { for (const q of m.kind === 'sling' && m.host?.charm !== 0 ? [m, charmMount(m.pos, 0.004, 0.007, m.pos[0] > 0.005 ? 1 : 0)] : [m]) { const n = add(to, 'mount_' + q.id, vecMatrix(q.pos, q.rot), 'mount'); mounts.push({ ...q, path: q.id, owner: '', world: nodes[n].world }); } },
    anchor(id, pos, rot) { add(to, id, vecMatrix(pos, rot), 'anchor'); },
  });
  a.build({
    g, p: attachmentParams(a, inst), host, style: '', rng: new Rng(hashText(a.id) ^ look.seed),
    ...inside(0),
  });
  nodes[0].mesh = g.mesh;
  const recipe: Recipe = { version: 1, name: a.label, type: '', style: '', params: {}, mats: {}, attachments: {}, ...look };
  return { recipe, def: undefined as unknown as WeaponDef, nodes, mounts, mats: { '': attachmentMats(a, inst) }, dropped: [] };
}
