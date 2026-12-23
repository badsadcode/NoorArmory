/**
 * Building blocks for near-future weapons. The look comes from four habits:
 *  - a narrow dark frame with separate armour plates over it, leaning in above and below a seam;
 *  - light sits deep in that seam, never on the surface;
 *  - square, chamfered cross-sections; nothing is a tube with rings;
 *  - real holes instead of painted ones.
 * Outlines are (z, y) as in gunkit. `x` is always the outer face, as a distance from the middle.
 */
import { type Builder, type P2 } from './mesh';
import { trigger } from './gunkit';
import type { Vec } from './types';

type Part = (name: string, pivot: Vec, fn: (g: Builder) => void) => void;
export type Line = [number, number][];

/** rectangle with cut corners, seen from the front, centred on (0, y) */
export const octo = (w: number, h: number, cut: number, y = 0): P2[] => {
  const a = w / 2, b = h / 2, c = Math.min(cut, a * 0.9, b * 0.9);
  return [[-a + c, y - b], [a - c, y - b], [a, y - b + c], [a, y + b - c], [a - c, y + b], [-a + c, y + b], [-a, y + b - c], [-a, y - b + c]];
};
/** outlines of n slanted slits in a row, to be used as holes */
export const slits = (z0: number, z1: number, n: number, y: number, h: number, lean = 0.5, fill = 0.55): P2[][] => {
  const step = (z1 - z0) / n, w = step * fill / 2, k = h * lean / 2;
  return Array.from({ length: n }, (_, i) => { const z = z0 + step * (i + 0.5); return [[z - w - k, y - h / 2], [z + w - k, y - h / 2], [z + w + k, y + h / 2], [z - w + k, y + h / 2]] as P2[]; });
};
/** band of constant width along a line with corners */
export function ribbon(line: Line, width: number): P2[] {
  const side = (s: number) => line.map(([z, y], i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], unit = (p: number[], q: number[]) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
    const u = i ? unit(a, line[i]) : unit(line[i], b), v = i < line.length - 1 ? unit(line[i], b) : u, nz = -(u[1] + v[1]), ny = u[0] + v[0], k = s * width / Math.max(0.6, 1 + u[0] * v[0] + u[1] * v[1]);
    return [z + nz * k / 2, y + ny * k / 2] as P2;
  });
  return [...side(-1), ...side(1).reverse()];
}
/** thin light on both sides, outer face at x */
export const lightLine = (g: Builder, x: number, line: Line, width = 0.0024, slot = 'glow') => g.use(slot).both(() => g.at({ x: x - 0.002 }, () => g.plate(ribbon(line, width), 0.004, { bevel: 0 })));

/** one armour plate on both sides. `lean` tilts it inwards, about the height `pivot` */
export function armour(g: Builder, x: number, outline: P2[], o: { t?: number; slot?: string; lean?: number; pivot?: number; bevel?: number; holes?: P2[][] } = {}) {
  const t = o.t ?? 0.007, y = o.pivot ?? 0, down = (l: P2[]) => l.map(([z, h, r]) => [z, h - y, r] as P2);
  return g.use(o.slot ?? 'shell').both(() => g.at({ x, y, rz: o.lean ?? 0 }, () => g.at({ x: -t / 2 }, () => g.plate(down(outline), t, { bevel: o.bevel ?? Math.min(0.0028, t * 0.42), holes: o.holes?.map(down), rim: 0.22 }))));
}
export interface Shell {
  x: number;
  /** the parting line; `top` and `bottom` are the far edges of the plates. All run from back to front. */
  seam: Line; top: Line; bottom: Line;
  gap?: number; t?: number; lean?: number; upper?: string; lower?: string;
  holesTop?: P2[][]; holesBottom?: P2[][];
  /** which stretch of the seam is lit, as indices into `seam`; leave out for none */
  light?: [number, number];
}
/** two plates per side that meet in a seam, with a light deep in the gap */
export function shell(g: Builder, s: Shell) {
  const gap = s.gap ?? 0.0046, t = s.t ?? 0.008, lean = s.lean ?? 11, pivot = s.seam.reduce((a, p) => a + p[1], 0) / s.seam.length;
  const edge = (d: number) => s.seam.map(([z, y]) => [z, y + d] as P2), back = (l: Line) => [...l].reverse() as P2[];
  armour(g, s.x, [...edge(gap / 2), ...back(s.top)], { t, lean, pivot, slot: s.upper ?? 'shell', holes: s.holesTop });
  armour(g, s.x, [...edge(-gap / 2), ...back(s.bottom)], { t, lean: -lean, pivot, slot: s.lower ?? 'shell2', holes: s.holesBottom });
  if (s.light) lightLine(g, s.x - t * 0.55, s.seam.slice(s.light[0], s.light[1] + 1));
}
/** wedge-shaped cover along the top */
export const roof = (g: Builder, z0: number, z1: number, y0: number, y1: number, w0: number, w1: number, slot = 'shell2') => g.use(slot).prism([[-w0 / 2, y0], [w0 / 2, y0], [w1 / 2, y1], [-w1 / 2, y1]], z0, z1, { bevel: 0.0016 });

/** Angular grip, guard and trigger. The palm is at the origin; `y` is the lower edge of the body above. */
export function techGrip(g: Builder, part: Part, o: { y?: number; w?: number; len?: number; front?: number; rake?: number; loop?: boolean } = {}) {
  const y = o.y ?? 0.036, w = o.w ?? 0.031, L = o.len ?? 0.104, F = o.front ?? 0.084, k = o.rake ?? 0.3, lo = y - L, at = (v: number) => (v - y) * k; // at() = how far the grip has moved back at height v
  g.use('grip', { pattern: 'stipple', size: 0.0016 }).plate([[at(lo) - 0.031, lo], [at(lo) + 0.013, lo - 0.004], [at(-0.03) + 0.0165, -0.03], [at(0) + 0.0135, 0], [0.018, y + 0.006], [-0.04, y + 0.006], [-0.041, y - 0.012, 0.004], [at(0) - 0.0265, 0, 0.01], [at(-0.03) - 0.028, -0.03]], w, { bevel: 0.0075, round: true });
  armour(g, w / 2 + 0.0012, [[at(lo) - 0.022, lo + 0.012], [at(lo) + 0.004, lo + 0.01], [at(-0.012) + 0.004, -0.014], [at(-0.012) - 0.018, -0.006]], { t: 0.004, slot: 'frame', bevel: 0.001 });
  g.use('shell2').plate([[at(lo) - 0.033, lo - 0.007], [at(lo) + 0.015, lo - 0.011], [at(lo) + 0.0155, lo + 0.002], [at(lo) - 0.031, lo + 0.006]], w + 0.001, { bevel: 0.0025 });
  const d = y - 0.034, h = 0.0036; // the guard slants forward; with `loop` it runs on to the foot of the grip
  if (o.loop) g.use('frame').plate([[0.0, y + 0.002], [F, y + 0.002], [F + 0.004, y - 0.014], [F - 0.022, lo + 0.006], [at(lo) + 0.006, lo - 0.008], [at(lo) + 0.006, lo + 0.003], [F - 0.031, lo + 0.014], [F - 0.007, y - 0.014], [F - 0.009, y - 0.003], [0, y - 0.003]], 0.013, { bevel: 0.0016 });
  else g.use('frame').plate([[0.004, y + 0.002], [F, y + 0.002], [F + 0.002, y - 0.01], [F - 0.014, d], [0.004, d]], 0.013, { bevel: 0.0014, holes: [[[0.004 + h, y - 0.002], [0.004 + h, d + h], [F - 0.0155, d + h], [F - 0.0025, y - 0.0095], [F - 0.004, y - 0.002]]] });
  part('trigger', [0, y, 0.045], b => trigger(b, 'accent', 0.024));
}
/** Shoulder stock from the back of the body (z, top edge y) to `len` behind it. The joint is 5 cm high. kind: 0 armoured wedge, 1 skeleton. */
export function techStock(g: Builder, z: number, y: number, len: number, kind: number, w = 0.03) {
  const b = z - len, j = z + 0.012;
  if (kind === 0) {
    g.use('frame').plate([[b, y - 0.118], [b + 0.035, y - 0.118], [b + 0.075, y - 0.07], [j, y - 0.05], [j, y], [b + 0.1, y], [b + 0.085, y + 0.007], [b, y + 0.007]], w, { bevel: 0.005, holes: [[[b + 0.03, y - 0.085], [b + 0.055, y - 0.085], [b + 0.085, y - 0.052], [z - 0.024, y - 0.042], [z - 0.024, y - 0.034], [b + 0.03, y - 0.034]]] });
    armour(g, w / 2 + 0.003, [[b + 0.01, y - 0.028], [z - 0.014, y - 0.028], [z - 0.002, y - 0.005], [b + 0.104, y - 0.005], [b + 0.088, y + 0.002], [b + 0.01, y + 0.002]], { t: 0.007 });
    armour(g, w / 2 + 0.0025, [[b + 0.008, y - 0.112], [b + 0.03, y - 0.112], [b + 0.047, y - 0.092], [b + 0.024, y - 0.092], [b + 0.024, y - 0.036], [b + 0.008, y - 0.036]], { t: 0.006, slot: 'shell2' });
  } else {
    g.use('frame').plate([[b, y - 0.115], [b + 0.024, y - 0.115], [b + 0.034, y - 0.098], [j, y - 0.047], [j, y], [b, y]], w * 0.72, { bevel: 0.0036, holes: [[[b + 0.021, y - 0.08], [z - 0.02, y - 0.037], [z - 0.02, y - 0.021], [b + 0.021, y - 0.021]]] });
    armour(g, w * 0.36 + 0.0035, [[b + 0.03, y - 0.019], [z - 0.02, y - 0.019], [z - 0.008, y - 0.002], [b + 0.042, y - 0.002]], { t: 0.007 });
  }
  g.use('grip', { pattern: 'ribs', size: 0.007, grain: 'y' }).plate([[b - 0.015, y - 0.112], [b - 0.01, y - 0.119], [b + 0.002, y - 0.119], [b + 0.002, y + 0.004], [b - 0.01, y + 0.004], [b - 0.015, y - 0.004]], kind ? w * 0.9 : w * 1.05, { bevel: 0.003 });
}

const SEGMENTS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abfgcd'];
/** Little screen that faces the shooter, with a number on it. Origin at the middle of its lower edge; `tilt` leans it back. */
export function counter(g: Builder, at: { x?: number; y: number; z: number; tilt?: number }, value: number, w = 0.026, h = 0.017) {
  g.at({ x: at.x, y: at.y, z: at.z, rx: at.tilt ?? 0 }, () => {
    g.use('frame').prism([[-w / 2 - 0.0025, -0.003], [w / 2 + 0.0025, -0.003], [w / 2 + 0.0025, h - 0.002], [w / 2 - 0.0015, h + 0.0025], [-w / 2 + 0.0015, h + 0.0025], [-w / 2 - 0.0025, h - 0.002]], 0, 0.008, { bevel: 0.0008 });
    g.use('dark').box(0, h / 2, -0.0001, w * 0.94, h * 0.86, 0.0008, 0); g.use('glow'); g.box(0, h * 0.1, -0.0006, w * 0.8, 0.0007, 0.0006, 0);
    const text = String(Math.round(value)).padStart(2, '0').slice(-2), dh = h * 0.56, dw = dh * 0.55, s = dh * 0.15;
    [...text].forEach((c, i) => g.at({ x: (i ? -1 : 1) * dw * 0.78, y: h * 0.53, z: -0.0006 }, () => { // the shooter's right is -x
      for (const k of SEGMENTS[+c]) { const [u, v, a, b] = ({ a: [0, 1, 1, 0], d: [0, -1, 1, 0], g: [0, 0, 1, 0], b: [-1, 0.5, 0, 1], c: [-1, -0.5, 0, 1], f: [1, 0.5, 0, 1], e: [1, -0.5, 0, 1] } as Record<string, number[]>)[k]; g.box(u * dw / 2, v * dh / 2, 0, a ? dw * 0.86 : s, b ? dh * 0.43 : s, 0.0006, 0); }
    }));
  });
}
