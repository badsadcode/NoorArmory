/**
 * Weapons for games where the player picks the attachments: npx tsx tools/choices.ts <folder> [texture size of the weapons]
 * Writes every bare weapon and every part that fits it as its own GLB, plus kit.json, which says what goes where:
 *   weapons[]  { id, name, file, info, mounts, loadout }     loadout: mount path -> part, the look the style has in NoorArmory
 *   parts{}    file name -> { label, group, type, triangles, mounts }
 *   mounts[]   { id, node, label, range?, options: [{ part, z }] }   hang the part on `node`, moved by z metres along the node's +Z;
 *              on a rail or slot it may slide between the two ends of `range`
 * Parts are built for the place they sit in (a cap is as wide as its scope), so the same type can appear in several sizes.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { assemble, assembleAttachment, optionsFor } from '../src/core/assemble';
import { makeRecipe } from '../src/core/recipe';
import type { Recipe, ResolvedMount } from '../src/core/types';
import { bake, bakeInput } from '../src/bake/bake';
import { glbNodes, textures, weaponInfo } from '../src/export/exporter';
import { writeGLB } from '../src/export/glb';

const [dir = 'choices', size = '1024'] = process.argv.slice(2), WHICH: [string, string][] = [['rifle_modern', 'recon'], ['pistol', 'tactical'], ['shotgun_pump', 'tactical'], ['rifle_bolt', 'longrange']];
/** decoration and second guns would only make the lists longer */
const SKIP = /^(rail_|tally|charm|sling|cloth_|tape_|shell_|butt_|thread_cap|launcher_|shotgun_under|bayonet|hand_stop)/, SMALL = /light|laser|rangefinder|pressure/;
interface Choice { part: string; z: number } interface Slot { id: string; node: string; label: string; range?: number[]; options: Choice[] }
const parts: Record<string, { label: string; group: string; type: string; triangles: number; mounts: Slot[] }> = {}, known = new Map<string, string>(), jobs: (() => Promise<void>)[] = [];
const tri = (b: { parts: { index: ArrayLike<number> }[] }) => b.parts.reduce((a, p) => a + p.index.length / 3, 0);

function slots(r: Recipe, owner: string): Slot[] {
  return assemble(r, { glass: true }).mounts.filter(m => m.owner === owner).map(m => ({ id: m.id, node: 'mount_' + m.id, label: m.label, ...(m.range ? { range: m.range.map(x => +x.toFixed(4)) } : {}), options: options(r, m) })).filter(s => s.options.length);
}
function options(r: Recipe, m: ResolvedMount): Choice[] {
  if (m.path.split('/').length > 4) return [];
  return optionsFor(m, assemble(r).def, r.style).filter(a => !SKIP.test(a.id) && (!/^(front_rail|left|right)$/.test(m.id) || SMALL.test(a.id))).map(a => {
    const own = r.attachments[m.path], inst = own?.type === a.id ? own : { type: a.id, slide: own?.slide ?? (/^(left|right|front_rail)$/.test(m.id) ? 0.9 : 0.5) }, x: Recipe = structuredClone(r);
    for (const k of Object.keys(x.attachments)) if (k.startsWith(m.path + '/')) delete x.attachments[k];
    x.attachments[m.path] = inst; const full = assemble(x, { glass: true }), at = full.mounts.find(q => q.path === m.path)!, node = full.nodes.find(n => n.name === 'attachment_' + m.path.replace(/\//g, '_'))!, z = +node.matrix.elements[14].toFixed(4);
    const key = JSON.stringify([a.id, inst.params ?? {}, Object.entries(at.host ?? {}).map(([k, v]) => [k, +v.toFixed(4)]).sort()]); let part = known.get(key);
    if (!part) {
      for (let n = 1; known.set(key, part = a.id + (n > 1 ? '_' + n : '')), parts[part]; n++); const name = part, info = (parts[name] = { label: a.label, group: a.group, type: a.id, triangles: 0, mounts: [] as Slot[] }); info.mounts = slots(x, m.path);
      jobs.push(async () => { const model = assembleAttachment(a.id, inst, at.host ?? {}, r, true), b = await bake(bakeInput(model), 512); info.triangles = tri(b); writeFileSync(join(dir, name + '.glb'), writeGLB(name, glbNodes(model, b, name, { merge: true, glass: true }), await textures(b))); });
    }
    return { part, z };
  });
}
mkdirSync(dir, { recursive: true }); const weapons = [];
for (const [type, style] of WHICH) {
  const r = makeRecipe(type, style), id = `${type}_${style}`, mounts = slots(r, ''), loadout: Record<string, string> = {}, bare = assemble(r, { bare: true, glass: true }), b = await bake(bakeInput(bare), +size), full = assemble(r);
  // walk the style's own attachments down the tree of choices
  const walk = (list: Slot[], up: string) => { for (const s of list) { const path = up + s.id, t = r.attachments[path]?.type, c = s.options.find(o => parts[o.part].type === t); if (c) { loadout[path] = c.part; walk(parts[c.part].mounts, path + '/'); } } }; walk(mounts, '');
  const info = weaponInfo(bare, b); writeFileSync(join(dir, id + '.glb'), writeGLB(id, glbNodes(bare, b, id, { merge: true, glass: true, extras: { armory: info } }), await textures(b)));
  weapons.push({ id, name: full.recipe.name, file: id, info, triangles: tri(b), mounts, loadout }); console.log(id, Object.keys(loadout).length, 'attachments in its own look');
}
for (const j of jobs) await j();
writeFileSync(join(dir, 'kit.json'), JSON.stringify({ weapons, parts })); console.log(`${weapons.length} weapons, ${Object.keys(parts).length} parts -> ${dir}`);
