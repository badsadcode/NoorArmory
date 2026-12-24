/**
 * Everything that fits on a weapon, for games where the player picks the attachments.
 *
 * planChoices() walks the tree of mounts: weapon -> mount -> every part that fits -> that part's own mounts, and so on.
 * Parts are built for the place they sit in (a cap is as wide as its scope), so one type can come in several sizes, and
 * equal ones share a file. The result becomes <name>.choices.json:
 *
 *   weapon     { name, file, info, triangles, mounts, loadout }     loadout: mount path -> part, what the weapon wore in NoorArmory
 *   parts      part -> { file, label, group, type, triangles, mounts }
 *   mounts     [{ id, node, label, range?, options: [{ part, z }] }]   hang the part on `node`, moved z metres along the node's +Z;
 *              on a rail it may slide between the two ends of `range`
 *   clashes    [[choice, choice]]   pairs that run through each other at the places given by z. A choice names every step from the
 *              weapon to the part, "optic:scope/lens_front:lens_cap". What hangs on a clashing part is not listed again.
 */
import { Matrix4 } from 'three';
import { assemble, assembleAttachment, attachmentParams, optionsFor, slidePos } from '../core/assemble';
import { ATTACHMENTS } from '../core/catalog';
import { bodyOf, shared, SHARED, type Body } from '../core/clash';
import type { AttachmentInst, Model, Recipe, ResolvedMount } from '../core/types';

export interface Choice { part: string; z: number }
export interface Slot { id: string; node: string; label: string; range?: number[]; options: Choice[] }
export interface Part { file: string; label: string; group: string; type: string; triangles: number; mounts: Slot[] }
export interface PartFile { name: string; type: string; inst: AttachmentInst; host: Record<string, number> }
export interface Plan { mounts: Slot[]; parts: Record<string, Part>; loadout: Record<string, string>; clashes: [string, string][]; files: PartFile[] }

/** parts on parts on parts: rails can carry rails for ever */
const DEEPEST = 5;
const sorted = (o: Record<string, number>) => Object.entries(o).map(([k, v]) => [k, +v.toFixed(4)] as const).sort((a, b) => (a[0] < b[0] ? -1 : 1));

export function planChoices(r: Recipe): Plan {
  const weapon = assemble(r), def = weapon.def, plan: Plan = { mounts: [], parts: {}, loadout: {}, clashes: [], files: [] }, files = new Map<string, string>(), known = new Map<string, string>(), models = new Map<string, Model>();
  const free = (id: string, taken: (n: string) => boolean) => { let n = 1, name = id; while (taken(name)) name = `${id}_${++n}`; return name; };
  interface Fit { m: ResolvedMount; inst: AttachmentInst; own: boolean; z: number; file: string; model: Model; place: Matrix4 }
  /** everything that can go on this mount; `path` is set while we follow what the weapon wears */
  const fitting = (m: ResolvedMount, path: string | null): Fit[] => optionsFor(m, def, r.style).map(a => {
    const worn = path === null ? undefined : r.attachments[path], own = worn?.type === a.id, inst: AttachmentInst = own ? worn! : { type: a.id, slide: worn?.slide ?? 0.5 }, z = slidePos(m, inst.slide ?? 0.5, a.length?.(attachmentParams(a, inst)) ?? 0), host = m.range ? { ...m.host, back: z - m.range[0] } : m.host ?? {};
    const key = JSON.stringify([a.id, sorted(attachmentParams(a, inst)), inst.mats ?? {}, sorted(host)]); let file = files.get(key);
    if (!file) { file = free(a.id, n => models.has(n)); files.set(key, file); models.set(file, assembleAttachment(a.id, inst, host, r)); plan.files.push({ name: file, type: a.id, inst, host }); }
    const place = m.world.clone().multiply(new Matrix4().makeTranslation(0, 0, z)); return { m, inst, own, z, file, model: models.get(file)!, place };
  });
  const below = (f: Fit) => f.model.mounts.map(q => ({ ...q, world: f.place.clone().multiply(q.world) }));

  // ---- the tree of choices, every part once
  const slots = (mounts: ResolvedMount[], up: string | null, deep: number): Slot[] => mounts.map(m => {
    const path = up === null ? null : up + m.id, options = (deep > DEEPEST ? [] : fitting(m, path)).map(f => {
      const next = below(f), here = f.own ? path! + '/' : null, worn = here ? Object.entries(r.attachments).filter(([k]) => k.startsWith(here)).map(([k, v]) => [k.slice(here.length), v]) : [];
      // what fits on a part also depends on which way up it hangs and on how many steps are left
      const key = JSON.stringify([f.file, worn, next.length ? [deep, ...next.map(q => Math.round(q.world.elements[5] * 2))] : 0]); let part = known.get(key);
      if (!part) { const a = ATTACHMENTS[f.inst.type], name = (part = free(f.file, n => !!plan.parts[n])); known.set(key, name); plan.parts[name] = { file: f.file, label: a.label, group: a.group, type: a.id, triangles: 0, mounts: [] }; plan.parts[name].mounts = slots(next, here, deep + 1); }
      if (f.own) plan.loadout[path!] = part; return { part, z: +f.z.toFixed(4) };
    });
    return { id: m.id, node: 'mount_' + m.id, label: m.label, ...(m.range ? { range: m.range.map(x => +x.toFixed(4)) } : {}), options };
  }).filter(s => s.options.length);
  const roots = weapon.mounts.filter(m => m.owner === ''); plan.mounts = slots(roots, '', 1);

  // ---- every place a part can end up in, and which of them get in each other's way
  interface Spot { name: string; steps: [string, string][]; up: Spot | null; body: Body }
  const spots: Spot[] = [], place = (list: Slot[], mounts: ResolvedMount[], up: Spot | null) => {
    for (const s of list) { const m = mounts.find(q => q.id === s.id)!; for (const o of s.options) {
      const part = plan.parts[o.part], model = models.get(part.file)!, at = m.world.clone().multiply(new Matrix4().makeTranslation(0, 0, o.z)), steps: Spot['steps'] = [...(up?.steps ?? []), [s.id, o.part]], spot: Spot = { name: steps.map(x => x.join(':')).join('/'), steps, up, body: bodyOf(model.nodes, at) };
      spots.push(spot); place(part.mounts, model.mounts.map(q => ({ ...q, world: at.clone().multiply(q.world) })), spot);
    } }
  }; place(plan.mounts, roots, null);
  /** can both be on the weapon at once, without one carrying the other? */
  const together = (a: Spot, b: Spot) => { for (let i = 0; ; i++) { const x = a.steps[i], y = b.steps[i]; if (!x || !y) return false; if (x[0] !== y[0]) return true; if (x[1] !== y[1]) return false; } };
  const hit = new Set<string>(), said = (a: Spot, b: Spot) => { for (let x: Spot | null = a; x; x = x.up) for (let y: Spot | null = b; y; y = y.up) if (hit.has(x.name + '|' + y.name) || hit.has(y.name + '|' + x.name)) return true; return false; };
  spots.sort((a, b) => a.steps.length - b.steps.length); // what carries comes before what is carried
  const pairs: [Spot, Spot][] = []; for (let i = 0; i < spots.length; i++) for (let j = 0; j < i; j++) { const a = spots[j].body, b = spots[i].body; if (a.lo[2] < b.hi[2] && b.lo[2] < a.hi[2] && a.lo[1] < b.hi[1] && b.lo[1] < a.hi[1] && a.lo[0] < b.hi[0] && b.lo[0] < a.hi[0] && together(spots[j], spots[i])) pairs.push([spots[j], spots[i]]); }
  pairs.sort((p, q) => p[0].steps.length + p[1].steps.length - q[0].steps.length - q[1].steps.length);
  for (const [a, b] of pairs) if (!said(a, b) && shared(a.body, b.body) > SHARED) { hit.add(a.name + '|' + b.name); plan.clashes.push([a.name, b.name]); }
  return plan;
}
export const CHOICES_README = (name: string) => `${name}_bare.glb is the weapon without attachments. The other GLB files are every part that fits it.
${name}.choices.json says what goes where:

- weapon.mounts lists the mounts, and for each of them the parts that fit. Put the part on the node named there, moved by
  z metres along the node's +Z, without turning it. On a rail it may slide between the two ends of "range".
- parts lists every part with its file, its name for a menu, and its own mounts, which work the same way.
- weapon.loadout is what the weapon wore when it was exported: mount path -> part.
- clashes lists pairs that run through each other, so that a game can refuse them. "optic:scope/lens_front:lens_cap" is the
  cap on the front lens of the scope on the optic mount. Anything carried by a clashing part is not listed again. Only
  attachments are compared, at the places given by z.
`;
