/**
 * Mounting places on weapons from before accessory rails: a clamp round the barrel, the wrist of a stock, the foot of a
 * pistol grip, a plain muzzle without a thread. attachments/vintage.ts is what goes there.
 * All of them stand upright: +Y up, +Z to the muzzle.
 */
import { loftAt, type Section } from './sleeve';
import type { MountDef, Vec } from './types';

type Keys = Parameters<typeof loftAt>[0];
/** on top of the wrist, behind the action, at z of a stock made of these loft keys. host.lean: degrees the wood rises towards the muzzle there */
export function tangMount(keys: Keys, z: number): MountDef {
  const at = loftAt(keys), top = (t: number) => { const s = at(t); return (s.o ?? 0) + s.h / 2; }, lean = Math.atan2(top(z + 0.012) - top(z - 0.012), 0.024) * 180 / Math.PI;
  return { id: 'tang', label: 'Behind the action', kind: 'tang', pos: [0, top(z), z], rot: [-lean, 0, 0], host: { lean } };
}
/** on top of the barrel from z0 (surface at y0) to z1 (surface at y1), for sights as long as the barrel. The eyepiece ends at `eye`. */
export const barrelTopMount = (z0: number, y0: number, z1: number, y1: number, eye = -0.03): MountDef => ({ id: 'barrel_top', label: 'Along the barrel', kind: 'barrel_top', pos: [0, y0, z0], host: { len: z1 - z0, drop: y0 - y1, back: z0 - eye } });
/** round the barrel or fore-end anywhere from z0 to z1; nothing if that is too short. `s` is the section there, its middle at height s.o */
export const clampMount = (z0: number, z1: number, s: Section): MountDef[] => (z1 - z0 < 0.05 ? [] : [{ id: 'clamp', label: 'Clamped to the barrel', kind: 'barrel_clamp', pos: [0, s.o ?? 0, 0], range: [z0, z1], host: { w: s.w, h: s.h, e: s.e ?? 2 } }]);
/** a plain muzzle: r = outside radius of the barrel there */
export const plainMuzzle = (y: number, z: number, r: number, bore: number): MountDef => ({ id: 'plain_muzzle', label: 'Over the muzzle', kind: 'muzzle_clamp', pos: [0, y, z], host: { r, bore } });
/** the foot of a pistol grip: its middle, and how wide (w) and deep (d) it is there */
export const footMount = (pos: Vec, w: number, d: number): MountDef => ({ id: 'foot', label: 'Foot of the grip', kind: 'grip_foot', pos, host: { w, d } });
