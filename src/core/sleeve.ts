/**
 * Things that go round other things: tape on a haft, a cuff on a shoulder stock, cloth on a barrel.
 *
 * A sleeve mount carries the cross-section of what it sits on, taken at a few places along it, in its `host` sizes. So an
 * attachment follows the real shape, whatever the sliders did to it. In the mount's frame +Z runs along the thing, +Y is
 * up (or, on an upright haft, towards the holder), and the origin is in the middle of the stretch.
 */
import type { Vector3 } from 'three';
import { curve, v3, type Builder } from './mesh';
import { clamp, lerp } from './rng';
import type { MountDef, MountKind, Vec } from './types';

/** w across (x), h high, shifted by o (up) and x (sideways), e = squareness as in Builder.loft */
export interface Section { w: number; h: number; o?: number; x?: number; e?: number }
type LoftKey = Section & { t: number };
type Host = Record<string, number>;
const N = 5; // places where the section is taken

/** the section of a loft at any place along it, following the same curves as Builder.loft */
export function loftAt(keys: LoftKey[]) {
  const K = keys.map(k => [k.t, k.o ?? 0, k.w, k.h, k.e ?? 2.4, k.x ?? 0]), S = Array.from({ length: (K.length - 1) * 8 + 1 }, (_, i) => curve(K, i / 8));
  return (t: number): Section => { let i = 1; while (i < S.length - 1 && S[i][0] < t) i++; const a = S[i - 1], b = S[i], u = clamp((t - a[0]) / (b[0] - a[0] || 1), 0, 1), q = (k: number) => lerp(a[k], b[k], u); return { o: q(1), w: q(2), h: q(3), e: q(4), x: q(5) }; };
}
/** a mount along [t0, t1] of something whose section is `at(t)`; axis 'y' for upright hafts */
export function sleeveMount(id: string, label: string, kind: MountKind, t0: number, t1: number, at: (t: number) => Section, o: { axis?: 'y' | 'z'; host?: Host } = {}): MountDef {
  const mid = (t0 + t1) / 2, c = at(mid), up = o.axis === 'y', host: Host = { ...o.host, len: t1 - t0 };
  for (let i = 0; i < N; i++) { const s = at(lerp(t0, t1, i / (N - 1))); host['w' + i] = s.w; host['h' + i] = s.h; host['e' + i] = s.e ?? 2.4; host['x' + i] = (s.x ?? 0) - (c.x ?? 0); host['o' + i] = ((s.o ?? 0) - (c.o ?? 0)) * (up ? -1 : 1); }
  return { id, label, kind, host, pos: (up ? [c.x ?? 0, mid, c.o ?? 0] : [c.x ?? 0, c.o ?? 0, mid]) as Vec, ...(up ? { rot: [-90, 0, 0] as Vec } : {}) };
}

/** section at u = 0..1 along the mount */
export function sectionAt(h: Host, u: number): Required<Section> {
  const f = clamp(u, 0, 1) * (N - 1), i = Math.min(N - 2, Math.floor(f)), q = (k: string) => lerp(h[k + i], h[k + (i + 1)], f - i); return { w: q('w'), h: q('h'), o: q('o'), x: q('x'), e: q('e') };
}
/** a point on the outside at angle a (0 = the left side, a quarter turn = the top), `grow` metres off the surface */
export function around(h: Host, u: number, a: number, grow = 0): Vector3 {
  const s = sectionAt(h, u), c = Math.cos(a), d = Math.sin(a), q = 2 / s.e; return v3(Math.sign(c) * Math.abs(c) ** q * (s.w / 2 + grow) + s.x, Math.sign(d) * Math.abs(d) ** q * (s.h / 2 + grow) + s.o, (u - 0.5) * h.len);
}
/** how far out the left side is at height y above the middle of the section */
export function sideAt(h: Host, u: number, y: number) { const s = sectionAt(h, u); return s.x + s.w / 2 * (1 - Math.min(0.98, Math.abs(y - s.o) / (s.h / 2)) ** s.e) ** (1 / s.e); }
/** closed cover from u0 to u1, `grow` metres thick */
export function sleeve(g: Builder, h: Host, u0: number, u1: number, grow: number) {
  const us = [u0, ...Array.from({ length: N }, (_, i) => i / (N - 1)).filter(u => u > u0 + 0.01 && u < u1 - 0.01), u1];
  return g.loft(us.map(u => { const s = sectionAt(h, u); return { ...s, t: (u - 0.5) * h.len, w: s.w + grow * 2, h: s.h + grow * 2 }; }), { linear: true, round: Math.min(0.0012, grow * 0.6) });
}

/** a shoulder stock takes something round its comb, marks near the butt plate and a metal inlay on the other side. `keys` are the loft it is made of. */
export const buttMounts = (keys: LoftKey[], host: Host = {}): MountDef[] => { const at = loftAt(keys), b = keys[0].t; return [
  sleeveMount('butt', 'Around the stock', 'butt', b + 0.085, b + 0.185, at, { host }), sleeveMount('mark', 'Side of the stock', 'mark', b + 0.018, b + 0.078, at), sleeveMount('inlay', 'Right side of the stock', 'inlay', b + 0.016, b + 0.136, at)]; };
/** room for cloth, tape or wire; nothing if the stretch is too short to be worth it */
export const wrapMounts = (t0: number, t1: number, at: (t: number) => Section, o: { axis?: 'y' | 'z'; label?: string } = {}): MountDef[] =>
  t1 - t0 < 0.06 ? [] : [sleeveMount('wrap', o.label ?? (o.axis === 'y' ? 'Around the haft' : 'Around the barrel'), 'wrap', t0, t1, at, { axis: o.axis, host: { melee: o.axis === 'y' ? 1 : 0 } })];
/** a bar to hang a charm from: middle of the bar, its width and height; `eye`: a flat left side instead, where the charm brings its own ring */
export const charmMount = (pos: Vec, w = 0.004, h = 0.004, eye = 0): MountDef => ({ id: 'charm', label: 'Charm', kind: 'charm', pos, host: { barW: w, barH: h, eye } });
