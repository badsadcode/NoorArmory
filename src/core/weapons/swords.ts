/** Swords. Two builders: straight double-edged ones and curved or single-edged ones. */
import { blade, leaf, straight, type Section } from '../blade';
import { mat } from '../materials';
import { spline, v3, type Builder } from '../mesh';
import { choice, slider, weapon } from '../registry';
import type { BuildCtx, Params } from '../types';

export const GUARD_Y = 0.064;
/** wrapped or wooden handle from the guard down to `bottom` */
export function hilt(g: Builder, top: number, bottom: number, w: number, d: number, o: { slot?: string; pattern?: 'spiral' | 'cord' | 'ribs'; swell?: number; size?: number } = {}) {
  const L = top - bottom, s = o.swell ?? 0.1;
  g.use(o.slot ?? 'grip', { pattern: o.pattern, size: o.size ?? 0.006, grain: 'y' }).loft([
    { t: bottom, w: w * 0.9, h: d * 0.88 }, { t: bottom + L * 0.25, w: w * (1 - s * 0.4), h: d * (1 - s * 0.5) }, { t: bottom + L * 0.55, w: w * (1 + s), h: d * (1 + s) }, { t: bottom + L * 0.85, w: w * 0.98, h: d * 0.97 }, { t: top, w: w * 0.96, h: d },
  ], { axis: 'y', steps: 4 });
}
/** crossguard along z. style: 0 straight, 1 curved to the blade, 2 S-shaped, 3 lobed, 4 short plate */
export function crossguard(g: Builder, y: number, half: number, style: number, w = 0.018, slot = 'fittings') {
  g.use(slot, { grain: 'z' });
  if (style === 4) { g.loft([{ t: y - 0.011, w: 0.03, h: half * 1.7, e: 3 }, { t: y - 0.004, w: 0.034, h: half * 2, e: 3 }, { t: y + 0.006, w: 0.03, h: half * 1.8, e: 3 }], { axis: 'y', round: 0.002 }); return; }
  const n = g.low ? 6 : 16, y0 = (u: number) => (style === 1 ? 0.24 * half * Math.abs(u) ** 2.2 : style === 2 ? 0.3 * half * Math.sin(u * 2.2) * Math.abs(u) : 0), pts = Array.from({ length: n + 1 }, (_, i) => { const u = i / n * 2 - 1; return v3(0, y + y0(u), u * half); });
  g.limb(pts, t => { const u = Math.abs(t * 2 - 1), flare = style === 3 ? 0 : Math.max(0, u - 0.75) * 0.7; return { w: w * (1 - 0.38 * u + flare), h: 0.0145 * (1 - 0.35 * u + flare), e: 3.4 }; }, { normal: v3(0, 1, 0) });
  if (style === 3) for (const s of [-1, 1]) for (const [dy, dz] of [[0, 0.004], [0.007, -0.002], [-0.007, -0.002]]) g.sphere(0, y + y0(s) + dy, s * (half + dz), 0.0058);
  g.loft([{ t: y - 0.0095, w: w * 1.15, h: 0.03, e: 3 }, { t: y, w: w * 1.45, h: 0.037, e: 3 }, { t: y + 0.0095, w: w * 1.1, h: 0.031, e: 3 }], { axis: 'y', round: 0.0015, steps: 3 });
}
const common = [slider('length', 'Blade length', 0.35, 1.25, 0.76, 'mm'), slider('width', 'Blade width', 0.016, 0.09, 0.048, 'mm'), slider('taper', 'Taper', 0.25, 1, 0.62), slider('grip', 'Grip length', 0.075, 0.34, 0.1, 'mm')];
const slots = { blade: { label: 'Blade', mat: mat('steel') }, fittings: { label: 'Guard', mat: mat('satin') }, grip: { label: 'Grip', mat: mat('leather') } };
/** grips longer than the hand hang below the palm */
const gripBottom = (p: Params) => GUARD_Y - 0.008 - p.grip;
const finish = ({ mount, anchor, p }: BuildCtx, tip: [number, number, number], w: number, d: number) => {
  const b = gripBottom(p);
  mount({ id: 'pommel', label: 'Pommel', kind: 'pommel', pos: [0, b, 0], host: { w, d } });
  mount({ id: 'tassel', label: 'Knot', kind: 'tassel', pos: [0, GUARD_Y - 0.016, 0], host: { w, d } });
  anchor('blade_base', [0, GUARD_Y + 0.02, 0]); anchor('blade_tip', tip); if (p.grip > 0.16) anchor('hand_l_grip', [0, b + 0.045, 0]);
};

weapon({
  id: 'sword', label: 'Straight sword', family: 'Swords', hold: 'one', socket: 'hand_r_socket', carry: ['hip_l_socket', 'back_socket'], tags: 'medieval knight viking roman warrior rapier arming longsword',
  params: [...common, choice('section', 'Blade section', ['Fullered', 'Ridged', 'Flat hexagon', 'Lens']), slider('fuller', 'Fuller length', 0.2, 0.95, 0.7), slider('guard', 'Guard half-width', 0.025, 0.17, 0.095, 'mm'), choice('guardStyle', 'Guard shape', ['Straight', 'Curved', 'S-curve', 'Lobed', 'Short plate']), choice('tip', 'Point', ['Rounded', 'Acute', 'Leaf']), choice('rings', 'Hand protection', ['None', 'Side ring', 'Swept hilt'])],
  slots,
  styles: {
    arming: { label: 'Arming sword', era: 'medieval', params: {}, loadout: { pommel: 'pommel_disc' } },
    longsword: { label: 'Longsword', era: 'medieval', params: { length: 0.92, width: 0.05, grip: 0.23, guard: 0.12, section: 1, taper: 0.5, tip: 1 }, loadout: { pommel: 'pommel_pear' } },
    greatsword: { label: 'Two-handed greatsword', era: 'medieval', params: { length: 1.14, width: 0.056, grip: 0.33, guard: 0.165, section: 0, fuller: 0.35, taper: 0.66, guardStyle: 3, rings: 1 }, mats: { grip: mat('leather', '#33221a') }, loadout: { pommel: 'pommel_pear' } },
    viking: { label: 'Early medieval sword', era: 'medieval', params: { length: 0.77, width: 0.056, taper: 0.74, grip: 0.09, guard: 0.05, guardStyle: 4, fuller: 0.86 }, mats: { blade: mat('damascus'), fittings: mat('bronze'), grip: mat('horn') }, loadout: { pommel: 'pommel_lobed' } },
    gladius: { label: 'Legionary short sword', era: 'ancient', params: { length: 0.5, width: 0.058, grip: 0.085, guard: 0.034, guardStyle: 4, section: 1, tip: 2, taper: 0.9 }, mats: { fittings: mat('beech', '#7a4a28'), grip: mat('bone') }, loadout: { pommel: { type: 'pommel_ball', mats: { metal: mat('beech', '#7a4a28') } } } },
    rapier: { label: 'Rapier', era: 'gunpowder', params: { length: 1.04, width: 0.021, grip: 0.09, guard: 0.1, taper: 0.5, section: 1, tip: 1, rings: 2 }, mats: { grip: mat('wire') }, fixed: ['width', 'section', 'rings'], loadout: { pommel: 'pommel_pear' } },
  },
  build(c) {
    const { g, p } = c, w = 0.026, d = 0.031, b = gripBottom(p), L = p.length, W = p.width, thin = W < 0.03;
    const sec = (['fuller', 'diamond', 'hex', 'lens'] as Section[])[p.section];
    blade(g, { y: GUARD_Y - 0.004, length: L, width: W, thick: thin ? 0.0068 : 0.0058, section: sec, fullerTo: p.fuller, profile: p.tip === 2 ? leaf(p.taper) : straight(p.taper, p.tip === 1 ? 0.8 : 0.9, p.tip === 1 ? 1.15 : 1.9), distal: 0.55 });
    crossguard(g, GUARD_Y, p.guard, p.guardStyle);
    hilt(g, GUARD_Y - 0.008, b, w, d, { pattern: 'spiral', size: thin ? 0.0022 : 0.0065, swell: p.grip > 0.16 ? 0.12 : 0.06 });
    g.use('fittings', { grain: 'z' }); g.loft([{ t: b - 0.001, w: w * 1.02, h: d * 1.02 }, { t: b + 0.007, w: w * 1.04, h: d * 1.04 }], { axis: 'y', round: 0.001, linear: true });
    if (p.rings === 1) g.at({ y: GUARD_Y, z: 0 }, () => g.both(() => g.sweep(spline([v3(0.006, 0, -0.03), v3(0.032, 0.002, -0.024), v3(0.042, 0.003, 0), v3(0.032, 0.002, 0.024), v3(0.006, 0, 0.03)], g.low ? 8 : 18), 0.0036)));
    if (p.rings === 2) {
      const rod = (pts: [number, number, number][], r = 0.0028) => g.use('fittings').sweep(spline(pts.map(q => v3(...q)), g.low ? 8 : 22), r);
      const y = GUARD_Y;
      g.both(s => { rod([[0.004, y, 0.022], [0.03, y + 0.014, 0.018], [0.038, y + 0.02, 0], [0.03, y + 0.014, -0.018], [0.004, y, -0.022]]); rod([[0.004, y + 0.03, 0.016], [0.024, y + 0.036, 0.01], [0.028, y + 0.038, 0], [0.024, y + 0.036, -0.01], [0.004, y + 0.03, -0.016]], 0.0024); if (s > 0) rod([[0.004, y, 0.05], [0.035, y + 0.004, 0.036], [0.037, y + 0.018, 0.006]]); });
      for (const z of [0.018, -0.018]) rod([[0, y, z], [0, y + 0.02, z * 1.25], [0, y + 0.033, z * 0.9]]);
      rod([[0, y, 0.05], [0, y - 0.02, 0.066], [0, y - 0.06, 0.062], [0, b + 0.012, 0.034], [0, b + 0.002, 0.014]], 0.0032);
    }
    finish(c, [0, GUARD_Y + L, 0], w, d);
  },
});

weapon({
  id: 'sabre', label: 'Curved sword', family: 'Swords', hold: 'one', socket: 'hand_r_socket', carry: ['hip_l_socket', 'back_socket'], tags: 'katana samurai pirate cutlass cavalry falchion scimitar ninja',
  params: [...common, slider('curve', 'Curvature', 0, 0.16, 0.05, 'mm'), slider('belly', 'Belly near the point', 0, 0.8, 0.1), choice('hiltStyle', 'Hilt', ['Disc guard', 'Knuckle bow', 'Bowl guard', 'Crossbar'])],
  slots,
  styles: {
    katana: { label: 'Katana', era: 'medieval', params: { length: 0.71, width: 0.031, taper: 0.74, grip: 0.255, curve: 0.036, belly: 0, hiltStyle: 0 }, mats: { fittings: mat('iron'), grip: mat('cord', '#23212a') }, fixed: ['hiltStyle', 'belly'], loadout: { pommel: 'pommel_cap' } },
    cavalry: { label: 'Cavalry sabre', era: 'frontier', params: { length: 0.84, width: 0.032, taper: 0.7, grip: 0.105, curve: 0.085, hiltStyle: 1 }, mats: { fittings: mat('brass'), grip: mat('leather', '#1f1a18') }, fixed: ['hiltStyle'], loadout: { pommel: { type: 'pommel_cap', mats: { metal: mat('brass') } } } },
    cutlass: { label: 'Boarding cutlass', era: 'gunpowder', params: { length: 0.66, width: 0.041, taper: 0.85, grip: 0.1, curve: 0.03, hiltStyle: 2 }, mats: { fittings: mat('iron'), blade: mat('satin'), grip: mat('walnut') }, fixed: ['hiltStyle'], loadout: { pommel: { type: 'pommel_cap', mats: { metal: mat('iron') } } } },
    falchion: { label: 'Falchion', era: 'medieval', params: { length: 0.7, width: 0.048, taper: 1, grip: 0.1, curve: 0.012, belly: 0.5, hiltStyle: 3 }, loadout: { pommel: 'pommel_disc' } },
    shamshir: { label: 'Eastern sabre', era: 'medieval', params: { length: 0.8, width: 0.034, taper: 0.66, grip: 0.1, curve: 0.15, hiltStyle: 3 }, mats: { blade: mat('damascus'), fittings: mat('gold'), grip: mat('ebony') }, loadout: { pommel: { type: 'pommel_cap', mats: { metal: mat('gold') } } } },
  },
  build(c) {
    const { g, p, style } = c, b = gripBottom(p), L = p.length, w = 0.0255, d = p.hiltStyle === 0 ? 0.034 : 0.032, disc = p.hiltStyle === 0, y = GUARD_Y;
    // the back stays convex: the centre line falls away from the edge
    const tip = 0.94, curve = (t: number) => (disc ? 0.004 : 0) - p.curve * t * t;
    const prof = (t: number) => { const w0 = 1 - (1 - p.taper) * Math.min(1, t / tip) + p.belly * Math.exp(-(((t - 0.8) / 0.17) ** 2)); return t < tip ? w0 : w0 * Math.max(0, 1 - ((t - tip) / (1 - tip)) ** 1.7); };
    // the point sits on the back, so the edge sweeps up to it
    const shift = (t: number) => (t < tip - 0.02 ? 0 : -(1 - prof(t) / prof(tip - 0.02)) * p.width * prof(tip - 0.02) * 0.42);
    const n = g.low ? 9 : 26, stops = Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return u < 0.55 ? u / 0.55 * (tip - 0.02) : tip - 0.02 + (1 - (1 - (u - 0.55) / 0.45) ** 1.6) * (1.02 - tip); });
    blade(g, { y: y - 0.004, length: L, width: p.width, thick: disc ? 0.0072 : 0.0062, section: disc ? 'single' : p.hiltStyle === 3 && style === 'falchion' ? 'hex' : 'singleFuller', fullerTo: 0.82, profile: prof, curve: t => curve(t) + shift(t), stops, distal: 0.62 });
    if (disc) {
      g.use('fittings', { grain: 'z' }).at({ z: 0.002 }, () => { const n = g.low ? 10 : 36, R = (a: number) => 0.0385 * (1 + 0.03 * Math.cos(a * 4)); const ring = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [Math.cos(a) * R(a), Math.sin(a) * R(a) * 0.96] as [number, number]; });
        g.at({ y, rz: 90 }, () => g.plate(ring, 0.0055, { bevel: 0.0016, round: true, holes: g.low ? [] : [-1, 1].map(s => [[s * 0.022 - 0.0045, -0.007, 0.004], [s * 0.022 + 0.0045, -0.007, 0.004], [s * 0.022 + 0.0045, 0.007, 0.004], [s * 0.022 - 0.0045, 0.007, 0.004]]) })); });
      g.use('fittings').loft([{ t: y + 0.002, w: 0.018, h: 0.034, e: 3 }, { t: y + 0.018, w: 0.0135, h: 0.032, e: 3 }], { axis: 'y', linear: true, round: 0.001 });
      g.loft([{ t: y - 0.014, w: w * 1.05, h: d * 1.05 }, { t: y - 0.002, w: w * 1.1, h: d * 1.08 }], { axis: 'y', linear: true, round: 0.001 });
      hilt(g, y - 0.012, b, w, d, { pattern: 'cord', size: 0.021, swell: 0.03 });
    } else {
      hilt(g, y - 0.006, b, w, d, { pattern: 'spiral', size: 0.007, swell: 0.1 });
      if (p.hiltStyle === 3) crossguard(g, y, 0.078, style === 'shamshir' ? 0 : 1);
      else {
        const bowl = p.hiltStyle === 2; g.use('fittings', { grain: 'z' });
        const path = [v3(0, y + 0.001, -0.046), v3(0, y, 0), v3(0, y - 0.001, 0.036), v3(0, y - 0.018, 0.062), v3(0, y - 0.055, 0.066), v3(0, b + 0.018, 0.05), v3(0, b + 0.001, 0.02), v3(0, b - 0.003, 0)];
        g.limb(spline(path, g.low ? 12 : 36), t => { const m = Math.exp(-(((t - 0.42) / 0.2) ** 2)); return { w: 0.0115 + (bowl ? 0.075 : 0.012) * m, h: 0.0042 - (bowl ? 0.0018 * m : 0), e: bowl ? 2.6 : 3 }; }, { normal: v3(1, 0, 0).cross(v3(0, 0, 1)), seg: g.low ? 8 : 16 });
        g.sphere(0, y + 0.001, -0.049, 0.0085);
        g.loft([{ t: y - 0.006, w: 0.03, h: 0.04, e: 2.6 }, { t: y + 0.006, w: 0.021, h: 0.036, e: 2.6 }], { axis: 'y', linear: true, round: 0.0015 });
        if (!bowl) g.right(() => { for (const k of [0.6, 1]) g.sweep(spline([v3(0.002, y, -0.012), v3(0.03 * k, y - 0.004, 0.02), v3(0.036 * k, y - 0.024, 0.046), v3(0.016 * k, y - 0.05, 0.063), v3(0.002, y - 0.062, 0.065)], g.low ? 6 : 18), 0.0026); });
      }
    }
    finish(c, [0, y + L, curve(1) + shift(1)], w, d);
  },
});
