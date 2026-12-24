/**
 * Do two attachments run through each other?
 *
 * Attachments sit a little sunk into whatever carries them, so touching is normal. A clash is two attachments that are
 * not carried by one another and share real volume. That volume is measured by sampling: lines along Z through the box
 * both have in common, and on every line the stretches that lie inside a solid of each.
 *
 * Only attachments are compared with each other, at rest: a weapon's own body and moving parts are not looked at.
 */
import type { Matrix4 } from 'three';
import { ATTACHMENTS } from './catalog';
import { assembleAttachment, attachmentParams, slidePos } from './assemble';
import type { AttachmentInst, Model, ModelNode, Recipe, ResolvedMount } from './types';

/** distance between the sampling lines, metres */
const STEP = 0.001;
/** What two parts may share, cubic metres: a cube of 6 mm. A ring hooked into a loop stays below it, whatever looks wrong is above. */
export const SHARED = 200e-9;

/** one closed solid in the weapon's space: nine numbers per triangle, and its box */
interface Solid { t: Float64Array; lo: number[]; hi: number[] }
export interface Body { solids: Solid[]; lo: number[]; hi: number[] }

export function bodyOf(nodes: Pick<ModelNode, 'mesh' | 'world'>[], place?: Matrix4): Body {
  const all: Body = { solids: [], lo: [9, 9, 9], hi: [-9, -9, -9] };
  for (const n of nodes) {
    if (!n.mesh) continue; const { pos, tri, surf, surfaces } = n.mesh, e = (place ? place.clone().multiply(n.world) : n.world).elements, P = new Float64Array(pos.length);
    for (let i = 0; i < pos.length; i += 3) for (let r = 0; r < 3; r++) P[i + r] = e[r] * pos[i] + e[4 + r] * pos[i + 1] + e[8 + r] * pos[i + 2] + e[12 + r];
    const up = Array.from({ length: pos.length / 3 }, (_, i) => i), root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let t = 0; t < tri.length; t += 3) { up[root(tri[t])] = root(tri[t + 1]); up[root(tri[t + 2])] = root(tri[t + 1]); }
    const by = new Map<number, number[]>(); for (let t = 0; t < tri.length; t += 3) { if (surfaces[surf[t / 3]].slot === 'clear') continue; const k = root(tri[t]); let l = by.get(k); if (!l) by.set(k, (l = [])); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) l.push(P[tri[t + c] * 3 + r]); }
    for (const l of by.values()) { const s: Solid = { t: Float64Array.from(l), lo: [9, 9, 9], hi: [-9, -9, -9] }; for (let i = 0; i < l.length; i++) { const r = i % 3; if (l[i] < s.lo[r]) s.lo[r] = l[i]; if (l[i] > s.hi[r]) s.hi[r] = l[i]; } all.solids.push(s); for (let r = 0; r < 3; r++) { all.lo[r] = Math.min(all.lo[r], s.lo[r]); all.hi[r] = Math.max(all.hi[r], s.hi[r]); } }
  }
  return all;
}

/** the stretches along Z inside the body, for every line of the grid over the box lo..hi */
function stretches(b: Body, lo: number[], hi: number[], nx: number, ny: number, step: number): number[][] {
  const out: number[][] = Array.from({ length: nx * ny }, () => []);
  for (const s of b.solids) {
    if ([0, 1, 2].some(r => s.lo[r] > hi[r] || s.hi[r] < lo[r])) continue; const T = s.t, hits = new Map<number, number[]>();
    for (let i = 0; i < T.length; i += 9) {
      const ax = T[i], ay = T[i + 1], bx = T[i + 3], by = T[i + 4], cx = T[i + 6], cy = T[i + 7], det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(det) < 1e-16) continue;
      const x0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - lo[0]) / step)), x1 = Math.min(nx - 1, Math.floor((Math.max(ax, bx, cx) - lo[0]) / step)), y0 = Math.max(0, Math.ceil((Math.min(ay, by, cy) - lo[1]) / step)), y1 = Math.min(ny - 1, Math.floor((Math.max(ay, by, cy) - lo[1]) / step));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = lo[0] + x * step - ax, py = lo[1] + y * step - ay, u = (px * (cy - ay) - (cx - ax) * py) / det, v = ((bx - ax) * py - px * (by - ay)) / det; if (u < 0 || v < 0 || u + v > 1) continue;
        const k = y * nx + x, z = T[i + 2] + u * (T[i + 5] - T[i + 2]) + v * (T[i + 8] - T[i + 2]); const l = hits.get(k); if (l) l.push(z); else hits.set(k, [z]);
      }
    }
    for (const [k, l] of hits) if (l.length % 2 === 0) { l.sort((p, q) => p - q); for (let i = 0; i < l.length; i += 2) out[k].push(l[i], l[i + 1]); } // an odd count grazed an edge: skip the line
  }
  for (const l of out) if (l.length > 2) { const p: number[][] = []; for (let i = 0; i < l.length; i += 2) p.push([l[i], l[i + 1]]); p.sort((a, b) => a[0] - b[0]); l.length = 0; for (const [a, b] of p) if (l.length && a <= l[l.length - 1]) l[l.length - 1] = Math.max(l[l.length - 1], b); else l.push(a, b); }
  return out;
}
/** volume both bodies fill, cubic metres */
export function shared(a: Body, b: Body): number {
  const lo = a.lo.map((v, r) => Math.max(v, b.lo[r])), hi = a.hi.map((v, r) => Math.min(v, b.hi[r])); if (lo.some((v, r) => v >= hi[r])) return 0;
  const from = [lo[0] + STEP * 0.4137, lo[1] + STEP * 0.3719, lo[2]], nx = Math.floor((hi[0] - from[0]) / STEP) + 1, ny = Math.floor((hi[1] - from[1]) / STEP) + 1; if (nx < 1 || ny < 1) return 0;
  const A = stretches(a, from, hi, nx, ny, STEP), B = stretches(b, from, hi, nx, ny, STEP); let sum = 0;
  for (let k = 0; k < A.length; k++) for (let i = 0; i < A[k].length; i += 2) for (let j = 0; j < B[k].length; j += 2) sum += Math.max(0, Math.min(A[k][i + 1], B[k][j + 1]) - Math.max(A[k][i], B[k][j]));
  return sum * STEP * STEP;
}

/** is one of these mounts on the attachment that sits on the other? */
export const carries = (a: string, b: string) => a === b || a.startsWith(b + '/') || b.startsWith(a + '/');
/** what every attachment of a model fills, by mount path */
export function bodies(m: Model): Map<string, Body> { const by = new Map<string, ModelNode[]>(); for (const n of m.nodes) if (n.owner && n.mesh) by.set(n.owner, [...(by.get(n.owner) ?? []), n]); return new Map([...by].map(([k, l]) => [k, bodyOf(l)])); }
/** one attachment as it would sit on this mount */
export function bodyAt(mount: ResolvedMount, inst: AttachmentInst, look: Pick<Recipe, 'seed' | 'wear' | 'dirt' | 'detail'>): Body {
  const a = ATTACHMENTS[inst.type], z = slidePos(mount, inst.slide ?? 0.5, a.length?.(attachmentParams(a, inst)) ?? 0), host = mount.range ? { ...mount.host, back: z - mount.range[0] } : mount.host ?? {};
  const at = mount.world.clone(), e = at.elements; for (let r = 0; r < 3; r++) e[12 + r] += e[8 + r] * z; return bodyOf(assembleAttachment(inst.type, inst, host, look).nodes, at);
}
export interface Clash { a: string; b: string; volume: number }
/** every pair of attachments on this weapon that share more than they should */
export function clashes(m: Model, limit = SHARED): Clash[] {
  const l = [...bodies(m)], out: Clash[] = []; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { if (carries(l[i][0], l[j][0])) continue; const volume = shared(l[i][1], l[j][1]); if (volume > limit) out.push({ a: l[i][0], b: l[j][0], volume }); } return out;
}
