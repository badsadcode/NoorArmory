/**
 * The papers that travel with a model: <name>.noor.json and <name>.recipe.json, as Noor Interchange 0.4 asks.
 * https://github.com/badsadcode/NoorEngine/blob/main/docs/interchange/NOOR_INTERCHANGE.md
 *
 * Two things differ from the letter of the spec, and both are written into every manifest instead of being kept quiet:
 * weapons have no `kind` of their own yet, so they are props with the tag "weapon", and their origin is the grip, not
 * the bottom centre, because that is where a hand takes them; stationary guns have it on the ground under the point they turn on, which a long trail moves away from the bottom centre (`noorarmory.pivot`).
 */
import pkg from '../../package.json';
import type { Recipe } from '../core/types';

/** fixed for good: asset ids are derived from it, and changing it would give every weapon a new identity */
const NAMESPACE = '6f0b1c1e-5d0a-5b7e-9c55-6e6f6f726d79';
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const sha256 = async (b: Uint8Array) => hex(await crypto.subtle.digest('SHA-256', b as BufferSource));
/** UUID v5: the same key always gives the same id */
export async function uuid5(key: string) {
  const ns = Uint8Array.from(NAMESPACE.replace(/-/g, '').match(/../g)!.map(x => parseInt(x, 16))), k = new TextEncoder().encode(key), all = new Uint8Array(16 + k.length); all.set(ns); all.set(k, 16);
  const h = new Uint8Array(await crypto.subtle.digest('SHA-1', all)).slice(0, 16); h[6] = (h[6] & 15) | 0x50; h[8] = (h[8] & 63) | 0x80; return hex(h).replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-');
}
/** the project file under its Interchange name; NoorArmory opens it like any .armory file */
export const recipeBytes = (r: Recipe) => new TextEncoder().encode(JSON.stringify(r, null, 2) + '\n');

export interface Papers {
  name: string; /** what makes this asset itself; stays the same when it is exported again */ key: string; recipe: Recipe; recipeFile: string;
  files: { path: string; bytes: Uint8Array; role: 'model' | 'lod' | 'recipe'; lod?: number }[];
  bounds: { min: number[]; max: number[] }; lods: { level: number; triangles: number; max_distance?: number }[];
  tags: string[]; created: string; pivot: 'grip' | 'bottom' | 'ground' | 'mount'; info: Record<string, unknown>;
}
export async function manifestBytes(p: Papers) {
  const round = (v: number[]) => v.map(x => +x.toFixed(4) + 0), files = await Promise.all(p.files.map(async f => ({ path: f.path, role: f.role, ...(f.lod ? { lod: f.lod } : {}), sha256: await sha256(f.bytes) })));
  return new TextEncoder().encode(JSON.stringify({
    noor_interchange: '0.4', id: await uuid5(p.key), name: p.name, kind: 'prop',
    generator: { tool: 'NoorArmory', version: pkg.version, determinism: 'same_platform' }, recipe: { file: p.recipeFile, seed: p.recipe.seed, sha256: files.find(f => f.role === 'recipe')!.sha256 }, created: p.created,
    space: { up: '+Y', forward: '+Z', handedness: 'right', units: 'meters' }, bounds: { min: round(p.bounds.min), max: round(p.bounds.max) }, files, lods: p.lods, collision: 'none', markers: {}, tags: p.tags,
    validation: { gltf_validator: 'not_run' }, noorarmory: { pivot: p.pivot, ...p.info },
  }, null, 2) + '\n');
}
