/**
 * Removes triangles nobody can ever see: those that lie completely inside another solid of the same node.
 *
 * Weapons are made of overlapping closed solids, so barrel ends sit in receivers and rails sink into their bases.
 * Only solids of ONE node hide each other. Slides, triggers and attachments are nodes of their own, and whatever they
 * cover must still be there when a game moves them or takes them off.
 */
import type { Mesh } from '../core/mesh';

/** a face this far (metres) under another surface counts as buried; flush faces stay */
const UNDER = 2e-5;
interface Solid { tris: number[]; lo: number[]; hi: number[] }

export function cullBuried(m: Mesh): Mesh {
  const { pos: P, tri: T, surf, surfaces } = m, n = T.length / 3, up = Array.from({ length: P.length / 3 }, (_, i) => i), root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let t = 0; t < T.length; t += 3) { up[root(T[t])] = root(T[t + 1]); up[root(T[t + 2])] = root(T[t + 1]); }
  const by = new Map<number, Solid>(), own: Solid[] = [];
  for (let t = 0; t < n; t++) {
    const k = root(T[t * 3]); let s = by.get(k); if (!s) by.set(k, (s = { tris: [], lo: [9, 9, 9], hi: [-9, -9, -9] })); s.tris.push(t); own.push(s);
    for (let c = 0; c < 3; c++) for (let a = 0; a < 3; a++) { const v = P[T[t * 3 + c] * 3 + a]; if (v < s.lo[a]) s.lo[a] = v; if (v > s.hi[a]) s.hi[a] = v; }
  }
  const solids = [...by.values()].filter(s => surfaces[surf[s.tris[0]]].slot !== 'clear'), keep: number[] = [], q = new Float64Array(9); // glass hides nothing
  const E = (t: number, c: number, a: number) => P[T[t * 3 + c] * 3 + a];
  /** does the line from p along d meet triangle t? returns the distance in units of d, or -1 */
  const hit = (px: number, py: number, pz: number, dx: number, dy: number, dz: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number) => {
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx, det = ux * hx + uy * hy + uz * hz; if (Math.abs(det) < 1e-18) return -1;
    const f = 1 / det, sx = px - ax, sy = py - ay, sz = pz - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) return -1;
    const gx = sy * uz - sz * uy, gy = sz * ux - sx * uz, gz = sx * uy - sy * ux, v = f * (dx * gx + dy * gy + dz * gz); if (v < 0 || u + v > 1) return -1; return f * (vx * gx + vy * gy + vz * gz);
  };
  const inside = (s: Solid, x: number, y: number, z: number) => { let odd = false; for (const t of s.tris) if (hit(x, y, z, 0.8123, 0.4177, 0.4071, E(t, 0, 0), E(t, 0, 1), E(t, 0, 2), E(t, 1, 0), E(t, 1, 1), E(t, 1, 2), E(t, 2, 0), E(t, 2, 1), E(t, 2, 2)) > 0) odd = !odd; return odd; };
  /** does the surface of s cut through the triangle in q? */
  const cuts = (s: Solid) => {
    const lo = [0, 1, 2].map(a => Math.min(q[a], q[3 + a], q[6 + a])), hi = [0, 1, 2].map(a => Math.max(q[a], q[3 + a], q[6 + a])), on = (d: number) => d >= 0 && d <= 1;
    for (const t of s.tris) {
      let away = false; for (let a = 0; a < 3 && !away; a++) { const x = E(t, 0, a), y = E(t, 1, a), z = E(t, 2, a); away = Math.min(x, y, z) > hi[a] || Math.max(x, y, z) < lo[a]; } if (away) continue;
      for (let c = 0; c < 3; c++) { const i = c * 3, j = (c + 1) % 3 * 3, d = (c + 1) % 3;
        if (on(hit(q[i], q[i + 1], q[i + 2], q[j] - q[i], q[j + 1] - q[i + 1], q[j + 2] - q[i + 2], E(t, 0, 0), E(t, 0, 1), E(t, 0, 2), E(t, 1, 0), E(t, 1, 1), E(t, 1, 2), E(t, 2, 0), E(t, 2, 1), E(t, 2, 2)))) return true;
        if (on(hit(E(t, c, 0), E(t, c, 1), E(t, c, 2), E(t, d, 0) - E(t, c, 0), E(t, d, 1) - E(t, c, 1), E(t, d, 2) - E(t, c, 2), q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7], q[8]))) return true; }
    }
    return false;
  };
  for (let t = 0; t < n; t++) {
    const x = [0, 1, 2].map(a => E(t, 1, a) - E(t, 0, a)), y = [0, 1, 2].map(a => E(t, 2, a) - E(t, 0, a)), N = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(N[0], N[1], N[2]) || 1;
    for (let c = 0; c < 3; c++) for (let a = 0; a < 3; a++) q[c * 3 + a] = E(t, c, a) + N[a] / l * UNDER;
    const glass = surfaces[surf[t]].slot === 'clear';
    if (glass || !solids.some(s => s !== own[t] && [0, 1, 2].every(a => Math.min(q[a], q[3 + a], q[6 + a]) > s.lo[a] && Math.max(q[a], q[3 + a], q[6 + a]) < s.hi[a]) && inside(s, q[0], q[1], q[2]) && !cuts(s))) keep.push(t);
  }
  return keep.length === n ? m : { pos: P, surfaces, tri: keep.flatMap(t => [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]]), surf: keep.map(t => surf[t]) };
}
