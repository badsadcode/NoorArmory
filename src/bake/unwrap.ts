/**
 * Geometry finishing for a whole model at once: slices long pieces, welds, computes normals, cuts the surface into
 * charts and packs them into one square texture.
 *
 * Because every surface is painted from its 3D position, chart borders never show, so a simple cutter is enough:
 * grow a patch while its triangles face roughly the same way, then flatten it onto its average plane.
 */
import type { Mesh, Surface } from '../core/mesh';

export interface SourcePart { mesh: Mesh; /** node -> model space, column major */ world: ArrayLike<number> }
export interface Chart { /** plane axes in model space */ u: number[]; v: number[]; /** texel position of (0,0) and size in texels */ x: number; y: number; w: number; h: number; minU: number; minV: number; turned: boolean; tris: number[] }
export interface Unwrapped {
  /** soup in model space: 3 corners per triangle, 9 floats */ pos: Float32Array; nrm: Float32Array; /** 6 per triangle, 0..1, v up */ uv: Float32Array;
  part: Int32Array; surf: Int32Array; surfaces: (Surface & { part: number })[]; chartOf: Int32Array; charts: Chart[];
  /** per triangle edge: >0 convex and sharp */ sharp: Uint8Array;
  size: number; density: number; count: number;
}
const CREASE = Math.cos(36 * Math.PI / 180), CHART = Math.cos(52 * Math.PI / 180), SHARP = Math.cos(34 * Math.PI / 180); // sharp edges get worn paint; a 12-sided rod turns 30 degrees per side and must not

export function unwrap(parts: SourcePart[], size: number, pad: number, low = false, /** do not cut long pieces: for distant versions, where triangles count more than texture */ whole = false): Unwrapped {
  // ---- collect in model space
  const P: number[] = [], part: number[] = [], surf: number[] = [], surfaces: Unwrapped['surfaces'] = [];
  parts.forEach((s, pi) => {
    const base = surfaces.length, { pos, tri } = s.mesh, m = s.world; surfaces.push(...s.mesh.surfaces.map(x => ({ ...x, part: pi })));
    for (let t = 0; t < tri.length; t += 3) {
      for (let k = 0; k < 3; k++) { const i = tri[t + k] * 3, x = pos[i], y = pos[i + 1], z = pos[i + 2]; P.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]); }
      part.push(pi); surf.push(base + s.mesh.surf[t / 3]);
    }
  });
  if (!whole) slice(P, part, surf);
  // ---- weld and drop slivers that collapsed to nothing. Parts and separate solids that merely touch are welded too, which does no harm.
  const key = new Map<string, number>(), W: number[] = [], pos: number[] = [], kp: number[] = [], ks: number[] = [], fn: number[] = [], vol: number[] = [];
  for (let t = 0; t < P.length; t += 9) {
    const id = [0, 3, 6].map(o => { const k = part[t / 9] + '|' + Math.round(P[t + o] * 1e5) + ',' + Math.round(P[t + o + 1] * 1e5) + ',' + Math.round(P[t + o + 2] * 1e5); let w = key.get(k); if (w === undefined) key.set(k, (w = key.size)); return w; });
    if (id[0] === id[1] || id[1] === id[2] || id[0] === id[2]) continue;
    const ax = P[t + 3] - P[t], ay = P[t + 4] - P[t + 1], az = P[t + 5] - P[t + 2], bx = P[t + 6] - P[t], by = P[t + 7] - P[t + 1], bz = P[t + 8] - P[t + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z);
    if (l < 1e-12) continue;
    W.push(...id); fn.push(x / l, y / l, z / l); vol.push(l / 2); kp.push(part[t / 9]); ks.push(surf[t / 9]); for (let k = 0; k < 9; k++) pos.push(P[t + k]);
  }
  const n = kp.length, pos32 = new Float32Array(pos), nrm = new Float32Array(n * 9), sharp = new Uint8Array(n * 3);
  // ---- smooth normals: average over neighbours that bend less than the crease angle and share the facet
  const crease = low ? Math.cos(50 * Math.PI / 180) : CREASE, around: number[][] = Array.from({ length: key.size }, () => []);
  for (let i = 0; i < W.length; i++) around[W[i]].push(Math.floor(i / 3));
  const facet = ks.map(s => surfaces[s].facet ?? 0);
  for (let f = 0; f < n; f++) for (let k = 0; k < 3; k++) {
    let x = 0, y = 0, z = 0;
    for (const g of around[W[f * 3 + k]]) { if (facet[g] !== facet[f]) continue; const d = fn[f * 3] * fn[g * 3] + fn[f * 3 + 1] * fn[g * 3 + 1] + fn[f * 3 + 2] * fn[g * 3 + 2]; if (d >= crease) { const a = vol[g]; x += fn[g * 3] * a; y += fn[g * 3 + 1] * a; z += fn[g * 3 + 2] * a; } }
    const l = Math.hypot(x, y, z) || 1, o = (f * 3 + k) * 3; nrm[o] = x / l; nrm[o + 1] = y / l; nrm[o + 2] = z / l;
  }
  // ---- neighbours across edges
  const edges = new Map<number, number[]>(), big = key.size, nb: number[][] = Array.from({ length: n }, () => []);
  for (let f = 0; f < n; f++) for (let k = 0; k < 3; k++) { const a = W[f * 3 + k], b = W[f * 3 + (k + 1) % 3], e = a < b ? a * big + b : b * big + a, l = edges.get(e); if (l) l.push(f * 3 + k); else edges.set(e, [f * 3 + k]); }
  for (const l of edges.values()) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const f = Math.floor(l[i] / 3), g = Math.floor(l[j] / 3), d = fn[f * 3] * fn[g * 3] + fn[f * 3 + 1] * fn[g * 3 + 1] + fn[f * 3 + 2] * fn[g * 3 + 2]; nb[f].push(g); nb[g].push(f);
    if (d < SHARP) { // convex when the far corner of g lies behind f
      const o = g * 9 + ((l[j] % 3 + 2) % 3) * 3, q = f * 9, s = (pos[o] - pos[q]) * fn[f * 3] + (pos[o + 1] - pos[q + 1]) * fn[f * 3 + 1] + (pos[o + 2] - pos[q + 2]) * fn[f * 3 + 2]; if (s < -1e-7) sharp[l[i]] = sharp[l[j]] = 1; }
  }
  // ---- charts
  const chartOf = new Int32Array(n).fill(-1), charts: Chart[] = [], order = Array.from({ length: n }, (_, i) => i).sort((a, b) => vol[b] - vol[a] || a - b), uvw = new Float32Array(n * 6);
  for (const s of order) {
    if (chartOf[s] >= 0) continue; const id = charts.length, tris = [s]; chartOf[s] = id; const N = [fn[s * 3], fn[s * 3 + 1], fn[s * 3 + 2]], S = [...N];
    for (let i = 0; i < tris.length; i++) for (const g of nb[tris[i]]) {
      if (chartOf[g] >= 0 || ks[g] !== ks[s] && surfaces[ks[g]].slot !== surfaces[ks[s]].slot) continue;
      if (fn[g * 3] * N[0] + fn[g * 3 + 1] * N[1] + fn[g * 3 + 2] * N[2] < CHART) continue; chartOf[g] = id; tris.push(g); for (let k = 0; k < 3; k++) S[k] += fn[g * 3 + k] * vol[g] * 1e4;
    }
    let l = Math.hypot(S[0], S[1], S[2]) || 1; const M = S.map(x => x / l); if (tris.some(t => fn[t * 3] * M[0] + fn[t * 3 + 1] * M[1] + fn[t * 3 + 2] * M[2] < 0.3)) M.splice(0, 3, ...N);
    // u runs along the longer in-plane direction of the weapon, so charts come out as upright rectangles
    let mean = [0, 0, 0], C = [0, 0, 0, 0, 0, 0]; const cnt = tris.length * 3; for (const t of tris) for (let k = 0; k < 9; k++) mean[k % 3] += pos[t * 9 + k] / cnt;
    for (const t of tris) for (let k = 0; k < 3; k++) { const x = pos[t * 9 + k * 3] - mean[0], y = pos[t * 9 + k * 3 + 1] - mean[1], z = pos[t * 9 + k * 3 + 2] - mean[2]; C = [C[0] + x * x, C[1] + y * y, C[2] + z * z, C[3] + x * y, C[4] + x * z, C[5] + y * z]; }
    const t0 = Math.abs(M[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1], a = norm(cross(t0, M)), b = cross(M, a), q = (p: number[], r: number[]) => p[0] * r[0] * C[0] + p[1] * r[1] * C[1] + p[2] * r[2] * C[2] + (p[0] * r[1] + p[1] * r[0]) * C[3] + (p[0] * r[2] + p[2] * r[0]) * C[4] + (p[1] * r[2] + p[2] * r[1]) * C[5];
    const th = 0.5 * Math.atan2(2 * q(a, b), q(a, a) - q(b, b)), u = a.map((x, k) => x * Math.cos(th) + b[k] * Math.sin(th)), v = cross(M, u);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const t of tris) for (let k = 0; k < 3; k++) { const o = t * 9 + k * 3, x = pos[o] * u[0] + pos[o + 1] * u[1] + pos[o + 2] * u[2], y = pos[o] * v[0] + pos[o + 1] * v[1] + pos[o + 2] * v[2]; uvw[t * 6 + k * 2] = x; uvw[t * 6 + k * 2 + 1] = y; u0 = Math.min(u0, x); u1 = Math.max(u1, x); v0 = Math.min(v0, y); v1 = Math.max(v1, y); }
    charts.push({ u, v, x: 0, y: 0, w: u1 - u0, h: v1 - v0, minU: u0, minV: v0, turned: false, tris }); l = 0;
  }
  // ---- pack: the largest texel density that still fits
  const real = charts.map(c => [c.w, c.h] as const), total = real.reduce((s, [w, h]) => s + w * h, 0); let lo = 0, hi = size / Math.sqrt(Math.max(total, 1e-9)) * 1.05, best: Placed[] | null = null, density = 0;
  for (let i = 0; i < 11; i++) { const d = i === 0 ? hi * 0.75 : (lo + hi) / 2, r = pack(real, d, size, pad); if (r) { best = r; density = d; lo = d; } else hi = d; }
  while (!best) { hi *= 0.7; best = pack(real, hi, size, pad); density = hi; if (hi < 1) throw new Error('This model has too many small pieces for the chosen texture size.'); }
  const uv = new Float32Array(n * 6);
  charts.forEach((c, i) => {
    const b = best![i]; c.x = b.x; c.y = b.y; c.turned = b.turned; c.w = b.w; c.h = b.h;
    for (const t of c.tris) for (let k = 0; k < 3; k++) { const o = t * 6 + k * 2, a = (uvw[o] - c.minU) * density, e = (uvw[o + 1] - c.minV) * density; uv[o] = (c.x + pad + (c.turned ? c.w - 2 * pad - e : a)) / size; uv[o + 1] = (c.y + pad + (c.turned ? a : e)) / size; }
  });
  return { pos: pos32, nrm, uv, part: Int32Array.from(kp), surf: Int32Array.from(ks), surfaces, chartOf, charts, sharp, size, density, count: n };
}
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: number[]) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return a.map(x => x / l); };

/** cuts triangles at a few planes across the longest axis, or a 2 m spear would need a 2 m wide texture */
function slice(P: number[], part: number[], surf: number[]) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < lo[k]) lo[k] = P[i]; if (P[i] > hi[k]) hi[k] = P[i]; }
  const ext = hi.map((h, k) => h - lo[k]), ax = ext.indexOf(Math.max(...ext)); if (ext[ax] < 0.45) return; const n = Math.min(8, Math.ceil(ext[ax] / 0.24));
  for (let c = 1; c < n; c++) {
    const at = lo[ax] + ext[ax] * c / n + 1.37e-4, end = P.length / 9; // odd offset: never exactly on a vertex ring
    for (let t = 0; t < end; t++) {
      const v = [0, 1, 2].map(k => P.slice(t * 9 + k * 3, t * 9 + k * 3 + 3)), s = v.map(q => q[ax] > at), up = +s[0] + +s[1] + +s[2]; if (up === 0 || up === 3) continue;
      if (Math.max(v[0][ax], v[1][ax], v[2][ax]) - Math.min(v[0][ax], v[1][ax], v[2][ax]) < 0.03) continue; // small detail stays whole
      const lone = s.indexOf(up === 1), A = v[lone], B = v[(lone + 1) % 3], C = v[(lone + 2) % 3];
      // the same edge must give the same point from both sides, so always interpolate from the lower end
      const mid = (p: number[], q: number[]) => { const [a, b] = p[ax] < q[ax] ? [p, q] : [q, p], f = (at - a[ax]) / (b[ax] - a[ax]); return a.map((x, k) => x + (b[k] - x) * f); }, D = mid(A, B), E = mid(A, C);
      for (let k = 0; k < 9; k++) P[t * 9 + k] = [...A, ...D, ...E][k]; P.push(...D, ...B, ...C, ...D, ...C, ...E); part.push(part[t], part[t]); surf.push(surf[t], surf[t]);
    }
  }
}

interface Placed { x: number; y: number; w: number; h: number; turned: boolean }
/** skyline packer: tallest first, each rectangle goes where its top ends up lowest */
function pack(real: (readonly [number, number])[], d: number, size: number, pad: number): Placed[] | null {
  const box = real.map(([w, h]) => { const a = Math.ceil(w * d) + 1 + pad * 2, b = Math.ceil(h * d) + 1 + pad * 2; return a >= b ? { w: a, h: b, turned: false } : { w: b, h: a, turned: true }; });
  if (box.reduce((s, b) => s + b.w * b.h, 0) > size * size) return null;
  const order = box.map((_, i) => i).sort((a, b) => box[b].h - box[a].h || box[b].w - box[a].w || a - b), out: Placed[] = Array(real.length); let sky = [{ x: 0, y: 0, w: size }];
  for (const i of order) {
    const b = box[i]; let best = -1, by = Infinity, bx = 0;
    for (let s = 0; s < sky.length; s++) { if (sky[s].x + b.w > size) break; let y = 0, left = b.w; for (let j = s; left > 0 && j < sky.length; j++) { y = Math.max(y, sky[j].y); left -= sky[j].w; } if (y < by) { by = y; best = s; bx = sky[s].x; } }
    if (best < 0 || by + b.h > size) return null; out[i] = { x: bx, y: by, w: b.w, h: b.h, turned: b.turned };
    const next: typeof sky = []; for (const s of sky) { const e = s.x + s.w; if (e <= bx || s.x >= bx + b.w) { next.push(s); continue; } if (s.x < bx) next.push({ x: s.x, y: s.y, w: bx - s.x }); if (e > bx + b.w) next.push({ x: bx + b.w, y: s.y, w: e - bx - b.w }); }
    next.push({ x: bx, y: by + b.h, w: b.w }); next.sort((p, q) => p.x - q.x); sky = []; for (const s of next) { const l = sky[sky.length - 1]; if (l && l.y === s.y) l.w += s.w; else sky.push(s); }
  }
  return out;
}
