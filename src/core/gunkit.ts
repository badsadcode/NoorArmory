/** Parts that many firearms and their attachments share. All in the grip frame: bore along +Z, +Y up. */
import { type Builder, type P2, spline, v3 } from './mesh';
import { buttMounts, charmMount } from './sleeve';
import { tangMount } from './oldkit';
import type { MountDef, Vec } from './types';

/** height of the bore above the palm */
export const BORE = 0.072;
export const RAIL_H = 0.008;

/** accessory rail along z, top surface at y */
export function rail(g: Builder, z0: number, z1: number, y = 0, slot = 'metal') {
  g.use(slot);
  g.prism([[-0.0104, y - 0.003], [-0.0079, y - 0.0055], [-0.0079, y - RAIL_H], [0.0079, y - RAIL_H], [0.0079, y - 0.0055], [0.0104, y - 0.003]], z0, z1, { bevel: 0.0004 });
  const pitch = g.low ? 0.02 : 0.01, n = Math.max(1, Math.floor((z1 - z0 - 0.004) / pitch)), pad = (z1 - z0 - n * pitch) / 2, len = g.low ? 0.013 : 0.0052;
  for (let i = 0; i < n; i++) { const z = z0 + pad + pitch * (i + 0.5); g.prism([[-0.0078, y], [-0.0106, y - 0.0027], [-0.0104, y - 0.0031], [0.0104, y - 0.0031], [0.0106, y - 0.0027], [0.0078, y]], z - len / 2, z + len / 2, { bevel: 0 }); }
}
/** where a mount on each side of a handguard sits and which way it faces */
export const SIDE_ROT: Record<'top' | 'left' | 'right' | 'under', Vec> = { top: [0, 0, 0], left: [0, 0, -90], right: [0, 0, 90], under: [0, 0, 180] };
export const sideMounts = (y: number, r: { top?: number; side: number; under: number }, range: [number, number], kind: 'rail' | 'slot', only: ('left' | 'right' | 'under')[] = ['under', 'left', 'right']): MountDef[] =>
  only.map(s => ({ id: s, label: { left: 'Left side', right: 'Right side', under: 'Under barrel' }[s], kind, pos: (s === 'under' ? [0, y - r.under, 0] : [s === 'left' ? r.side : -r.side, y, 0]) as Vec, rot: SIDE_ROT[s], range }));

/** curved trigger, pivot at its top */
export function trigger(g: Builder, slot = 'metal', h = 0.026) {
  g.use(slot).plate([[-0.004, 0.004], [0.004, 0.004], [0.0035, -h * 0.35, 0.01], [0.0075, -h], [0.0045, -h - 0.001], [-0.001, -h * 0.45, 0.012]], 0.0065, { bevel: 0.001 });
}
/** strap that runs from the front of the trigger opening (z0) round to the grip (z1); its upper edge hides inside the receiver at y */
export function triggerGuard(g: Builder, z0: number, z1: number, y: number, drop: number, o: { w?: number; h?: number; slot?: string; square?: boolean } = {}) {
  const h = o.h ?? 0.0028, r = o.square ? 0.008 : Math.min(drop * 0.75, (z0 - z1) * 0.38), lo = y - drop, slant = o.square ? 0.004 : 0.002;
  g.use(o.slot ?? 'metal').plate([[z1, y + 0.002], [z1, lo, r], [z0 - slant, lo, r], [z0, y + 0.002]], o.w ?? 0.011, { bevel: 0.0008, holes: [[[z1 + h, y], [z1 + h, lo + h, r - h * 0.7], [z0 - slant - h * 0.8, lo + h, r - h * 0.7], [z0 - h, y]]] });
}
/** separate pistol grip. The palm swell sits at the origin. */
export function pistolGrip(g: Builder, o: { slot?: string; w?: number; d?: number; len?: number; angle?: number; top?: number; pattern?: 'stipple' | 'checker'; fingers?: boolean } = {}) {
  const w = o.w ?? 0.03, d = o.d ?? 0.044, len = o.len ?? 0.105, top = o.top ?? 0.034, f = o.fingers ? 1.05 : 1;
  g.use(o.slot ?? 'grip', { pattern: o.pattern ?? 'stipple', size: o.pattern === 'checker' ? 0.0018 : 0.0014, grain: 'y' });
  g.at({ y: 0, z: -0.012, rx: o.angle ?? 22 }, () => {
    g.loft([{ t: top - len, w: w * 0.98, h: d * 1.06, o: -0.002, e: 3.4 }, { t: top - len * 0.82, w: w * 0.98, h: d * 0.98, e: 3.2 }, { t: top - len * 0.6, w, h: d * f, o: 0.001, e: 3 }, { t: top - len * 0.4, w: w * 0.97, h: d * 0.96, o: 0, e: 3 }, { t: top - len * 0.22, w: w * 0.93, h: d * 0.95, o: 0.002, e: 3.2 }, { t: top, w: w * 0.86, h: d * 1.12, o: 0.004, e: 4 }], { axis: 'y', round: 0.002, steps: 3 });
  });
}
/**
 * Wooden long-gun stock in one piece: forend, wrist and butt.
 * Returns the mounts on the butt. `front` = z of the forend tip, `drop` = how far the butt hangs below the bore line, `grip` 0 straight wrist .. 1 half pistol grip.
 */
export function woodStock(g: Builder, o: { front: number; back?: number; y?: number; w?: number; fore?: number; drop?: number; grip?: number; comb?: number; slot?: string; plate?: string; checker?: boolean; /** offers a place for a sight on the wrist, at this z */ tang?: number }) {
  const y = o.y ?? 0.052, w = o.w ?? 0.042, h = o.fore ?? 0.036, back = o.back ?? -0.315, drop = o.drop ?? 0.055, q = o.grip ?? 0.5, slot = o.slot ?? 'stock', comb = o.comb ?? 0;
  const keys = [
    { t: back, o: -drop + 0.012, w: 0.04, h: 0.122, e: 3 },
    { t: back + 0.1, o: -drop + 0.026 + comb * 0.5, w: 0.039, h: 0.105 + comb, e: 2.9 },
    { t: back + 0.18, o: -drop * 0.5 + 0.017 + comb * 0.3, w: 0.037, h: 0.082 + comb * 0.5, e: 2.7 },
    { t: -0.068, o: 0.012, w: 0.036, h: 0.058 + q * 0.008, e: 2.5 },
    { t: -0.03, o: 0.018, w: 0.0335, h: 0.044 + q * 0.004, e: 2.4 },
    { t: 0.012, o: y - 0.018, w: 0.036, h: 0.046, e: 2.8 },
    { t: 0.055, o: y - 0.006, w: w * 1.03, h: 0.05, e: 3.4 },
    { t: 0.16, o: y - 0.004, w: w * 1.03, h: 0.046, e: 3.4 },
    { t: 0.22, o: y - 0.001, w, h: h * 1.08, e: 3 },
    { t: o.front - 0.02, o: y + 0.003, w: w * 0.86, h: h * 0.86, e: 2.7 },
    { t: o.front, o: y + 0.004, w: w * 0.8, h: h * 0.8, e: 2.6 },
  ];
  g.use(slot, { grain: 'z' }).loft(keys, { steps: 5, round: 0.004 });
  if (q > 0.3) g.at({ y: 0.006, z: -0.046, rx: 54 - q * 12 }, () => g.loft([{ t: -0.036 - q * 0.022, w: 0.034, h: 0.044, e: 2.6 }, { t: -0.03, w: 0.0335, h: 0.052, e: 2.5 }, { t: 0.0, w: 0.033, h: 0.056, e: 2.4 }, { t: 0.02, w: 0.03, h: 0.05, e: 2.4 }], { axis: 'y', round: 0.004, steps: 3 }));
  if (o.checker) { g.use(slot, { pattern: 'checker', size: 0.0018 }); g.both(() => g.at({ x: w / 2 * 0.93, y: y - 0.002, z: (0.24 + o.front) / 2 - 0.02 }, () => g.plate([[-0.075, -0.009, 0.004], [0.075, -0.007, 0.004], [0.062, 0.008, 0.004], [-0.068, 0.009, 0.004]], 0.0032, { bevel: 0.0006 }))); }
  // butt plate
  g.use(o.plate ?? 'metal').at({ z: back - 0.0058, y: -drop + 0.012 }, () => g.loft([{ t: 0, w: 0.037, h: 0.119, e: 3 }, { t: 0.0055, w: 0.0405, h: 0.1225, e: 3 }], { linear: true }));
  return [...buttMounts(keys), ...(o.tang === undefined ? [] : [tangMount(keys, o.tang)])];
}
/** round barrel with steps: [z, radius] list, then an open muzzle */
export function barrel(g: Builder, steps: [number, number][], bore: number, slot = 'barrel', seg?: number) {
  const [z1, r1] = steps[steps.length - 1], b = g.low ? 0 : Math.min(0.0008, (r1 - bore) * 0.4), prof: [number, number][] = [[0, steps[0][0]]];
  for (const [z, r] of steps.slice(0, -1)) prof.push([r, z]);
  prof.push([r1, z1 - b], [r1 - b, z1], [bore + b * 0.6, z1], [bore, z1 - b], [bore, z1 - 0.03], [0, z1 - 0.03]);
  g.use(slot, { grain: 'z' }).lathe(prof, { seg });
}
/** leaf rear sight and hooded or plain front post, bases at y */
export function frontSight(g: Builder, z: number, y: number, h: number, o: { hood?: boolean; slot?: string; ramp?: boolean } = {}) {
  g.use(o.slot ?? 'metal');
  if (o.ramp) g.plate([[z - 0.016, y - 0.002], [z + 0.012, y - 0.002], [z + 0.009, y + h * 0.4], [z - 0.002, y + h * 0.45]], 0.008, { bevel: 0.0008 });
  g.plate([[z - 0.005, y - 0.001], [z + 0.005, y - 0.001], [z + 0.002, y + h], [z - 0.002, y + h]], 0.0024, { bevel: 0.0004 });
  if (o.hood) g.at({ y: y + h * 0.55, z }, () => g.pipe(-0.008, 0.008, h * 0.75, h * 0.75 - 0.0014));
}
export function rearSight(g: Builder, z: number, y: number, h = 0.01, slot = 'metal') {
  g.use(slot).plate([[z - 0.02, y - 0.001], [z + 0.028, y - 0.001], [z + 0.026, y + 0.0035], [z - 0.02, y + h * 0.75]], 0.012, { bevel: 0.0008 });
  g.prism([[-0.0085, y + h * 0.4], [0.0085, y + h * 0.4], [0.0085, y + h, 0.001], [0.0014, y + h], [0, y + h - 0.0022], [-0.0014, y + h], [-0.0085, y + h, 0.001]], z - 0.0215, z - 0.0185, { bevel: 0.0004 });
}
/** turned-down or straight bolt handle on the right side, pivot on the bore line */
export function boltHandle(g: Builder, o: { bent?: boolean; len?: number; slot?: string } = {}) {
  const L = o.len ?? 0.05, a = o.bent === false ? 0 : 1;
  g.use(o.slot ?? 'bolt').right(() => {
    g.sweep(spline([v3(0.004, 0, 0), v3(0.02, -0.002 * a, -0.001), v3(0.034, -0.012 * a, -0.003), v3(0.036 + (1 - a) * (L - 0.03), -0.032 * a, -0.006 * a)], g.low ? 4 : 12), t => 0.0052 - 0.0012 * t);
    g.sphere(0.037 + (1 - a) * (L - 0.03), -0.038 * a, -0.007 * a, 0.0095);
  });
}

/** something to hang a charm from on a weapon without sling loops: the lower front corner of a trigger guard whose bar is w wide and h thick, its underside at y */
export const guardCharm = (y: number, z: number, w = 0.012, h = 0.003): MountDef => charmMount([0, y + h / 2, z], w, h);
type Part = (name: string, pivot: Vec, fn: (g: Builder) => void) => void;
/** pistol grip, trigger guard and trigger under a receiver whose lower edge is at y */
export function gripSet(g: Builder, part: Part, o: { y?: number; angle?: number; w?: number; d?: number; len?: number; grip?: string; guard?: string; trigger?: string; pattern?: 'stipple' | 'checker'; fingers?: boolean; square?: boolean; drop?: number; front?: number } = {}) {
  const y = o.y ?? 0.031;
  pistolGrip(g, { slot: o.grip ?? 'grip', angle: o.angle ?? 20, w: o.w ?? 0.03, d: o.d ?? 0.043, len: o.len ?? 0.103, top: y + 0.005, pattern: o.pattern, fingers: o.fingers });
  triggerGuard(g, o.front ?? 0.078, 0.012, y - 0.001, o.drop ?? 0.031, { slot: o.guard ?? 'metal', w: 0.012, h: 0.003, square: o.square });
  part('trigger', [0, y, 0.045], b => trigger(b, o.trigger ?? 'metal', 0.024));
}
/** raised panel on both sides of a receiver, outline in (z, y), standing `h` proud of x */
export const panel = (g: Builder, x: number, outline: P2[], h = 0.0014) => g.both(() => g.at({ x }, () => g.plate(outline, h * 2, { bevel: Math.min(0.0008, h * 0.7) })));
/** row of dark slots along both sides, for cooling and lightness */
export function vents(g: Builder, x: number, y: number, z0: number, z1: number, n: number, h: number, o: { slot?: string; lean?: number; fill?: number } = {}) {
  const L = (z1 - z0) / n, w = L * (o.fill ?? 0.6) / 2, k = o.lean ?? 0; g.use(o.slot ?? 'dark');
  g.both(() => g.at({ x }, () => { for (let i = 0; i < n; i++) { const z = z0 + L * (i + 0.5); g.plate([[z - w - k, y - h / 2], [z + w - k, y - h / 2], [z + w + k, y + h / 2], [z - w + k, y + h / 2]], 0.0012, { bevel: 0 }); } }));
}
/** ejection port with the bolt showing, on the right */
export const port = (g: Builder, x: number, y: number, z: number, h: number, l: number, bolt = 'bolt') => g.right(() => { g.use('dark').box(x, y, z, 0.0012, h, l, 0); g.use(bolt).box(x + 0.0003, y - h * 0.08, z - l * 0.06, 0.0012, h * 0.62, l * 0.84, 0); });
/** a flat stretch of the left side, l long and h high, centred on (y, z) at distance x: shell holders on shotguns, tallies on anything */
export const sidePanel = (x: number, y: number, z: number, l: number, h: number, shells = 0): MountDef => ({ id: 'panel', label: 'Left side of the receiver', kind: 'panel', pos: [x, y, z], rot: SIDE_ROT.left, host: { l, h, shells } });
