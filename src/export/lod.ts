/**
 * Simpler versions for weapons that lie on the ground or are carried by someone far away.
 * The low-detail model loses its smallest solids and then its least visible edges, cheapest first
 * (quadric error metrics, Garland and Heckbert). Triangles keep their surface, so the same painter colours them.
 */
import { assemble } from '../core/assemble';
import type { Mesh } from '../core/mesh';
import type { Model, Recipe } from '../core/types';
import { cullBuried } from '../bake/cull';

export interface Level { level: number; triangles: number; /** solids smaller than this share of the weapon's length go */ drop: number; texture: number; /** used up to this many weapon lengths from the camera; 0 = no limit */ far: number }
/** the full model itself is used up to 6 lengths away */
export const NEAR = 6;
export const LEVELS: Level[] = [
  { level: 1, triangles: 2000, drop: 0.016, texture: 512, far: 19 },
  { level: 2, triangles: 700, drop: 0.04, texture: 256, far: 0 },
];

export function lodModel(r: Recipe, l: Level): Model {
  const m = assemble({ ...r, detail: 'low' }), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const n of m.nodes) if (n.mesh) { const e = n.world.elements, p = n.mesh.pos; for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { const v = e[k] * p[i] + e[4 + k] * p[i + 1] + e[8 + k] * p[i + 2] + e[12 + k]; lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); } }
  const size = Math.max(...hi.map((h, k) => h - lo[k])), list = m.nodes.filter(n => n.mesh), count = (x: Mesh) => x.tri.length / 3;
  const meshes = list.map(n => dropSmall(n.mesh!, size * l.drop)); let budget = l.triangles, out = meshes;
  // the exporter leaves buried faces out afterwards, so aim higher until what is left meets the budget
  for (let i = 0; i < 4; i++) { out = simplify(meshes, budget); const seen = out.reduce((a, x) => a + (count(x) ? count(cullBuried(x)) : 0), 0); if (seen <= l.triangles * 1.02 && (seen > l.triangles * 0.9 || count0(out) < budget * 0.98)) break; budget = Math.round(budget * Math.min(1.6, l.triangles / Math.max(1, seen))); }
  list.forEach((n, i) => { n.mesh = out[i]; }); m.far = true; return m;
}
const count0 = (l: Mesh[]) => l.reduce((a, x) => a + x.tri.length / 3, 0);

/** joins corners at the same place and leaves out solids whose longest side is under `min` */
function dropSmall(m: Mesh, min: number): Mesh {
  const at = new Map<string, number>(), pos: number[] = [], id: number[] = [];
  for (let i = 0; i < m.pos.length; i += 3) { const k = [0, 1, 2].map(a => Math.round(m.pos[i + a] * 1e6)).join(); let v = at.get(k); if (v === undefined) { at.set(k, (v = pos.length / 3)); pos.push(m.pos[i], m.pos[i + 1], m.pos[i + 2]); } id.push(v); }
  const up = pos.map((_, i) => i), root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let t = 0; t < m.tri.length; t += 3) { up[root(id[m.tri[t]])] = root(id[m.tri[t + 1]]); up[root(id[m.tri[t + 2]])] = root(id[m.tri[t + 1]]); }
  const box = new Map<number, number[]>(); for (let i = 0; i < pos.length / 3; i++) { const r = root(i), b = box.get(r) ?? [9, 9, 9, -9, -9, -9]; for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], pos[i * 3 + a]); b[3 + a] = Math.max(b[3 + a], pos[i * 3 + a]); } box.set(r, b); }
  const tri: number[] = [], surf: number[] = [];
  for (let t = 0; t < m.tri.length; t += 3) { const [a, b, c] = [id[m.tri[t]], id[m.tri[t + 1]], id[m.tri[t + 2]]]; if (a === b || b === c || a === c) continue; const q = box.get(root(a))!; if (Math.max(q[3] - q[0], q[4] - q[1], q[5] - q[2]) < min) continue; tri.push(a, b, c); surf.push(m.surf[t / 3]); }
  return { pos, tri, surf, surfaces: m.surfaces };
}

/** collapses edges over all meshes together, cheapest first, until `target` triangles are left or only bad collapses remain */
function simplify(list: Mesh[], target: number): Mesh[] {
  const P: number[] = [], T: number[] = [], own: number[] = [], S: number[] = []; let base = 0;
  list.forEach((m, k) => { for (const v of m.pos) P.push(v); for (const t of m.tri) T.push(t + base); for (const s of m.surf) { own.push(k); S.push(s); } base += m.pos.length / 3; });
  const nv = P.length / 3, nt = T.length / 3, Q = new Float64Array(nv * 10), alive = new Uint8Array(nt).fill(1), gone = new Uint8Array(nv), stamp = new Uint32Array(nv), of: Set<number>[] = Array.from({ length: nv }, () => new Set());
  const normal = (a: number[], b: number[], c: number[]) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; }, V = (i: number) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
  for (let t = 0; t < nt; t++) {
    const c = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]], n = normal(V(c[0]), V(c[1]), V(c[2])), l = Math.hypot(...n); for (const v of c) of[v].add(t); if (l < 1e-16) continue;
    const [a, b, d] = n.map(x => x / l), p = V(c[0]), e = -(a * p[0] + b * p[1] + d * p[2]), q = [a * a, a * b, a * d, a * e, b * b, b * d, b * e, d * d, d * e, e * e]; for (const v of c) for (let i = 0; i < 10; i++) Q[v * 10 + i] += q[i]; // not weighted by area: a thin barrel must not go before a wide receiver
  }
  const err = (q: Float64Array | number[], o: number, x: number, y: number, z: number) => q[o] * x * x + 2 * q[o + 1] * x * y + 2 * q[o + 2] * x * z + 2 * q[o + 3] * x + q[o + 4] * y * y + 2 * q[o + 5] * y * z + 2 * q[o + 6] * y + q[o + 7] * z * z + 2 * q[o + 8] * z + q[o + 9];
  // ---- a heap of edges; entries go stale when an end moves and are then skipped
  type E = [cost: number, a: number, b: number, sa: number, sb: number, x: number, y: number, z: number]; const H: E[] = [];
  const push = (e: E) => { let i = H.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } };
  const pop = () => { const top = H[0], e = H.pop()!; if (H.length) { H[0] = e; let i = 0; for (;;) { const l = i * 2 + 1; let s = i; if (l < H.length && H[l][0] < H[s][0]) s = l; if (l + 1 < H.length && H[l + 1][0] < H[s][0]) s = l + 1; if (s === i) break; [H[s], H[i]] = [H[i], H[s]]; i = s; } } return top; };
  const offer = (a: number, b: number) => {
    const q = Array.from({ length: 10 }, (_, i) => Q[a * 10 + i] + Q[b * 10 + i]), A = V(a), B = V(b), M = A.map((x, i) => (x + B[i]) / 2), spots = [A, B, M];
    const [m, n, o, , r, s] = q, u = q[7], det = m * (r * u - s * s) - n * (n * u - s * o) + o * (n * s - r * o), scale = Math.max(m, r, u);
    if (det > 1e-4 * scale ** 3) { const [x, y, z] = [-q[3], -q[6], -q[8]], w = [(x * (r * u - s * s) - n * (y * u - s * z) + o * (y * s - r * z)) / det, (m * (y * u - s * z) - x * (n * u - s * o) + o * (n * z - y * o)) / det, (m * (r * z - y * s) - n * (n * z - y * o) + x * (n * s - r * o)) / det]; if (Math.hypot(w[0] - M[0], w[1] - M[1], w[2] - M[2]) < Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2])) spots.push(w); }
    let best = spots[0], cost = Infinity; for (const w of spots) { const c = err(q, 0, w[0], w[1], w[2]); if (c < cost) { cost = c; best = w; } }
    push([Math.max(0, cost) + 1e-14 * Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]), a, b, stamp[a], stamp[b], best[0], best[1], best[2]]);
  };
  const near = (v: number) => { const s = new Set<number>(); for (const t of of[v]) for (let k = 0; k < 3; k++) if (T[t * 3 + k] !== v) s.add(T[t * 3 + k]); return s; };
  for (let v = 0; v < nv; v++) for (const w of near(v)) if (v < w) offer(v, w);
  let left = nt;
  while (left > target && H.length) {
    const [, a, b, sa, sb, x, y, z] = pop(); if (gone[a] || gone[b] || stamp[a] !== sa || stamp[b] !== sb) continue;
    const both = [...of[a]].filter(t => of[b].has(t)), na = near(a), nb = near(b), shared = [...na].filter(v => nb.has(v)); if (both.length !== 2 || shared.length !== 2 || na.size + nb.size <= 6) continue; // would fold the skin onto itself, or flatten a last pyramid
    const w = [x, y, z], flips = (v: number, other: number) => [...of[v]].some(t => { if (of[other].has(t)) return false; const c = [0, 1, 2].map(k => T[t * 3 + k]), n0 = normal(V(c[0]), V(c[1]), V(c[2])), n1 = normal(...(c.map(i => (i === v ? w : V(i))) as [number[], number[], number[]])), l = Math.hypot(...n0) * Math.hypot(...n1); return l < 1e-20 ? Math.hypot(...n0) > 1e-12 : (n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2]) / l < 0.2; });
    if (flips(a, b) || flips(b, a)) continue;
    for (const t of both) { alive[t] = 0; left--; for (let k = 0; k < 3; k++) of[T[t * 3 + k]].delete(t); }
    for (const t of of[b]) { for (let k = 0; k < 3; k++) if (T[t * 3 + k] === b) T[t * 3 + k] = a; of[a].add(t); }
    of[b].clear(); gone[b] = 1; P[a * 3] = x; P[a * 3 + 1] = y; P[a * 3 + 2] = z; for (let i = 0; i < 10; i++) Q[a * 10 + i] += Q[b * 10 + i]; stamp[a]++;
    for (const v of near(a)) offer(a, v);
  }
  return list.map((m, k) => { const pos: number[] = [], tri: number[] = [], surf: number[] = [], id = new Map<number, number>(); for (let t = 0; t < nt; t++) if (alive[t] && own[t] === k) { for (let c = 0; c < 3; c++) { const v = T[t * 3 + c]; let i = id.get(v); if (i === undefined) { id.set(v, (i = pos.length / 3)); pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); } tri.push(i); } surf.push(S[t]); } return { pos, tri, surf, surfaces: m.surfaces }; });
}
