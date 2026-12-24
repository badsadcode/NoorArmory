/**
 * What stationary guns are made of: wheels, legs, handles, handwheels, seats.
 *
 * Rules for all of them (weapons/stationary.ts):
 * - The origin is on the ground in the middle of the mounting, +Y up, +Z to the muzzle. Nothing goes below y = 0.
 * - Aiming parts are nested: `traverse` turns left and right, `elevate` sits on it and tilts, `barrel` sits on that and
 *   jumps back. Turning the first two aims everything that hangs on them, markers and attachments included.
 * - Someone looking along +Z has their left at +x.
 * - Markers for people: `stand_point` or `seat_point` (feet, seat), `hand_l_grip` and `hand_r_grip` (upright handles).
 */
import { type Builder, spline, v3 } from './mesh';
import type { Inside, Vec } from './types';

/** wooden wheel with iron tyre, axle along x, centre at the origin */
export function spokeWheel(b: Builder, R: number, o: { w?: number; spokes?: number; wood?: string; iron?: string; hub?: number } = {}) {
  const w = o.w ?? 0.07, n = b.low ? Math.min(8, o.spokes ?? 12) : o.spokes ?? 12, hub = o.hub ?? R * 0.15, fel = R * 0.12, wood = o.wood ?? 'wood', iron = o.iron ?? 'iron', seg = b.low ? 14 : b.detail === 'high' ? 40 : 28;
  b.use(iron).lathe([[R, -w / 2], [R, w / 2], [R - 0.014, w / 2], [R - 0.014, -w / 2]], { axis: 'x', ring: true, seg });
  b.use(wood, { grain: 'z' }).lathe([[R - 0.012, -w * 0.46], [R - 0.012, w * 0.46], [R - fel, w * 0.42], [R - fel, -w * 0.42]], { axis: 'x', ring: true, seg });
  for (let i = 0; i < n; i++) b.at({ rx: (i / n) * 360 }, () => b.use(wood, { grain: 'y' }).loft([{ t: hub * 0.7, w: w * 0.62, h: R * 0.075, e: 3 }, { t: R * 0.5, w: w * 0.5, h: R * 0.055, e: 2.4 }, { t: R - fel * 0.9, w: w * 0.55, h: R * 0.065, e: 3 }], { axis: 'y', seg: b.low ? 5 : 8, linear: true }));
  b.use(wood).lathe([[0, -w * 1.25], [hub * 0.72, -w * 1.25], [hub, -w * 0.5], [hub, w * 0.5], [hub * 0.72, w * 1.25], [0, w * 1.25]], { axis: 'x', seg: b.low ? 8 : 18 });
  b.use(iron); for (const x of [-1.2, 1.2]) b.at({ x: x * w }, () => b.pipe(-w * 0.12, w * 0.12, hub * 0.8, hub * 0.55, { axis: 'x', seg: b.low ? 8 : 18 })); b.rod(-w * 1.45, w * 1.45, hub * 0.38, hub * 0.38, { axis: 'x', seg: b.low ? 6 : 12 });
}
/** steel wheel with a rubber tyre */
export function tyreWheel(b: Builder, R: number, w: number, o: { tyre?: string; metal?: string } = {}) {
  const seg = b.low ? 14 : b.detail === 'high' ? 40 : 28, h = w / 2, r = R * 0.62;
  b.use(o.tyre ?? 'tyre', { pattern: 'ribs', size: 0.03, grain: 'x' }).lathe([[R - 0.02, -h * 0.85], [R, -h * 0.6], [R, h * 0.6], [R - 0.02, h * 0.85], [R * 0.82, h], [r, h * 0.8], [r, -h * 0.8], [R * 0.82, -h]], { axis: 'x', ring: true, seg });
  b.use(o.metal ?? 'paint').lathe([[0, -h * 0.5], [r * 0.5, -h * 0.5], [r * 0.82, -h * 0.75], [r + 0.004, -h * 0.75], [r + 0.004, h * 0.75], [r * 0.82, h * 0.75], [r * 0.6, h * 0.3], [r * 0.34, h * 0.45], [r * 0.3, h * 0.95], [0, h * 0.95]], { axis: 'x', seg });
  for (let i = 0; i < 6; i++) b.at({ rx: i * 60 }, () => b.at({ y: r * 0.46 }, () => b.rod(h * 0.3, h * 0.52, r * 0.055, r * 0.055, { axis: 'x', seg: 6 })));
}
/** solid wooden wheel of a ship's gun carriage */
export function truckWheel(b: Builder, R: number, w: number) {
  b.use('wood', { grain: 'z' }).lathe([[0, -w / 2], [R, -w / 2], [R, w / 2], [0, w / 2]], { axis: 'x', seg: b.low ? 10 : 24 });
  b.use('iron').lathe([[0, -w * 0.72], [R * 0.34, -w * 0.72], [R * 0.34, w * 0.72], [0, w * 0.72]], { axis: 'x', seg: b.low ? 6 : 14 });
}
/** straight round bar between two points */
export const bar = (b: Builder, from: Vec, to: Vec, r: number, r1 = r, seg?: number) => b.sweep([v3(...from), v3(...to)], t => r + (r1 - r) * t, { seg: seg ?? (b.low ? 6 : 12) });
/** straight squared beam between two points, w across and h high */
export const beam = (b: Builder, from: Vec, to: Vec, w: number, h: number) => b.limb([v3(...from), v3(...to)], () => ({ w, h, e: 7 }), { normal: v3(0, 1, 0), seg: b.low ? 4 : 12 });
/** wheel to turn by hand, axle along x at the origin, handle on its outside (+x) */
export function handwheel(b: Builder, R = 0.09, o: { metal?: string; knob?: string } = {}) {
  b.use(o.metal ?? 'metal').torus(R, R * 0.09, { axis: 'x', seg: b.low ? 10 : 24 }); for (let i = 0; i < 3; i++) b.at({ rx: i * 120 }, () => b.rod(0, R, R * 0.07, R * 0.07, { axis: 'y', seg: 6 })); b.rod(-R * 0.5, R * 0.16, R * 0.18, R * 0.18, { axis: 'x', seg: b.low ? 6 : 12 });
  b.use(o.knob ?? 'grip').at({ y: R * 0.98 }, () => b.lathe([[0, 0], [R * 0.11, 0], [R * 0.16, R * 0.3], [R * 0.17, R * 0.75], [R * 0.1, R * 0.9], [0, R * 0.9]], { axis: 'x', seg: b.low ? 6 : 12 }));
}
/** Two upright handles behind a receiver that ends at z. Hands go to (±x, y). */
export function spadeGrips(b: Builder, on: Inside, o: { x?: number; y: number; z: number; metal?: string; grip?: string }) {
  const x = o.x ?? 0.085, z = o.z - 0.075, h = 0.055;
  b.use(o.metal ?? 'metal'); for (const s of [-1, 1]) b.box(0, o.y + s * h, z, x * 2 + 0.034, 0.012, 0.03, 0.003); b.both(() => { for (const s of [-1, 1]) b.box(0.024, o.y + s * h * 0.8, z + 0.04, 0.012, 0.024, 0.085, 0.002); });
  b.use(o.grip ?? 'grip', { pattern: 'ribs', size: 0.008, grain: 'y' }).both(() => b.at({ x, z, y: o.y }, () => b.lathe([[0, -h], [0.012, -h], [0.0155, -h * 0.5], [0.0165, 0], [0.0155, h * 0.5], [0.012, h], [0, h]], { axis: 'y', seg: b.low ? 8 : 16 })));
  b.use(o.metal ?? 'metal').box(0, o.y + h * 0.55, z + 0.028, 0.034, 0.03, 0.012, 0.003); b.box(0, o.y + h * 0.6, z + 0.048, 0.016, 0.014, 0.06, 0.002);
  on.anchor('hand_l_grip', [x, o.y, z]); on.anchor('hand_r_grip', [-x, o.y, z]);
}
/** pan seat on a bent bar that starts at `from`; `at` is the top of the seat */
export function seat(b: Builder, from: Vec, at: Vec, metal = 'paint') {
  b.use(metal).sweep(spline([v3(...from), v3(from[0] * 0.4 + at[0] * 0.6, from[1] * 0.75 + at[1] * 0.25 - 0.04, from[2] * 0.5 + at[2] * 0.5), v3(at[0], at[1] - 0.02, at[2])], b.low ? 4 : 10), 0.018, { seg: b.low ? 6 : 10 });
  b.at({ x: at[0], y: at[1], z: at[2] }, () => b.lathe([[0, -0.034], [0.09, -0.03], [0.165, 0.004], [0.172, 0.012], [0.16, 0.012], [0.09, -0.016], [0, -0.02]], { axis: 'y', seg: b.low ? 10 : 22, squash: 0.86 }));
}
/** a folding leg from the hub down to the ground, with a foot plate; ends exactly on y = 0 when `down` is the height of the hub */
export function leg(b: Builder, from: Vec, foot: [number, number], down: number, r: number, metal = 'metal') {
  const to: Vec = [foot[0], -down + 0.016, foot[1]], mid = from.map((v, i) => v + (to[i] - v) * 0.5) as Vec; b.use(metal); bar(b, from, mid, r * 1.25); bar(b, mid, to, r); b.at({ x: mid[0], y: mid[1], z: mid[2] }, () => b.sphere(0, 0, 0, r * 1.6));
  b.at({ x: foot[0], y: -down, z: foot[1] }, () => { b.lathe([[0, 0], [0.055, 0], [0.055, 0.008], [0.026, 0.026], [0, 0.03]], { axis: 'y', seg: b.low ? 8 : 16 }); });
}
/** a cartridge or shell lying along +z, base at z = 0 */
export function shell(b: Builder, r: number, len: number, o: { brass?: string; head?: string; neck?: number } = {}) {
  const c = len * 0.62, n = o.neck ?? 1, seg = b.low ? 8 : 18; b.use(o.brass ?? 'brass').lathe([[0, 0], [r * 1.06, 0], [r * 1.06, r * 0.1], [r, r * 0.16], [r, c * (n < 1 ? 0.82 : 0.99)], [r * n, c], [0, c]], { seg });
  const q = r * n * 0.97; b.use(o.head ?? 'dark').lathe([[0, c - 0.001], [q, c - 0.001], [q, c + (len - c) * 0.35], [q * 0.78, c + (len - c) * 0.7], [q * 0.3, len - r * 0.1], [0, len]], { seg });
}
