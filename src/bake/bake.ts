/** Model -> game-ready geometry plus one texture set. Runs in a worker in the app and directly in Node for tests and tools. */
import type { Matrix4 } from 'three';
import type { Mesh } from '../core/mesh';
import { mat } from '../core/materials';
import type { MatInst } from '../core/types';
import { hashText } from '../core/rng';
import { cullBuried } from './cull';
import { paint, preparePaint, type Texel } from './paint';
import { unwrap, type Unwrapped } from './unwrap';

/** the part of a Model the baker needs; plain data, so it can be posted to a worker */
export interface BakeInput { parts: { name: string; owner: string; mesh: Mesh; world: number[] }[]; mats: Record<string, Record<string, MatInst>>; wear: number; dirt: number; rust?: number; seed: number; low: boolean; whole?: boolean }
export interface BakedPart { name: string; owner: string; /** clear glass, drawn blended and without the atlas */ clear?: boolean; /** node space */ position: Float32Array; normal: Float32Array; uv: Float32Array; index: Uint32Array }
export interface Baked { parts: BakedPart[]; size: number; /** RGBA, bottom row first */ color: Uint8Array; orm: Uint8Array; normal: Uint8Array; emissive: Uint8Array | null; /** texels per metre */ density: number; tris: number; verts: number }

export const bakeInput = (m: { nodes: { name: string; owner: string; mesh?: Mesh; world: Matrix4 }[]; mats: BakeInput['mats']; far?: boolean; recipe: { wear: number; dirt: number; rust?: number; seed: number; detail: string } }): BakeInput => ({
  parts: m.nodes.filter(n => n.mesh?.tri.length).map(n => ({ name: n.name, owner: n.owner, mesh: n.mesh!, world: [...n.world.elements] })), mats: m.mats, wear: m.recipe.wear, dirt: m.recipe.dirt, rust: m.recipe.rust ?? 0, seed: m.recipe.seed, low: m.recipe.detail === 'low', whole: !!m.far,
});

export function bake(inp: BakeInput, size: number): Baked {
  const { solid, clear } = splitClear({ ...inp, parts: inp.parts.map(p => ({ ...p, mesh: cullBuried(p.mesh) })) }), pad = size >= 1024 ? 3 : size >= 512 ? 2 : 1;
  const U = unwrap(solid, size, pad, inp.low, inp.whole), tex = texture(U, inp, size, pad);
  const parts = [...solid.map((s, i) => finish(U, i, s)), ...clear.map(plainPart)].filter(p => p.index.length);
  return { parts, size, ...tex, density: U.density, tris: parts.reduce((a, p) => a + p.index.length / 3, 0), verts: parts.reduce((a, p) => a + p.position.length / 3, 0) };
}
type Part = BakeInput['parts'][number];
/** surfaces in the slot "clear" become their own see-through mesh */
function splitClear(inp: BakeInput) {
  const solid: Part[] = [], clear: Part[] = [];
  for (const p of inp.parts) {
    const isClear = p.mesh.surf.map(s => p.mesh.surfaces[s].slot === 'clear'); if (!isClear.includes(true)) { solid.push(p); continue; }
    const pick = (want: boolean): Mesh => { const tri: number[] = [], surf: number[] = []; isClear.forEach((c, i) => { if (c === want) { tri.push(...p.mesh.tri.slice(i * 3, i * 3 + 3)); surf.push(p.mesh.surf[i]); } }); return { ...p.mesh, tri, surf }; };
    solid.push({ ...p, mesh: pick(false) }); clear.push({ ...p, name: p.name + '_glass', mesh: pick(true) });
  }
  return { solid, clear };
}
function invert(m: number[]) { // rigid or uniformly scaled matrices only
  const s = m[0] ** 2 + m[1] ** 2 + m[2] ** 2, o = Array(16).fill(0) as number[]; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[c * 4 + r] = m[r * 4 + c] / s; for (let r = 0; r < 3; r++) o[12 + r] = -(o[r] * m[12] + o[4 + r] * m[13] + o[8 + r] * m[14]); o[15] = 1; return o;
}
/** back to node space, sharing equal corners */
function finish(U: Unwrapped, part: number, src: Part): BakedPart {
  const M = invert(src.world), P: number[] = [], N: number[] = [], T: number[] = [], I: number[] = [], seen = new Map<string, number>();
  for (let t = 0; t < U.count; t++) { if (U.part[t] !== part) continue; for (let k = 0; k < 3; k++) {
    const o = t * 9 + k * 3, q = t * 6 + k * 2, key = `${Math.round(U.pos[o] * 1e6)},${Math.round(U.pos[o + 1] * 1e6)},${Math.round(U.pos[o + 2] * 1e6)},${Math.round(U.nrm[o] * 200)},${Math.round(U.nrm[o + 1] * 200)},${Math.round(U.nrm[o + 2] * 200)},${Math.round(U.uv[q] * 32768)},${Math.round(U.uv[q + 1] * 32768)}`;
    let i = seen.get(key); if (i === undefined) { i = P.length / 3; seen.set(key, i); const [x, y, z] = [U.pos[o], U.pos[o + 1], U.pos[o + 2]], [a, b, c] = [U.nrm[o], U.nrm[o + 1], U.nrm[o + 2]]; for (let r = 0; r < 3; r++) P.push(M[r] * x + M[4 + r] * y + M[8 + r] * z + M[12 + r]); const v = [0, 1, 2].map(r => M[r] * a + M[4 + r] * b + M[8 + r] * c), l = Math.hypot(...v) || 1; N.push(v[0] / l, v[1] / l, v[2] / l); T.push(U.uv[q], U.uv[q + 1]); } I.push(i); } }
  return { name: src.name, owner: src.owner, position: Float32Array.from(P), normal: Float32Array.from(N), uv: Float32Array.from(T), index: Uint32Array.from(I) };
}
function plainPart(p: Part): BakedPart {
  const P: number[] = [], N: number[] = [], q = p.mesh.pos; for (let t = 0; t < p.mesh.tri.length; t += 3) { const v = [0, 1, 2].map(k => { const i = p.mesh.tri[t + k] * 3; return [q[i], q[i + 1], q[i + 2]]; }), a = v[1].map((x, i) => x - v[0][i]), b = v[2].map((x, i) => x - v[0][i]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n); if (l < 1e-12) continue; for (const c of v) { P.push(...c); N.push(...n.map(x => x / l)); } }
  return { name: p.name, owner: p.owner, clear: true, position: Float32Array.from(P), normal: Float32Array.from(N), uv: new Float32Array(P.length / 3 * 2), index: Uint32Array.from({ length: P.length / 3 }, (_, i) => i) };
}

// ------------------------------------------------------------------ texture
function texture(U: Unwrapped, inp: BakeInput, S: number, pad: number) {
  const n = S * S, tri = new Int32Array(n).fill(-1), bu = new Float32Array(n), bv = new Float32Array(n);
  // ---- which triangle covers a texel, and where in it
  for (let t = 0; t < U.count; t++) {
    const x0 = U.uv[t * 6] * S - 0.5, y0 = U.uv[t * 6 + 1] * S - 0.5, x1 = U.uv[t * 6 + 2] * S - 0.5, y1 = U.uv[t * 6 + 3] * S - 0.5, x2 = U.uv[t * 6 + 4] * S - 0.5, y2 = U.uv[t * 6 + 5] * S - 0.5, D = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(D) < 1e-9) continue;
    const e = 1e-3; for (let y = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - e)); y <= Math.min(S - 1, Math.max(y0, y1, y2) + e); y++) for (let x = Math.max(0, Math.ceil(Math.min(x0, x1, x2) - e)); x <= Math.min(S - 1, Math.max(x0, x1, x2) + e); x++) {
      const u = ((x - x0) * (y2 - y0) - (x2 - x0) * (y - y0)) / D, v = ((x1 - x0) * (y - y0) - (x - x0) * (y1 - y0)) / D; if (u < -e || v < -e || u + v > 1 + e) continue; const i = y * S + x; tri[i] = t; bu[i] = u; bv[i] = v; }
  }
  // ---- distance to sharp convex edges, only as far as wear can reach
  const REACH = 0.0045, edge = new Float32Array(n).fill(REACH), R = Math.min(24, Math.ceil(REACH * U.density));
  for (let t = 0; t < U.count; t++) for (let k = 0; k < 3; k++) {
    if (!U.sharp[t * 3 + k]) continue; const k1 = (k + 1) % 3, ax = U.uv[t * 6 + k * 2] * S - 0.5, ay = U.uv[t * 6 + k * 2 + 1] * S - 0.5, bx = U.uv[t * 6 + k1 * 2] * S - 0.5, by = U.uv[t * 6 + k1 * 2 + 1] * S - 0.5, c = U.chartOf[t], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-9;
    const steps = Math.ceil(Math.sqrt(L) / 48) || 1; // long diagonal edges in short runs, so their boxes stay small
    for (let q = 0; q < steps; q++) { const f0 = q / steps, f1 = (q + 1) / steps, xa = ax + dx * f0, xb = ax + dx * f1, ya = ay + dy * f0, yb = ay + dy * f1;
      for (let y = Math.max(0, Math.floor(Math.min(ya, yb) - R)); y <= Math.min(S - 1, Math.max(ya, yb) + R); y++) for (let x = Math.max(0, Math.floor(Math.min(xa, xb) - R)); x <= Math.min(S - 1, Math.max(xa, xb) + R); x++) {
        const i = y * S + x, h = tri[i]; if (h < 0 || U.chartOf[h] !== c) continue; let f = ((x - ax) * dx + (y - ay) * dy) / L; f = f < 0 ? 0 : f > 1 ? 1 : f; const d = Math.hypot(ax + dx * f - x, ay + dy * f - y) / U.density; if (d < edge[i]) edge[i] = d; } }
  }
  const occ = occupancy(U), cover: number[] = []; for (let i = 0; i < n; i++) if (tri[i] >= 0) cover.push(i);
  const color = new Uint8Array(n * 4), orm = new Uint8Array(n * 4), normal = new Uint8Array(n * 4), height = new Float32Array(n), aoB = new Uint8Array(n); let glow: Uint8Array | null = null;
  const paints = U.surfaces.map(s => { const p = inp.parts[s.part], m = inp.mats[p.owner]?.[s.slot] ?? mat(s.slot === 'dark' ? 'dark' : 'steel'); return preparePaint(m, s, inp.wear, inp.dirt, inp.rust ?? 0, inp.seed + hashText(p.owner + s.slot) % 500); });
  const o: Texel = { r: 0, g: 0, b: 0, rough: 0, metal: 0, height: 0, glow: 0 }, sum = [0, 0, 0, 0, 0], N = new Float32Array(3);
  const at = (i: number) => { const t = tri[i], u = bu[i], v = bv[i], w = 1 - u - v, q = t * 9; for (let k = 0; k < 3; k++) { X[k] = U.pos[q + k] * w + U.pos[q + 3 + k] * u + U.pos[q + 6 + k] * v; N[k] = U.nrm[q + k] * w + U.nrm[q + 3 + k] * u + U.nrm[q + 6 + k] * v; } const l = Math.hypot(N[0], N[1], N[2]) || 1; N[0] /= l; N[1] /= l; N[2] /= l; return t; }, X = new Float32Array(3);
  for (const i of cover) {
    const t = at(i), ao = occ(X[0], X[1], X[2], N[0], N[1], N[2]); paint(paints[U.surf[t]], X[0], X[1], X[2], N[0], N[1], N[2], edge[i], ao, o); height[i] = o.height; aoB[i] = ao * 255; const j = i * 4;
    color[j] = o.r * 255 + 0.5; color[j + 1] = o.g * 255 + 0.5; color[j + 2] = o.b * 255 + 0.5; color[j + 3] = 255; orm[j] = ao * 255; orm[j + 1] = o.rough * 255 + 0.5; orm[j + 2] = o.metal * 255 + 0.5; orm[j + 3] = 255;
    sum[0] += color[j]; sum[1] += color[j + 1]; sum[2] += color[j + 2]; sum[3] += orm[j + 1]; sum[4] += orm[j + 2];
    if (o.glow > 0) { glow ??= new Uint8Array(n * 4); glow[j] = Math.min(255, o.r * o.glow * 255); glow[j + 1] = Math.min(255, o.g * o.glow * 255); glow[j + 2] = Math.min(255, o.b * o.glow * 255); glow[j + 3] = 255; }
  }
  // ---- normal map from the height differences between neighbouring texels of the same chart
  for (const i of cover) {
    const t = at(i), c = U.chartOf[t], x = i % S, y = (i - x) / S, near = (j: number, ok: boolean) => (ok && tri[j] >= 0 && U.chartOf[tri[j]] === c && U.surf[tri[j]] === U.surf[t] ? height[j] : NaN);
    const l = near(i - 1, x > 0), r = near(i + 1, x < S - 1), d = near(i - S, y > 0), u = near(i + S, y < S - 1), h = height[i], diff = (a: number, b: number) => (a === a ? (b === b ? (b - a) / 2 : h - a) : b === b ? b - h : 0) * U.density;
    let gx = diff(l, r), gy = diff(d, u); const m = Math.hypot(gx, gy); if (m > 1.2) { gx *= 1.2 / m; gy *= 1.2 / m; }
    const q = 1 / Math.hypot(gx, gy, 1), j = i * 4; normal[j] = (-gx * q * 0.5 + 0.5) * 255 + 0.5; normal[j + 1] = (-gy * q * 0.5 + 0.5) * 255 + 0.5; normal[j + 2] = (q * 0.5 + 0.5) * 255 + 0.5; normal[j + 3] = 255;
  }
  // ---- bleed charts into their padding, then fill the rest with the average, so that smaller mip levels and tools that average a map get sane values
  let front = cover; for (let pass = 0; pass < pad + 1; pass++) { const next: number[] = []; for (const i of front) { const x = i % S; for (const [j, ok] of [[i - 1, x > 0], [i + 1, x < S - 1], [i - S, i >= S], [i + S, i < n - S]] as [number, boolean][]) { if (!ok || color[j * 4 + 3]) continue; for (const M of [color, orm, normal]) for (let k = 0; k < 4; k++) M[j * 4 + k] = M[i * 4 + k]; if (glow) for (let k = 0; k < 4; k++) glow[j * 4 + k] = glow[i * 4 + k]; next.push(j); } } front = next; }
  const a = sum.map(x => x / Math.max(1, cover.length)); for (let i = 0; i < n; i++) if (!color[i * 4 + 3]) { const j = i * 4; color[j] = a[0]; color[j + 1] = a[1]; color[j + 2] = a[2]; color[j + 3] = 255; orm[j] = 255; orm[j + 1] = a[3]; orm[j + 2] = a[4]; orm[j + 3] = 255; normal[j] = normal[j + 1] = 128; normal[j + 2] = normal[j + 3] = 255; if (glow) glow[j + 3] = 255; }
  if (glow) for (let i = 3; i < glow.length; i += 4) glow[i] = 255;
  return { color, orm, normal, emissive: glow };
}

/** Ambient occlusion from a coarse voxel copy of the model: count how many short steps away from the surface run into something. */
function occupancy(U: Unwrapped) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < U.pos.length; i++) { const k = i % 3; lo[k] = Math.min(lo[k], U.pos[i]); hi[k] = Math.max(hi[k], U.pos[i]); }
  let c = 0.0022; const dim = () => lo.map((l, k) => Math.ceil((hi[k] - l) / c) + 3); while (dim().reduce((a, b) => a * b) > 3e7) c *= 1.25; const [nx, ny, nz] = dim(), g = new Uint8Array(nx * ny * nz), ox = lo[0] - c, oy = lo[1] - c, oz = lo[2] - c;
  for (let t = 0; t < U.count; t++) { const q = t * 9, P = U.pos, e1 = Math.hypot(P[q + 3] - P[q], P[q + 4] - P[q + 1], P[q + 5] - P[q + 2]), e2 = Math.hypot(P[q + 6] - P[q], P[q + 7] - P[q + 1], P[q + 8] - P[q + 2]), e3 = Math.hypot(P[q + 6] - P[q + 3], P[q + 7] - P[q + 4], P[q + 8] - P[q + 5]), m = Math.ceil(Math.max(e1, e2, e3) / (c * 0.8)) || 1;
    for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const u = i / m, v = j / m, w = 1 - u - v, x = P[q] * w + P[q + 3] * u + P[q + 6] * v, y = P[q + 1] * w + P[q + 4] * u + P[q + 7] * v, z = P[q + 2] * w + P[q + 5] * u + P[q + 8] * v; g[(((z - oz) / c) | 0) * nx * ny + (((y - oy) / c) | 0) * nx + (((x - ox) / c) | 0)] = 1; } }
  const DIR: number[][] = []; for (let i = 0; i < 26; i++) { const y = 1 - (i + 0.5) / 13, r = Math.sqrt(1 - y * y), a = i * 2.39996; DIR.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
  const STEP = [2.4, 4, 6.2, 9];
  return (x: number, y: number, z: number, a: number, b: number, d: number) => {
    const sx = (x - ox) / c + a * 1.2, sy = (y - oy) / c + b * 1.2, sz = (z - oz) / c + d * 1.2; let hit = 0, all = 0;
    for (const D of DIR) { const w = D[0] * a + D[1] * b + D[2] * d; if (w < 0.25) continue; all += w; for (let i = 0; i < 4; i++) { const X = (sx + D[0] * STEP[i]) | 0, Y = (sy + D[1] * STEP[i]) | 0, Z = (sz + D[2] * STEP[i]) | 0; if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) break; if (g[Z * nx * ny + Y * nx + X]) { hit += w * (1 - i * 0.2); break; } } }
    return all ? 1 - hit / all : 1;
  };
}
