import { WEAPONS } from '../src/core/catalog';
import type { Mesh } from '../src/core/mesh';
export const STYLES = Object.values(WEAPONS).flatMap(d => Object.keys(d.styles).map(s => [d.id, s] as [string, string]));
/** cheap fingerprint of numbers or bytes */
export function hash(...lists: ArrayLike<number>[]) { let h = 2166136261; const f = new Float32Array(1), b = new Uint32Array(f.buffer); for (const l of lists) for (let i = 0; i < l.length; i++) { f[0] = l[i]; h = Math.imul(h ^ b[0], 16777619); } return h >>> 0; }
/** every directed edge needs its opposite, or there is a hole or a flipped triangle; corners are compared by place */
export function openEdges({ pos, tri }: Mesh) {
  const id = new Map<string, number>(), at = (i: number) => { const k = [0, 1, 2].map(r => Math.round(pos[i * 3 + r] * 1e7)).join(); return id.get(k) ?? (id.set(k, id.size), id.size - 1); }, edges = new Map<number, number>();
  for (let t = 0; t < tri.length; t += 3) { const c = [at(tri[t]), at(tri[t + 1]), at(tri[t + 2])]; if (c[0] === c[1] || c[1] === c[2] || c[0] === c[2]) continue; for (let k = 0; k < 3; k++) { const a = c[k], b = c[(k + 1) % 3], key = Math.min(a, b) * 1e6 + Math.max(a, b); edges.set(key, (edges.get(key) ?? 0) + (a < b ? 1 : -1)); } }
  return [...edges.values()].filter(v => v !== 0).length;
}
