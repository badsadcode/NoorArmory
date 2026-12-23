import { WEAPONS } from '../src/core/catalog';
export const STYLES = Object.values(WEAPONS).flatMap(d => Object.keys(d.styles).map(s => [d.id, s] as [string, string]));
/** cheap fingerprint of numbers or bytes */
export function hash(...lists: ArrayLike<number>[]) { let h = 2166136261; const f = new Float32Array(1), b = new Uint32Array(f.buffer); for (const l of lists) for (let i = 0; i < l.length; i++) { f[0] = l[i]; h = Math.imul(h ^ b[0], 16777619); } return h >>> 0; }
