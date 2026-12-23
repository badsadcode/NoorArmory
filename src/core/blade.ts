/** Blades for swords, knives, spears and polearms. They grow along +Y with the (main) cutting edge towards +Z. */
import { v3, type Builder } from './mesh';
import { clamp, smooth } from './rng';

export type Section = 'diamond' | 'hex' | 'lens' | 'fuller' | 'single' | 'singleFuller' | 'hollow';
export interface BladeSpec {
  y: number;                                     // where it leaves the hilt
  length: number; width: number; thick: number;
  /** width along the blade, 1 = full. t runs 0..1 */
  profile: (t: number) => number;
  section: Section;
  /** sideways shift of the centre line (curved blades), metres */
  curve?: (t: number) => number;
  /** how much of the length the fuller runs, 0..1 */
  fullerTo?: number;
  slot?: string;
  /** cut straight across instead of square to the curve: for points with a corner in the outline */
  upright?: boolean;
  /** stations along the length, closer together where the shape changes quickly */
  stops?: number[];
  /** thickness left at the point, 0..1 */
  distal?: number;
}
/** half thickness (0..1) at z = -1 (back) .. 1 (edge), and the breaks between flat facets */
const SECTIONS: Record<Section, { z: number[]; facet: number[]; x: (z: number, f: number) => number }> = {
  diamond: { z: [1, 0.86, 0, -0.86, -1], facet: [9, 1, 2, 9], x: z => ({ 1: 0, 0.86: 0.2, 0: 1 } as Record<string, number>)[Math.abs(z)] },
  hex: { z: [1, 0.86, 0.45, -0.45, -0.86, -1], facet: [9, 1, 2, 3, 9], x: z => ({ 1: 0, 0.86: 0.28, 0.45: 1 } as Record<string, number>)[Math.abs(z)] },
  lens: { z: [1, 0.86, 0.6, 0.3, 0, -0.3, -0.6, -0.86, -1], facet: [9, 1, 1, 1, 1, 1, 1, 9], x: z => 1 - z * z },
  fuller: { z: [1, 0.86, 0.36, 0.25, 0.13, 0, -0.13, -0.25, -0.36, -0.86, -1], facet: [9, 1, 2, 2, 2, 2, 2, 2, 3, 9], x: (z, f) => { const a = Math.abs(z); return a === 1 ? 0 : a > 0.8 ? 0.3 : 1 - f * 0.62 * Math.cos(Math.min(1, a / 0.36) * Math.PI / 2) ** 0.8; } },
  single: { z: [1, 0.84, 0.35, -0.2, -0.9, -1], facet: [9, 1, 2, 2, 4], x: z => (z === 1 ? 0 : z === 0.84 ? 0.28 : z === 0.35 ? 0.9 : z === -1 ? 0.72 : 1) },
  singleFuller: { z: [1, 0.84, 0.3, -0.28, -0.4, -0.55, -0.7, -0.82, -1], facet: [9, 1, 2, 3, 3, 3, 3, 4], x: (z, f) => { if (z === 1) return 0; if (z === 0.84) return 0.28; if (z === 0.3) return 0.9; const u = (z + 0.55) / 0.27; return z === -1 ? 0.95 : 1 - (Math.abs(u) < 1 ? f * 0.62 * Math.cos(u * Math.PI / 2) ** 0.8 : 0); } },
  hollow: { z: [1, 0.72, 0.42, 0.1, -0.2, -1], facet: [9, 1, 1, 1, 2], x: z => ({ 1: 0, 0.72: 0.16, 0.42: 0.34, 0.1: 0.64 } as Record<string, number>)[z] ?? 1 },
};
export function blade(g: Builder, b: BladeSpec) {
  const S = SECTIONS[b.section], slot = b.slot ?? 'blade', n = S.z.length;
  const n0 = g.low ? 8 : 22, stops = b.stops ?? Array.from({ length: n0 + 1 }, (_, i) => { const u = i / n0; return 1 - (1 - u) ** 1.5; });
  const c = b.curve ?? (() => 0), H = 1e-3;
  const rings = stops.map(t => {
    const w = Math.max(2e-4, b.width * b.profile(t)) / 2, f = b.fullerTo ? 1 - smooth(b.fullerTo - 0.06, b.fullerTo, t) : 0;
    // thin towards the point, and never thicker than the blade is wide
    const th = Math.min(b.thick * (1 - (1 - (b.distal ?? 0.5)) * t), w * 1.1) / 2;
    const dz = b.upright ? 0 : (c(clamp(t + H, 0, 1)) - c(clamp(t - H, 0, 1))) / ((clamp(t + H, 0, 1) - clamp(t - H, 0, 1)) * b.length), l = Math.hypot(1, dz);
    const at = (x: number, z: number) => v3(x, b.y + t * b.length - (dz / l) * z, c(t) + z / l);
    return [...S.z.map(z => at(S.x(z, f) * th, z * w)), ...[...S.z].reverse().map(z => at(-S.x(z, f) * th, z * w))];
  });
  // one surface per facet and side; 9 marks the sharpened strip
  const ids = Array.from({ length: n * 2 }, (_, k) => {
    if (k === n - 1) return g.surfaceId(slot, { grain: 'y', facet: 50 }); if (k === 2 * n - 1) return g.surfaceId(slot, { grain: 'y', facet: 51 });
    const f = k < n - 1 ? S.facet[k] : S.facet[2 * n - 2 - k];
    return g.surfaceId(slot, { grain: 'y', facet: f + (k < n ? 0 : 20), pattern: f === 9 ? 'edge' : undefined });
  });
  return g.skin(rings, { surfOf: k => ids[k] });
}
/** common outlines: `taper` = width left before the point, `tip` = where the point starts (0..1) */
export const straight = (taper: number, tip: number, belly = 1.6) => (t: number) => { const w = 1 - (1 - taper) * Math.min(1, t / tip); return t <= tip ? w : w * Math.max(0, 1 - ((t - tip) / (1 - tip)) ** belly); };
export const leaf = (waist: number, wide = 0.62) => (t: number) => { const bulge = t < wide ? 1 - (1 - waist) * Math.sin(Math.PI * Math.min(1, t / wide)) ** 1.5 : 1; return bulge * (t < wide ? 1 : Math.max(0, Math.cos((t - wide) / (1 - wide) * Math.PI / 2) ** 0.75)); };
