/**
 * Mesh construction. Everything a weapon is made of comes from the handful of solids in Builder.
 *
 * - Metres, right-handed, +Y up, +Z towards the muzzle.
 * - Every solid is closed. After adding one, Builder measures its volume and flips it if it came out inside out,
 *   so nobody has to think about winding order.
 * - No UVs and no normals here: those are made afterwards for the whole model (see bake/unwrap.ts).
 */
import { Euler, Matrix4, Quaternion, ShapeUtils, Vector2, Vector3 } from 'three';
import type { Detail, Vec } from './types';
import { clamp, lerp } from './rng';

export type Axis = 'x' | 'y' | 'z';
/** Relief that is painted into the normal map instead of being modelled */
export type Pattern = 'checker' | 'stipple' | 'serrate' | 'ribs' | 'cord' | 'spiral' | 'edge' | 'feather' | 'weave';
export interface Surface { slot: string; pattern?: Pattern; /** size of one pattern repeat, metres */ size: number; /** direction of wood grain, brushing, ribs */ grain: Axis; /** shading never blends across different facets, however flat the angle: blade ridges */ facet?: number }
export type SurfaceOptions = { pattern?: Pattern; size?: number; grain?: Axis; facet?: number };
export interface Mesh { pos: number[]; tri: number[]; /** surface index per triangle */ surf: number[]; surfaces: Surface[] }
/** corner of an outline: first axis, second axis, fillet radius */
export type P2 = [number, number, number?];
export interface Place { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number }

export const v3 = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const PI = Math.PI;

export class Builder {
  mesh: Mesh = { pos: [], tri: [], surf: [], surfaces: [] };
  private m = new Matrix4();
  private surface = 0;
  /** `glass`: build tubes hollow with see-through lenses, for exports with clear glass; otherwise lenses are painted on solid ends, which costs fewer triangles */
  constructor(public detail: Detail = 'mid', readonly glass = false, /** WeaponDef.coarse */ readonly coarse = 1) { this.use('metal'); }

  // ---------------------------------------------------------------- state
  /** choose the material slot for everything built from here on */
  use(slot: string, o: SurfaceOptions = {}) { this.surface = this.surfaceId(slot, o); return this; }
  /** the number of a surface, for skins that carry several */
  surfaceId(slot: string, o: SurfaceOptions = {}) {
    const s: Surface = { slot, pattern: o.pattern, size: o.size ?? 0.002, grain: o.grain ?? 'z', facet: o.facet };
    const key = JSON.stringify(s), list = this.mesh.surfaces, i = list.findIndex(x => JSON.stringify(x) === key);
    return i >= 0 ? i : list.push(s) - 1;
  }
  /** run fn in a moved and rotated frame (angles in degrees, applied X, then Y, then Z) */
  at(p: Place, fn: () => void) {
    const old = this.m;
    this.m = old.clone().multiply(placeMatrix(p));
    fn();
    this.m = old;
    return this;
  }
  /** run fn twice: as written, and mirrored to the other side of the weapon */
  both(fn: (side: 1 | -1) => void) { fn(1); return this.right(() => fn(-1)); }
  /** Run fn mirrored. A weapon held by someone looking along +Z has its LEFT side at +x, so write a part for +x and it lands on the right. */
  right(fn: () => void) { const old = this.m; this.m = old.clone().multiply(new Matrix4().makeScale(-1, 1, 1)); fn(); this.m = old; return this; }
  get low() { return this.detail === 'low'; }
  /** sides for a round thing of radius r */
  seg(r: number) {
    r /= this.coarse;
    const n = r < 0.0025 ? 8 : r < 0.006 ? 12 : r < 0.013 ? 16 : r < 0.026 ? 22 : r < 0.05 ? 30 : 40;
    // High spends its extra sides on barrels and tubes, where the outline shows them; screws and rods gain nothing
    return this.detail === 'low' ? Math.max(6, Math.round(n * 0.5)) : this.detail === 'high' ? (r >= 0.007 ? Math.round(n * 1.4) : r >= 0.0025 ? 16 : n) : n;
  }
  /** how far, in metres, a finished surface may lie from the ideal one. Decides where smooth shapes get their triangles. */
  get slack() { return { low: 0.0006, mid: 0.0003, high: 0.00015 }[this.detail] * this.coarse; }
  /** a chamfer on something this small is never seen */
  private tiny(size: number) { return size < { low: 0.03, mid: 0.012, high: 0.007 }[this.detail] * this.coarse; }

  // ---------------------------------------------------------------- raw geometry
  private vert(p: Vector3) { const q = p.clone().applyMatrix4(this.m); return this.mesh.pos.push(q.x, q.y, q.z) / 3 - 1; }
  private tri(a: number, b: number, c: number, s = this.surface) { this.mesh.tri.push(a, b, c); this.mesh.surf.push(s); }
  private quad(a: number, b: number, c: number, d: number, s?: number) { this.tri(a, b, c, s); this.tri(a, c, d, s); }
  /** makes everything added since `from` (a length of mesh.tri) face outwards */
  private seal(from: number) {
    const { pos: P, tri: T } = this.mesh; let vol = 0;
    const [ox, oy, oz] = [P[T[from] * 3], P[T[from] * 3 + 1], P[T[from] * 3 + 2]];
    for (let i = from; i < T.length; i += 3) {
      const a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3;
      const ax = P[a] - ox, ay = P[a + 1] - oy, az = P[a + 2] - oz, bx = P[b] - ox, by = P[b + 1] - oy, bz = P[b + 2] - oz, cx = P[c] - ox, cy = P[c + 1] - oy, cz = P[c + 2] - oz;
      vol += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
    }
    if (vol < 0) for (let i = from; i < T.length; i += 3) { const t = T[i + 1]; T[i + 1] = T[i + 2]; T[i + 2] = t; }
    return this;
  }

  // ---------------------------------------------------------------- solids
  /** A skin over a row of rings with equal point counts, closed with a cap at both ends. `surfOf` picks a slot per ring segment. */
  skin(all: Vector3[][], o: { loop?: boolean; surfOf?: (k: number) => number | undefined } = {}) {
    const rings = o.loop ? all : thin(all, this.slack * 1.7, !o.surfOf);
    const from = this.mesh.tri.length, n = rings[0].length, id = rings.map(r => r.map(p => this.vert(p)));
    const rows = o.loop ? rings.length : rings.length - 1;
    for (let i = 0; i < rows; i++) for (let k = 0; k < n; k++) {
      const a = id[i], b = id[(i + 1) % rings.length], k1 = (k + 1) % n;
      this.quad(a[k], a[k1], b[k1], b[k], o.surfOf?.(k));
    }
    if (!o.loop) { this.cap(rings[0], id[0], true); this.cap(rings[rings.length - 1], id[rings.length - 1], false); }
    return this.seal(from);
  }
  private cap(ring: Vector3[], id: number[], flip: boolean) {
    const c = v3(); ring.forEach(p => c.add(p)); c.multiplyScalar(1 / ring.length);
    const nrm = v3(); ring.forEach((p, i) => nrm.add(p.clone().sub(c).cross(ring[(i + 1) % ring.length].clone().sub(c))));
    if (nrm.lengthSq() < 1e-22) return; // the ring is a point or a line, nothing to close
    nrm.normalize();
    const u = (Math.abs(nrm.x) < 0.8 ? v3(1, 0, 0) : v3(0, 1, 0)).cross(nrm).normalize(), w = nrm.clone().cross(u);
    // points that coincide would upset the triangulator
    const keep: number[] = []; ring.forEach((p, i) => { if (!keep.length || p.distanceTo(ring[keep[keep.length - 1]]) > 1e-7) keep.push(i); });
    if (keep.length > 1 && ring[keep[0]].distanceTo(ring[keep[keep.length - 1]]) < 1e-7) keep.pop();
    if (keep.length < 3) return;
    const flat = keep.map(i => new Vector2(ring[i].dot(u), ring[i].dot(w)));
    for (const [a, b, d] of ShapeUtils.triangulateShape(flat, [])) flip ? this.tri(id[keep[a]], id[keep[d]], id[keep[b]]) : this.tri(id[keep[a]], id[keep[b]], id[keep[d]]);
  }

  /**
   * Side profile with thickness: receivers, grips, triggers, axe heads. The outline is drawn in the (z, y) plane and
   * given `width` along x, with chamfered (or, with `round`, rounded) rims. Corners may carry a fillet radius.
   */
  plate(outline: P2[], width: number, o: { bevel?: number; round?: boolean; holes?: P2[][]; /** chamfer around the holes as a share of `bevel`; make it small when holes sit close together */ rim?: number; taper?: (z: number, y: number) => number } = {}): this {
    let b = Math.min(o.bevel ?? 0.001, width * 0.49); if (this.low && b < 0.0016) b = 0;
    const steps = b === 0 ? 0 : o.round && !this.low && b > 0.0015 ? (this.detail === 'high' ? 3 : 2) : 1, W = width / 2;
    const outer = fillet(ccw(outline), b, this.low, this.slack), holes = (o.holes ?? []).map(h => fillet(ccw(h), 0, this.low, this.detail === 'mid' ? 0.00036 : this.slack * 2.5));
    // layers from one face to the other: [distance from the middle, how far the rim is pulled in]
    const half: [number, number][] = []; for (let i = 0; i <= steps; i++) { const a = steps ? (i / steps) * PI / 2 : 0; half.push(steps === 1 ? (i ? [W - b, 0] : [W, b]) : [W - b * (1 - Math.cos(a)), b * (1 - Math.sin(a))]); }
    const layers = [...half.map(([x, i]) => [-x, i]), ...half.reverse().map(([x, i]) => [x, i])] as [number, number][];
    const rim = o.rim ?? 1;
    const face = [offset(outer, layers[0][1]), ...holes.map(h => offset(h, -layers[0][1] * rim))];
    // a small corner can collapse when the rim is pulled in, and the triangulator then leaves gaps: use the full outline instead, the corners are the same ones
    // Holes that line up exactly trip it too. Then it gets the same outline seen from another angle, later with each hole nudged by a hair. Only the order of the corners is used, so nothing moves.
    const turned = (i: number) => { const c = Math.cos(i * 0.77), d = Math.sin(i * 0.77), e = i > 6 ? 1e-5 : 0; return face.map((l, h) => l.map(([z, y]) => [z * c - y * d + e * ((h * 3) % 7), z * d + y * c + e * ((h * 5) % 7)] as P)); };
    let tris = triangulate(face); if (!fills(tris, face)) tris = triangulate([outer, ...holes]); for (let i = 1; i < 24 && !fills(tris, face); i++) tris = triangulate(turned(i));
    // still nothing: a hole runs into its neighbour or over the edge, which sliders can bring about. Trim the chamfers, and as the last resort leave the holes out.
    if (holes.length && !fills(tris, face)) return this.plate(outline, width, rim ? { ...o, rim: 0 } : b > 2e-4 ? { ...o, rim: 0, bevel: b > 1e-3 ? b * 0.35 : 0 } : { ...o, holes: [] });
    const from = this.mesh.tri.length, T = o.taper ?? (() => 1);
    const loops = [outer, ...holes].map((loop, h) => layers.map(([x, inset]) => offset(loop, h ? -inset * rim : inset).map(([z, y]) => this.vert(v3(x * T(z, y), y, z)))));
    for (const rows of loops) for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < rows[i].length; k++) {
      const k1 = (k + 1) % rows[i].length, hole = rows !== loops[0];
      hole ? this.quad(rows[i][k], rows[i + 1][k], rows[i + 1][k1], rows[i][k1]) : this.quad(rows[i][k], rows[i][k1], rows[i + 1][k1], rows[i + 1][k]);
    }
    const first = loops.flatMap(r => r[0]), last = loops.flatMap(r => r[r.length - 1]);
    for (const [a, c, d] of tris) { this.tri(first[a], first[d], first[c]); this.tri(last[a], last[c], last[d]); }
    return this.seal(from);
  }
  /** the same, seen from the front: outline in (x, y), depth along z from z0 to z1 */
  prism(outline: P2[], z0: number, z1: number, o: { bevel?: number; holes?: P2[][]; round?: boolean; rim?: number } = {}) {
    return this.at({ z: (z0 + z1) / 2, ry: -90 }, () => this.plate(outline.map(([x, y, r]) => [-x, y, r] as P2), z1 - z0, { ...o, holes: o.holes?.map(h => h.map(([x, y, r]) => [-x, y, r] as P2)) }));
  }
  /** chamfered box centred on (x, y, z); w along x, h along y, d along z */
  box(x: number, y: number, z: number, w: number, h: number, d: number, bevel = 0.001, rx = 0) {
    const b = this.tiny(Math.max(w, h, d)) ? 0 : Math.min(bevel, w / 3, h / 3, d / 3), D = d / 2, H = h / 2;
    return this.at({ x, y, z, rx }, () => this.plate([[-D, -H, b], [D, -H, b], [D, H, b], [-D, H, b]], w, { bevel: b }));
  }

  /** Solid of revolution. profile = [radius, position along the axis]; a closed ring profile makes a pipe. */
  lathe(profile: [number, number][], o: { axis?: Axis; seg?: number; ring?: boolean; phase?: number; squash?: number } = {}) {
    const n = o.seg ?? this.seg(Math.max(...profile.map(p => p[0]))), from = this.mesh.tri.length, ph = o.phase ?? 0, sq = o.squash ?? 1;
    const put = (r: number, t: number, a: number) => { const c = Math.cos(a) * r, s = Math.sin(a) * r * sq; return o.axis === 'y' ? v3(s, t, c) : o.axis === 'x' ? v3(t, c, s) : v3(s, c, t); };
    const rows = profile.map(([r, t]) => r < 1e-7 ? Array(n).fill(this.vert(put(0, t, 0))) as number[] : Array.from({ length: n }, (_, k) => this.vert(put(r, t, ph + (k / n) * PI * 2))));
    const last = o.ring ? rows.length : rows.length - 1;
    for (let i = 0; i < last; i++) { const a = rows[i], b = rows[(i + 1) % rows.length]; for (let k = 0; k < n; k++) { const k1 = (k + 1) % n; if (a[k] !== a[k1]) this.tri(a[k], a[k1], b[k1]); if (b[k] !== b[k1]) this.tri(a[k], b[k1], b[k]); } }
    return this.seal(from);
  }
  /** cylinder along z (or `axis`) with chamfered ends */
  rod(z0: number, z1: number, r0: number, r1 = r0, o: { bevel?: number; axis?: Axis; seg?: number; phase?: number } = {}) {
    const b = this.low || this.tiny(Math.max(r0, r1) * 2) ? 0 : Math.min(o.bevel ?? 0.0006, r0 * 0.6, r1 * 0.6, Math.abs(z1 - z0) / 3);
    return this.lathe(b ? [[0, z0], [r0 - b, z0], [r0, z0 + b], [r1, z1 - b], [r1 - b, z1], [0, z1]] : [[0, z0], [r0, z0], [r1, z1], [0, z1]], o);
  }
  /** pipe along z: outer radius r, open bore of radius `bore`, `depth` deep from the z1 end (default: right through) */
  pipe(z0: number, z1: number, r: number, bore: number, o: { bevel?: number; axis?: Axis; depth?: number; r1?: number; seg?: number } = {}) {
    const b = this.low || this.tiny(r * 2) ? 0 : Math.min(o.bevel ?? 0.0006, (r - bore) * 0.45), R = o.r1 ?? r, d = o.depth;
    const out: [number, number][] = b ? [[r - b, z0], [r, z0 + b], [R, z1 - b], [R - b, z1], [bore + b * 0.5, z1], [bore, z1 - b * 0.5]] : [[r, z0], [R, z1], [bore, z1]];
    return d === undefined ? this.lathe([...out, [bore, z0]], { ...o, ring: true }) : this.lathe([[0, z0], ...out, [bore, z1 - d], [0, z1 - d]], o);
  }
  sphere(x: number, y: number, z: number, r: number, sx = 1, sy = 1, sz = 1) {
    const n = Math.max(4, Math.round(this.seg(r) * 0.42)), prof: [number, number][] = [];
    for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * PI; prof.push([i % n ? Math.cos(a) * r : 0, Math.sin(a) * r]); }
    const old = this.m; this.m = old.clone().multiply(new Matrix4().makeTranslation(x, y, z)).multiply(new Matrix4().makeScale(sx, sy, sz));
    this.lathe(prof, { axis: 'y' }); this.m = old; return this;
  }
  torus(R: number, r: number, o: { axis?: Axis; seg?: number } = {}) {
    const n = Math.max(6, Math.round(this.seg(r) * 0.8)), prof: [number, number][] = Array.from({ length: n }, (_, i) => [R + Math.cos(i / n * PI * 2) * r, Math.sin(i / n * PI * 2) * r]);
    return this.lathe(prof, { axis: o.axis ?? 'z', ring: true, seg: o.seg ?? this.seg(R) });
  }

  /**
   * Organic shapes: stocks, hafts, grips. Each key is a cross-section `w` wide (x) and `h` high at `t` along the axis,
   * shifted by `o`; `e` is its squareness (2 = ellipse, 4 = soft box, 8 = nearly a box). Keys are joined by smooth curves.
   */
  loft(keys: { t: number; o?: number; w: number; h: number; e?: number; x?: number }[], o: { axis?: 'y' | 'z'; seg?: number; steps?: number; round?: number; linear?: boolean; twist?: number } = {}) {
    const K = keys.map(k => [k.t, k.o ?? 0, k.w, k.h, k.e ?? 2.4, k.x ?? 0]), n = K.length - 1, sub = o.linear ? 1 : this.low ? 2 : o.steps ?? 5, S: number[][] = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < sub; j++) S.push(o.linear ? K[i] : curve(K, i + j / sub));
    S.push(K[n]);
    const cap = o.round ?? 0; // rounded ends: a few shrinking sections beyond the first and last
    if (cap > 0) { const q = this.low ? 1 : 3, end = (k: number[], dir: number) => Array.from({ length: q }, (_, i) => { const a = ((i + 1) / q) * PI / 2 * 0.94; const sh = cap * (1 - Math.cos(a)); return [k[0] + dir * cap * Math.sin(a), k[1], Math.max(1e-4, k[2] - 2 * sh), Math.max(1e-4, k[3] - 2 * sh), k[4], k[5]]; }); S.unshift(...end(K[0], -1).reverse()); S.push(...end(K[n], 1)); }
    const big = Math.max(...K.map(k => Math.max(k[2], k[3]))) / 2, seg = o.seg ?? this.seg(big);
    return this.skin(S.map((k, i) => Array.from({ length: seg }, (_, j) => {
      const a = (j / seg) * PI * 2 + (o.twist ?? 0) * i / S.length, c = Math.cos(a), s = Math.sin(a), q = 2 / k[4];
      const x = Math.sign(c) * Math.abs(c) ** q * k[2] / 2 + k[5], y = Math.sign(s) * Math.abs(s) ** q * k[3] / 2 + k[1];
      return o.axis === 'y' ? v3(x, k[0], y) : v3(x, y, k[0]);
    })));
  }

  /** Round or flat bar that follows a path: strings, straps, trigger guards, hooks. For a flat bar `w` is across, `h` thick. */
  sweep(path: Vector3[], size: number | ((t: number) => number) | { w: number; h: number }, o: { loop?: boolean; seg?: number; normal?: Vector3 } = {}) {
    const flat = typeof size === 'object' ? size : null, rad = typeof size === 'function' ? size : () => (flat ? 1 : (size as number));
    const fr = frames(path, o.normal, o.loop), n = path.length - 1, seg = o.seg ?? Math.max(4, Math.round(this.seg(rad(0.5)) * 0.75));
    const rings = path.map((p, i) => {
      const { n: N, b: B } = fr[i];
      if (flat) return ([[-1, -1], [1, -1], [1, 1], [-1, 1]]).map(([a, c]) => p.clone().addScaledVector(B, a * flat.w / 2).addScaledVector(N, c * flat.h / 2));
      const r = Math.max(1e-5, rad(i / n));
      return Array.from({ length: seg }, (_, k) => { const a = (k / seg) * PI * 2; return p.clone().addScaledVector(B, Math.cos(a) * r).addScaledVector(N, Math.sin(a) * r); });
    });
    return this.skin(rings, { loop: o.loop });
  }

  /** flattened bar along a path with a soft-edged section that may change on the way: bow limbs, guards. `w` is across, `h` along `normal`. */
  limb(path: Vector3[], size: (t: number) => { w: number; h: number; e?: number }, o: { normal?: Vector3; seg?: number } = {}) {
    const fr = frames(path, o.normal), n = path.length - 1, m = size(0.5), seg = o.seg ?? Math.max(8, Math.round(this.seg(Math.max(m.w, m.h) / 2) * 0.8));
    return this.skin(path.map((p, i) => { const { w, h, e = 3 } = size(i / n), q = 2 / e;
      return Array.from({ length: seg }, (_, k) => { const a = ((k + 0.5) / seg) * PI * 2, c = Math.cos(a), s = Math.sin(a); return p.clone().addScaledVector(fr[i].b, Math.sign(c) * Math.abs(c) ** q * w / 2).addScaledVector(fr[i].n, Math.sign(s) * Math.abs(s) ** q * h / 2); }); }));
  }

  /** straight-sided screw or pin head on the side of the weapon, facing +x (mirrored by both()) */
  pin(x: number, y: number, z: number, r = 0.0025, h = 0.0008, slot = true) {
    return this.at({ x: x - 0.0008, y, z, ry: 90 }, () => {
      if (slot && !this.low && !this.tiny(r * 4)) this.lathe([[0, 0], [r, 0], [r, h + 0.0004], [r * 0.85, h + 0.0008], [r * 0.45, h + 0.0008], [r * 0.4, h - 0.0002], [0, h - 0.0002]], { seg: 8 });
      else this.lathe([[0, 0], [r, 0], [r, h + 0.0008], [0, h + 0.0008]], { seg: this.low ? 6 : 8 });
    });
  }
}

export function placeMatrix(p: Place) {
  const d = PI / 180, s = p.s ?? 1;
  return new Matrix4().compose(v3(p.x, p.y, p.z), new Quaternion().setFromEuler(new Euler((p.rx ?? 0) * d, (p.ry ?? 0) * d, (p.rz ?? 0) * d, 'ZYX')), v3(s, s, s));
}
export const vecMatrix = (pos: Vec, rot: Vec = [0, 0, 0]) => new Matrix4().compose(v3(...pos), new Quaternion().setFromEuler(new Euler(rot[0] * PI / 180, rot[1] * PI / 180, rot[2] * PI / 180, 'XYZ')), v3(1, 1, 1));

// ------------------------------------------------------------------ fewer triangles, same shape
const far = (p: Vector3, a: Vector3, b: Vector3) => { const d = b.clone().sub(a), l = d.lengthSq(), t = l ? clamp(p.clone().sub(a).dot(d) / l, 0, 1) : 0; return d.multiplyScalar(t).add(a).distanceTo(p); };
/** which of n rows are needed (Douglas-Peucker on whole rows): a row may go if every one of its points lies within `slack` of the straight line between the rows that stay */
function needed(n: number, columns: number, at: (row: number, column: number) => Vector3, slack: number, ends: number[], bend = 0) {
  const keep = new Set(ends), split = (a: number, b: number) => {
    let worst = slack, w = -1; for (let i = a + 1; i < b; i++) for (let k = 0; k < columns; k++) { const d = far(at(i % n, k), at(a, k), at(b % n, k)); if (d > worst) { worst = d; w = i; } }
    // a round side must also not turn too far in one step, or it shades like a hard edge
    if (w < 0 && bend && b - a > 1 && worst === slack) { let most = slack * 0.4; for (let k = 0; k < columns; k++) { const p = at(a, k), q = at(b % n, k), u = at(a + 1, k).clone().sub(p), v = q.clone().sub(at(b - 1, k)); if (u.lengthSq() < 1e-14 || v.lengthSq() < 1e-14 || u.angleTo(v) < bend) continue; for (let i = a + 1; i < b; i++) { const d = far(at(i, k), p, q); if (d > most) { most = d; w = i; } } } }
    if (w > 0) { keep.add(w); split(a, w); split(w, b); }
  };
  for (let i = 1; i < ends.length; i++) split(ends[i - 1], ends[i]);
  return [...keep].filter(i => i < n).sort((a, b) => a - b);
}
/** drops the cross-sections, and with `around` also the lines along the shape, that a flat or straight stretch does not need */
export function thin(rings: Vector3[][], slack: number, around: boolean): Vector3[][] {
  const n = rings[0].length, rows = needed(rings.length, n, (i, k) => rings[i][k], slack, [0, rings.length - 1]).map(i => rings[i]); if (!around || n < 7) return rows;
  const third = Math.round(n / 3), cols = needed(n, rows.length, (k, i) => rows[i][k], slack, [0, third, 2 * third, n], slack < 0.0003 ? 0.42 : 0.56); return rows.map(r => cols.map(k => r[k]));
}

// ------------------------------------------------------------------ outlines
type P = [number, number];
const area = (o: ArrayLike<number>[]) => { let a = 0; for (let i = 0; i < o.length; i++) { const p = o[i], q = o[(i + 1) % o.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
const ccw = (o: P2[]) => (area(o as number[][]) < 0 ? [...o].reverse() : o);
/** replaces corners that carry a radius by arcs. Convex radii are raised to `min` so that a bevel of that size cannot fold over. */
export function fillet(o: P2[], min = 0, low = false, slack = 0.0001): P[] {
  const out: P[] = [], n = o.length;
  for (let i = 0; i < n; i++) {
    const [x, y, r0 = 0] = o[i], a = o[(i + n - 1) % n], b = o[(i + 1) % n];
    const ax = a[0] - x, ay = a[1] - y, bx = b[0] - x, by = b[1] - y, la = Math.hypot(ax, ay), lb = Math.hypot(bx, by), cos = clamp((ax * bx + ay * by) / (la * lb || 1), -1, 1), ang = Math.acos(cos), convex = -ax * by + ay * bx > 0;
    if (!r0 || ang > PI - 0.05 || ang < 0.02) { out.push([x, y]); continue; }
    const want = (convex ? Math.max(r0, min * 1.45) : r0) / Math.tan(ang / 2), t = Math.min(want, la * 0.499, lb * 0.499), r = t * Math.tan(ang / 2), turn = PI - ang;
    const k = low ? Math.max(1, Math.round(turn / 0.8)) : r < 0.0012 ? 1 : Math.max(1, Math.round(turn / Math.max(0.2, 2 * Math.acos(Math.max(0, 1 - slack / r)))));
    const p: P = [x + ax / la * t, y + ay / la * t], q: P = [x + bx / lb * t, y + by / lb * t], mx = ax / la + bx / lb, my = ay / la + by / lb, ml = Math.hypot(mx, my) || 1, h = r / Math.sin(ang / 2), cx = x + mx / ml * h, cy = y + my / ml * h;
    let a0 = Math.atan2(p[1] - cy, p[0] - cx), a1 = Math.atan2(q[1] - cy, q[0] - cx); if (a1 - a0 > PI) a1 -= 2 * PI; if (a1 - a0 < -PI) a1 += 2 * PI;
    for (let j = 0; j <= k; j++) { const u = lerp(a0, a1, j / k); out.push([cx + Math.cos(u) * r, cy + Math.sin(u) * r]); }
  }
  return out;
}
/** moves every edge of a counter-clockwise outline inwards by d (outwards when negative) */
export function offset(o: P[], d: number): P[] {
  if (!d) return o; const n = o.length;
  return o.map((p, i) => {
    let j = i, k = i, ax = 0, ay = 0, bx = 0, by = 0, la = 0, lb = 0;
    do { j = (j + n - 1) % n; ax = p[0] - o[j][0]; ay = p[1] - o[j][1]; la = Math.hypot(ax, ay); } while (la < 1e-9 && j !== i);
    do { k = (k + 1) % n; bx = o[k][0] - p[0]; by = o[k][1] - p[1]; lb = Math.hypot(bx, by); } while (lb < 1e-9 && k !== i);
    const n1x = -ay / la, n1y = ax / la, n2x = -by / lb, n2y = bx / lb, s = 1 + n1x * n2x + n1y * n2y, q = d / Math.max(0.35, s);
    return [p[0] + (n1x + n2x) * q, p[1] + (n1y + n2y) * q];
  });
}
/** do these triangles cover the outline and leave its holes open: every inner edge used twice, every edge of a loop once? */
function fills(tris: number[][], loops: P[][]) {
  if (tris.length !== loops.reduce((n, l) => n + l.length, 0) - 2 + 2 * (loops.length - 1)) return false;
  const open = new Set<string>(); for (const t of tris) for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], key = a < b ? `${a},${b}` : `${b},${a}`; open.has(key) ? open.delete(key) : open.add(key); }
  let first = 0; for (const l of loops) { for (let i = 0; i < l.length; i++) { const a = first + i, b = first + (i + 1) % l.length; if (!open.delete(a < b ? `${a},${b}` : `${b},${a}`)) return false; } first += l.length; }
  return open.size === 0;
}
function triangulate(loops: P[][]): number[][] {
  const v = loops.map(l => l.map(([x, y]) => new Vector2(x, y))); return ShapeUtils.triangulateShape(v[0], v.slice(1));
}

// ------------------------------------------------------------------ curves
/** Catmull-Rom through rows of numbers; t counts rows. Column 0 (the position) must increase. */
export function curve(K: number[][], t: number): number[] {
  const n = K.length - 1, i = clamp(Math.floor(t), 0, n - 1), u = t - i, a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(n, i + 2)];
  return b.map((_, k) => {
    // monotone tangents: a stock must not bulge between two equal sections
    const s0 = b[k] - a[k], s1 = c[k] - b[k], s2 = d[k] - c[k], m = (p: number, q: number) => (p * q <= 0 ? 0 : (2 * p * q) / (p + q)), m1 = i === 0 ? s1 : m(s0, s1), m2 = i === n - 1 ? s1 : m(s1, s2), u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * c[k] + (u3 - u2) * m2;
  });
}
/** smooth path through points, n steps in total */
export function spline(p: Vector3[], n: number): Vector3[] {
  const m = p.length - 1, out: Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * m, k = Math.min(m - 1, Math.floor(x)), t = x - k, a = p[Math.max(0, k - 1)], b = p[k], c = p[k + 1], d = p[Math.min(m, k + 2)];
    const h = (q: 'x' | 'y' | 'z') => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
    out.push(v3(h('x'), h('y'), h('z')));
  }
  return out;
}
/** frames along a path that do not twist */
export function frames(pts: Vector3[], hint?: Vector3, loop = false) {
  const n = pts.length, out: { t: Vector3; n: Vector3; b: Vector3 }[] = []; let N = (hint ?? v3(0, 1, 0)).clone();
  for (let i = 0; i < n; i++) {
    const t = pts[loop ? (i + 1) % n : Math.min(n - 1, i + 1)].clone().sub(pts[loop ? (i + n - 1) % n : Math.max(0, i - 1)]).normalize();
    N = N.clone().addScaledVector(t, -N.dot(t)); if (N.lengthSq() < 1e-8) N = (Math.abs(t.x) < 0.9 ? v3(1, 0, 0) : v3(0, 0, 1)).cross(t); N.normalize();
    out.push({ t, n: N, b: t.clone().cross(N).normalize() });
  }
  return out;
}
