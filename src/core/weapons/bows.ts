/**
 * Bows. Held in the left hand: limbs along +-Y, the arrow leaves towards +Z, the string is on the archer's side (-Z).
 * The string is its own node, so a game can bend it.
 */
import { mat } from '../materials';
import { spline, v3, type P2 } from '../mesh';
import { choice, slider, weapon } from '../registry';
import type { BuildCtx } from '../types';
import type { Vector3 } from 'three';

const sl = { limbs: { label: 'Limbs', mat: mat('yew') }, grip: { label: 'Grip', mat: mat('leather') }, tips: { label: 'Tips and bindings', mat: mat('horn') }, string: { label: 'String', mat: mat('cord', '#cfc4a4') } };
/** string between two points, with a bound section where the arrow sits */
function bowString(c: BuildCtx, a: Vector3, b: Vector3, r = 0.0014) {
  const z = a.z; c.part('string', [0, 0, z], s => { s.use('string', { pattern: 'spiral', size: 0.002, grain: 'y' }).sweep([v3(0, a.y, 0), v3(0, 0.05, 0), v3(0, -0.05, 0), v3(0, b.y, 0)], r, { seg: 6 }); s.use('tips', { pattern: 'spiral', size: 0.0016, grain: 'y' }).rod(-0.05, 0.05, r * 1.7, r * 1.7, { axis: 'y', seg: 8 }); }, [{ action: 'draw', type: 'stretch', axis: [0, 0, -1], amount: +(0.68 + z).toFixed(4) }]); // to a full draw length of 68 cm in front of the grip
}
const common = (c: BuildCtx, string: number, rest: number, y = 0.052, side = 0.018) => {
  c.mount({ id: 'nock', label: 'Arrow', kind: 'nock', pos: [rest, y, string], host: { draw: -string } });
  c.mount({ id: 'quiver', label: 'Bow quiver', kind: 'bow_quiver', pos: [-side, 0, 0], host: {} });
  c.anchor('string_nock', [0, y, string]); c.anchor('arrow_rest', [rest, y, 0.0]);
};

weapon({
  id: 'bow', label: 'Traditional bow', family: 'Bows', hold: 'bow', socket: 'hand_l_socket', carry: ['back_socket', 'back_l_socket'], tags: 'medieval ranger archer hunter longbow recurve horse elf',
  params: [slider('height', 'Strung height', 0.95, 1.9, 1.5, 'mm'), slider('brace', 'String distance', 0.13, 0.2, 0.17, 'mm'), slider('recurve', 'Recurved tips', 0, 1, 0), slider('width', 'Limb width', 0.022, 0.05, 0.034, 'mm'), slider('thick', 'Limb thickness', 0.6, 1.4, 1, 'x'), choice('handle', 'Handle', ['Leather wrap', 'Shaped riser', 'Bare']), slider('siyah', 'Stiff ears', 0, 1, 0)],
  slots: sl,
  styles: {
    longbow: { label: 'Yew longbow', era: 'medieval', params: { height: 1.78, brace: 0.165, width: 0.033, thick: 1.15, handle: 2 }, loadout: { nock: 'arrow' } },
    hunting: { label: 'Hunting bow', era: 'medieval', params: { height: 1.36, recurve: 0.3, width: 0.038, thick: 0.85 }, mats: { limbs: mat('ash', '#7d5a39') }, loadout: { nock: 'arrow' } },
    horsebow: { label: 'Composite horse bow', era: 'medieval', params: { height: 1.12, recurve: 0.75, siyah: 1, width: 0.036, thick: 0.95, brace: 0.17 }, mats: { limbs: mat('horn', '#4a3322'), grip: mat('leather', '#6b2f22'), tips: mat('bone') }, fixed: ['siyah'], loadout: { nock: 'arrow' } },
    fieldrecurve: { label: 'Wooden field recurve', era: 'coldwar', params: { height: 1.5, recurve: 0.9, width: 0.042, thick: 0.6, handle: 1, brace: 0.185 }, mats: { limbs: mat('beech', '#a06a3c'), grip: mat('walnut'), tips: mat('ebony') }, fixed: ['handle'], loadout: { nock: 'arrow' } },
  },
  build(c) {
    const { g, p, mount } = c, H = p.height / 2, B = p.brace, rc = p.recurve, riser = p.handle === 1;
    // half of the bow's centre line; the tip comes back to the string and, when recurved, sweeps forward again
    const line = (s: number) => {
      const pts: Vector3[] = [v3(0, 0, 0), v3(0, s * H * 0.16, riser ? 0.002 : -B * 0.025)];
      if (rc > 0.05) {
        const a = p.siyah > 0.5 ? 0.62 : 0.72;
        pts.push(v3(0, s * H * 0.38, -B * 0.2), v3(0, s * H * a, -B * (0.8 + 0.22 * rc)), v3(0, s * H * (a + 0.14), -B * (1 + 0.1 * rc)), v3(0, s * H, -B + 0.075 * rc));
      } else pts.push(v3(0, s * H * 0.35, -B * 0.13), v3(0, s * H * 0.62, -B * 0.42), v3(0, s * H * 0.84, -B * 0.75), v3(0, s * H, -B + 0.002));
      return spline(pts, g.low ? 9 : 30);
    };
    const full = [...line(-1).reverse(), ...line(1).slice(1)], T = 0.021 * p.thick, W = p.width;
    g.use('limbs', { grain: 'y' }).limb(full, t => { const u = Math.abs(t * 2 - 1), flat = rc > 0.05 || p.thick < 0.9; const mid = Math.max(0, 1 - u / 0.14); return { w: (flat ? W * (1 - 0.62 * Math.max(0, u - 0.45) / 0.55) : W * (1 - 0.6 * u ** 1.5)) * (1 - 0.2 * mid) , h: T * (1 - (flat ? 0.55 : 0.52) * u ** 0.8) * (1 + 0.3 * mid ** 0.5 * (p.handle === 2 ? 0.6 : 1)), e: flat ? 3.6 : 2.3 }; }, { normal: v3(0, 0, 1) });
    if (riser) {
      // carved handle section with an arrow shelf on the left
      g.use('grip', { grain: 'y' }).loft([{ t: -0.21, w: W * 0.95, h: 0.014, o: 0.008, e: 3 }, { t: -0.13, w: 0.038, h: 0.034, o: 0.008, e: 3 }, { t: -0.06, w: 0.034, h: 0.052, o: -0.002, e: 2.6 }, { t: -0.015, w: 0.03, h: 0.046, o: -0.003, e: 2.4 }, { t: 0.025, w: 0.031, h: 0.048, o: 0, e: 2.5 }, { t: 0.05, w: 0.036, h: 0.06, o: 0.004, e: 2.8 }, { t: 0.056, w: 0.022, h: 0.054, o: 0.004, x: -0.008, e: 3 }, { t: 0.12, w: 0.023, h: 0.05, o: 0.008, x: -0.007, e: 3 }, { t: 0.165, w: 0.036, h: 0.03, o: 0.009, e: 3 }, { t: 0.22, w: W * 0.95, h: 0.013, o: 0.008, e: 3 }], { axis: 'y', steps: 4 });
    } else if (p.handle === 0) g.use('grip', { pattern: 'spiral', size: 0.009, grain: 'y' }).loft([{ t: -0.062, w: 0.03, h: 0.031, e: 2.6 }, { t: -0.03, w: 0.031, h: 0.035, e: 2.5 }, { t: 0.02, w: 0.031, h: 0.036, e: 2.5 }, { t: 0.058, w: 0.029, h: 0.03, e: 2.6 }], { axis: 'y', round: 0.0015, steps: 3 });
    for (const s of [-1, 1]) {
      const l = line(s), e = l[l.length - 1], d = l[l.length - 2], dir = e.clone().sub(d).normalize(), tip = e.clone().addScaledVector(dir, 0.014);
      g.use('tips', { grain: 'y' }).limb([e.clone().addScaledVector(dir, -0.028), e.clone().addScaledVector(dir, -0.012), e, tip], t => ({ w: 0.0155 - 0.007 * t, h: 0.0135 - 0.006 * t, e: 2.4 }), { normal: v3(0, 0, 1), seg: 10 });
      if (p.siyah > 0.5) { const q = l[Math.floor(l.length * 0.72)], q1 = l[Math.min(l.length - 1, Math.floor(l.length * 0.72) + 3)]; g.use('grip', { pattern: 'spiral', size: 0.002, grain: 'y' }).limb([q, q1], () => ({ w: W * 0.74, h: T * 0.75, e: 3 }), { normal: v3(0, 0, 1) }); }
    }
    // a recurved bow's string lies on the limb before the tip, which hides nicely inside the binding
    const hi = line(1), end = hi[hi.length - 1], back = Math.min(...hi.map(q => q.z)) - (rc > 0.05 ? 0.006 : 0), sy = rc > 0.05 ? hi.reduce((a, q) => (q.z < a.z ? q : a)).y : end.y - 0.004;
    bowString(c, v3(0, sy, back), v3(0, -sy, back));
    if (rc > 0.05) for (const s of [-1, 1]) g.use('string').sweep([v3(0, s * sy, back), v3(0, s * (end.y - 0.004), end.z - 0.008)], 0.0014, { seg: 6 });
    common(c, back, riser ? 0.009 : 0.024, riser ? 0.066 : 0.052);
    if (riser) { mount({ id: 'stabiliser', label: 'Stabiliser', kind: 'bow_stab', pos: [0, -0.09, 0.022] }); mount({ id: 'sight', label: 'Bow sight', kind: 'bow_sight', pos: [-0.0185, 0.1, 0.01] }); }
  },
});

weapon({
  id: 'bow_modern', label: 'Modern bow', family: 'Bows', hold: 'bow', socket: 'hand_l_socket', carry: ['back_socket', 'back_l_socket'], tags: 'compound recurve hunter archer survivor target olympic',
  params: [choice('type', 'Type', ['Compound', 'Take-down recurve']), slider('height', 'Height', 0.75, 1.8, 0.86, 'mm'), slider('brace', 'String distance', 0.15, 0.22, 0.175, 'mm'), slider('riser', 'Riser length', 0.36, 0.64, 0.5, 'mm'), slider('cams', 'Cam size', 0.7, 1.4, 1, 'x'), slider('width', 'Limb width', 0.03, 0.05, 0.04, 'mm')],
  slots: { riser: { label: 'Riser', mat: mat('anodised') }, limbs: { label: 'Limbs', mat: mat('carbon') }, grip: { label: 'Grip', mat: mat('polymer', '#17181a') }, cams: { label: 'Cams and bolts', mat: mat('anodised', '#3a3d41') }, tips: { label: 'Serving', mat: mat('cord', '#8c1f1f') }, string: { label: 'String', mat: mat('cord', '#2a2a2c') } },
  styles: {
    compound: { label: 'Hunting compound bow', era: 'modern', mats: { riser: mat('camo') }, fixed: ['type', 'height'], loadout: { sight: 'bow_sight', stabiliser: { type: 'stabiliser', params: { length: 0.18 } }, rest: 'arrow_rest', quiver: 'bow_quiver', nock: { type: 'arrow', params: { fletch: 1, head: 1, length: 0.7 }, mats: { shaft: mat('carbon'), fletching: mat('polymer', '#d8571f') } } } },
    target: { label: 'Target recurve', era: 'modern', params: { type: 1, height: 1.68, riser: 0.62 }, mats: { riser: mat('anodised', '#8c1d22'), limbs: mat('paint', '#dcdcd8') }, fixed: ['type'], loadout: { sight: 'bow_sight', stabiliser: { type: 'stabiliser', params: { length: 0.7 } }, nock: { type: 'arrow', params: { fletch: 1, head: 2 }, mats: { shaft: mat('carbon'), fletching: mat('polymer', '#e0c020') } } } },
    survival: { label: 'Take-down hunting bow', era: 'modern', params: { type: 1, height: 1.42, riser: 0.46 }, mats: { riser: mat('beech', '#6d4426'), grip: mat('walnut') }, fixed: ['type'], loadout: { quiver: 'bow_quiver', nock: 'arrow' } },
  },
  build(c) {
    const { g, p, mount } = c, comp = p.type === 0, H = Math.max(p.height, p.riser + 0.24) / 2, R = p.riser / 2, B = p.brace, W = p.width;
    // riser: two arms with windows, cut away on the left where the arrow passes
    const back = 0.02, arm = (s: number): P2[] => [[-0.012, s * 0.05], [0.024, s * 0.05, 0.004], [back + 0.03, s * R * 0.45, 0.03], [back + 0.026, s * R * 0.8, 0.02], [back + 0.006, s * R, 0.004], [-0.014 - (comp ? 0.012 : 0), s * R * 0.985, 0.004], [0.004, s * R * 0.7, 0.03], [0.0, s * R * 0.42, 0.03]];
    for (const s of [-1, 1]) { const o = arm(s), h = (a: number, b: number, z0: number, z1: number): P2[] => [[z0, s * a, 0.004], [z1, s * a, 0.004], [z1 + 0.002, s * b, 0.004], [z0 + 0.004, s * b, 0.004]]; g.use('riser', { grain: 'y' }).at({ x: s > 0 ? -0.009 : 0 }, () => g.plate(o, s > 0 ? 0.015 : 0.022, { bevel: 0.0022, holes: g.low || R < 0.2 ? [] : [h(R * 0.36, R * 0.58, 0.012, 0.034), h(R * 0.66, R * 0.84, 0.014, 0.034)] })); }
    g.use('riser').loft([{ t: -0.075, w: 0.02, h: 0.04, o: 0.008, e: 3.4 }, { t: 0.052, w: 0.022, h: 0.042, o: 0.008, e: 3.4 }], { axis: 'y', linear: true }); g.box(0.004, 0.052, 0.008, 0.024, 0.008, 0.038, 0.002);
    g.use('grip', { pattern: 'stipple', size: 0.0015, grain: 'y' }).loft([{ t: -0.066, w: 0.026, h: 0.034, o: -0.004, e: 2.8 }, { t: -0.03, w: 0.028, h: 0.043, o: -0.004, e: 2.6 }, { t: 0.01, w: 0.027, h: 0.043, o: -0.001, e: 2.6 }, { t: 0.044, w: 0.026, h: 0.038, o: 0.003, e: 2.8 }], { axis: 'y', round: 0.002 });
    const rc = 0.035 * (0.021 / 0.034) * p.cams + 0.006, tipZ = comp ? -B + rc * 1.05 : -B + 0.05, ends: Vector3[] = [];
    for (const s of [-1, 1]) {
      const pts = comp ? [v3(0, s * (R - 0.055), 0.028), v3(0, s * (R + 0.02), 0.022), v3(0, s * (R + (H - R) * 0.6), -0.02), v3(0, s * H, tipZ)] : [v3(0, s * (R - 0.05), 0.02), v3(0, s * (R + 0.04), 0.008), v3(0, s * (R + (H - R) * 0.55), -B * 0.5), v3(0, s * (R + (H - R) * 0.85), -B * 1.0), v3(0, s * H, tipZ)], path = spline(pts, g.low ? 7 : 22), end = path[path.length - 1]; ends.push(end);
      if (comp) for (const x of [-1, 1]) g.use('limbs', { grain: 'y' }).at({ x: x * W * 0.32 }, () => g.limb(path, t => ({ w: W * 0.34, h: 0.0095 - 0.003 * t, e: 6 }), { normal: v3(0, 0, 1), seg: 8 })); else g.use('limbs', { grain: 'y' }).limb(path, t => ({ w: W * (1 - 0.6 * Math.max(0, t - 0.35) / 0.65), h: 0.0085 - 0.0035 * t, e: 5 }), { normal: v3(0, 0, 1), seg: 10 });
      g.use('riser').box(0, s * (R - 0.028), 0.017, W * 1.04, 0.05, 0.011, 0.002); g.use('cams').at({ y: s * (R - 0.032), z: comp ? 0.036 : 0.028 }, () => { g.rod(-0.01, 0.006, 0.0085); g.rod(0.005, 0.009, 0.0055); });
      if (comp) { const cam = rc; g.at({ y: end.y, z: end.z }, () => { for (const x of [-0.004, 0.004]) g.at({ x }, () => g.use('cams').lathe([[cam * 0.62, -0.0017], [cam, -0.0017], [cam * 1.05, -0.0011], [cam * 1.05, 0.0011], [cam, 0.0017], [cam * 0.62, 0.0017]], { axis: 'x', ring: true })); g.lathe([[cam * 0.6, -0.0042], [cam * 0.98, -0.0042], [cam * 0.98, 0.0042], [cam * 0.6, 0.0042]], { axis: 'x', ring: true }); for (let i = 0; i < 3; i++) g.at({ rx: i * 120 + 20 }, () => g.box(0, cam * 0.36, 0, 0.0072, cam * 0.68, 0.0062, 0.001)); g.at({ ry: 90 }, () => { g.rod(-W * 0.55, W * 0.55, 0.0042); g.rod(-0.006, 0.006, 0.0085); }); }); }
      else g.use('tips', { pattern: 'spiral', size: 0.002, grain: 'y' }).limb([path[path.length - 2], end], () => ({ w: W * 0.42, h: 0.0066, e: 4 }), { normal: v3(0, 0, 1), seg: 8 });
    }
    const sy = comp ? H - 0.002 : H - 0.055, z = comp ? tipZ - rc * 1.02 : -B - 0.002; bowString(c, v3(0, sy, z), v3(0, -sy, z), comp ? 0.0016 : 0.0014);
    if (comp) for (const x of [-0.0075, 0.0075]) g.use('string').sweep([v3(x, -ends[1].y - 0.01, tipZ + rc * 0.7 * Math.sign(x)), v3(x * 2, 0, tipZ + rc * 0.8), v3(x, ends[1].y + 0.01, tipZ - rc * 0.55 * Math.sign(x))], 0.0013, { seg: 6 }); else for (const s of [-1, 1]) g.use('string').sweep([v3(0, s * sy, z), v3(0, s * (H - 0.006), tipZ - 0.006)], 0.0014, { seg: 6 });
    common(c, z, 0.0085, 0.066, 0.0125); mount({ id: 'stabiliser', label: 'Stabiliser', kind: 'bow_stab', pos: [0, -R * 0.43, back + 0.026] }); mount({ id: 'sight', label: 'Bow sight', kind: 'bow_sight', pos: [-0.0135, R * 0.5, 0.022] }); mount({ id: 'rest', label: 'Arrow rest', kind: 'bow_rest', pos: [0.0085, 0.066, -0.002] });
  },
});
