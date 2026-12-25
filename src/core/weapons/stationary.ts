/** Guns that stand on the ground: cannons, mortars, field guns, heavy machine guns, turrets. Frames and markers: emplacement.ts. Shape and look only. */
import { bar, beam, handwheel, leg, seat, shell, spadeGrips, spokeWheel, truckWheel, tyreWheel } from '../emplacement';
import { rail, RAIL_H } from '../gunkit';
import { mat } from '../materials';
import { type Builder, type P2, spline, v3 } from '../mesh';
import { elevates, kicks, rolls, slides, traverses, turns } from '../motion';
import { choice, slider, weapon } from '../registry';
import type { Inside, MountDef, Vec } from '../types';

const PLACED = { family: 'Stationary', hold: 'placed', socket: 'ground', carry: [] as never[], coarse: 3 } as const, D = Math.PI / 180;
const stack = (x: number, z: number, r: number, len = r * 5): MountDef => ({ id: 'ground_side', label: 'Ground beside it', kind: 'stack', pos: [x, 0, z], host: { r, len } });
const front = (z: number, r: number): MountDef => ({ id: 'ground_front', label: 'Ground in front', kind: 'front', pos: [0, 0, z], host: { r } });

// ---------------------------------------------------------------- muzzle-loading cannon
type Ring = [number, number][];
/** outline of a cast tube, trunnions at z = 0; c = bore diameter, zb and zm = breech and muzzle */
function tube(kind: number, c: number, zb: number, zm: number): Ring {
  const L = zm - zb, at = (t: number) => zb + L * t, bore: Ring = [[0.52 * c, zm], [0.5 * c, zm - 0.03 * c], [0.5 * c, zm - Math.min(3 * c, L * 0.4)], [0, zm - Math.min(3 * c, L * 0.4)]];
  const knob: Ring = [[0, zb - 1.25 * c], [0.24 * c, zb - 1.21 * c], [0.36 * c, zb - 1.0 * c], [0.27 * c, zb - 0.79 * c], [0.17 * c, zb - 0.67 * c], [0.2 * c, zb - 0.5 * c]];
  const band = (t: number, r: number, w = 0.1): Ring => [[r, at(t) - w * c], [r + 0.07 * c, at(t) - w * c * 0.7], [r + 0.07 * c, at(t) + w * c * 0.7], [r, at(t) + w * c]];
  if (kind === 1) return [...knob, [0.62 * c, zb - 0.32 * c], [1.02 * c, zb - 0.1 * c], [1.24 * c, zb + 0.35 * c], [1.3 * c, at(0.2)], [1.24 * c, at(0.34)], [1.02 * c, at(0.5)], [0.86 * c, at(0.68)], [0.78 * c, at(0.86)], [0.78 * c, zm - 0.3 * c], [0.86 * c, zm - 0.12 * c], [0.84 * c, zm], ...bore];
  if (kind === 2) { const out: Ring = [[0, zb], [0.72 * c, zb], [0.72 * c, at(0.3)], [0.95 * c, at(0.32)]], n = 7; for (let i = 0; i < n; i++) out.push(...band(0.38 + i * 0.088, 0.95 * c, 0.09)); return [...out, [0.95 * c, zm - 0.12 * c], [1.04 * c, zm - 0.1 * c], [1.04 * c, zm], ...bore]; }
  return [...knob, [0.74 * c, zb - 0.24 * c], [1.16 * c, zb - 0.04 * c], [1.27 * c, zb], [1.27 * c, zb + 0.16 * c], [1.18 * c, zb + 0.22 * c], [1.14 * c, at(0.24)], ...band(0.27, 1.08 * c), [1.02 * c, at(0.5)], ...band(0.53, 0.96 * c), [0.78 * c, zm - 0.95 * c], [0.76 * c, zm - 0.62 * c], [0.84 * c, zm - 0.58 * c], [0.76 * c, zm - 0.52 * c], [0.86 * c, zm - 0.24 * c], [0.98 * c, zm - 0.1 * c], [0.9 * c, zm], ...bore];
}
weapon({
  ...PLACED, id: 'cannon', label: 'Muzzle-loading cannon', tags: 'pirate ship fortress siege artillery bronze iron age of sail civil war bombard carronade falconet slide pivot broadside chaser gun port',
  params: [slider('length', 'Tube length', 0.7, 2.6, 1.55, 'mm'), slider('bore', 'Bore', 0.035, 0.17, 0.095, 'mm'), choice('tube', 'Tube', ['Ringed', 'Smooth bottle', 'Hooped']), choice('carriage', 'Carriage', ['Field carriage', "Ship's carriage", 'Timber bed', 'Swivel post', 'Turning slide', 'On a rail']), slider('wheel', 'Wheel radius', 0.45, 0.78, 0.68, 'mm'), slider('aim', 'Looks up by', -4, 14, 3, '°', 0.5), choice('dolphins', 'Lifting handles', ['No', 'Yes']), choice('badge', 'Ornament', ['No', 'Skull and bones'])],
  slots: { tube: { label: 'Tube', mat: mat('bronze', '#94703c') }, wood: { label: 'Carriage', mat: mat('beech', '#6b4a2e') }, iron: { label: 'Fittings', mat: mat('iron') }, dark: { label: 'Inside', mat: mat('dark') } },
  styles: {
    field: { label: 'Bronze field cannon', era: 'gunpowder', params: { dolphins: 1 }, loadout: { tools: 'cannon_rammer' } },
    naval: { label: "Ship's cannon", era: 'gunpowder', params: { carriage: 1, length: 2.1, bore: 0.12, aim: 1 }, mats: { tube: mat('iron', '#2c2b2a'), wood: mat('paint', '#7a2f24') } },
    carronade: { label: 'Carronade', era: 'gunpowder', params: { carriage: 1, length: 1.1, bore: 0.14, aim: 1, tube: 1 }, mats: { tube: mat('iron', '#2f2d2b'), wood: mat('walnut') } },
    rifled: { label: 'Iron field gun', era: 'frontier', params: { tube: 1, length: 1.8, bore: 0.076, wheel: 0.72 }, mats: { tube: mat('castmetal', '#2e3032'), wood: mat('paint', '#5b6147') }, loadout: { tools: 'bucket' } },
    bombard: { label: 'Bombard', era: 'medieval', params: { tube: 2, carriage: 2, length: 1.9, bore: 0.17, aim: 4 }, mats: { tube: mat('forged', '#57524c'), wood: mat('oldwood') } },
    swivel: { label: 'Swivel gun', era: 'gunpowder', params: { carriage: 3, length: 0.8, bore: 0.04, aim: 2 }, mats: { wood: mat('oldwood') } },
    // `pivot` has the measurements of BadShipyard's own deck cannon (CannonFeature.cs), so it can stand in for it
    pivot: { label: 'Deck cannon on a slide', era: 'gunpowder', params: { carriage: 4, length: 1.35, bore: 0.1, aim: 0 }, mats: { tube: mat('iron', '#2c2b2a'), wood: mat('paint', '#6d2a22') } },
    slidecarronade: { label: 'Carronade on a slide', era: 'gunpowder', params: { carriage: 4, length: 1.15, bore: 0.15, aim: 0, tube: 1 }, mats: { tube: mat('iron', '#2f2d2b'), wood: mat('walnut') } },
    chaser: { label: 'Long chase gun', era: 'gunpowder', params: { carriage: 1, length: 2.6, bore: 0.1, aim: 1, dolphins: 1 }, mats: { wood: mat('paint', '#3d3527') } },
    pirate: { label: 'Pirate cannon', era: 'gunpowder', params: { carriage: 1, length: 1.7, bore: 0.115, aim: 2, badge: 1 }, mats: { tube: mat('castmetal', '#26282a'), wood: mat('oldwood', '#4d3c2b') }, loadout: { ropes: 'gun_tackle' } },
    rail: { label: 'Swivel gun for a rail', era: 'gunpowder', params: { carriage: 5, length: 0.8, bore: 0.042, aim: 2 }, mats: { wood: mat('oldwood') } },
  },
  build({ g, p, part, mount, anchor }) {
    const c = p.bore, L = p.length, slide = p.carriage === 4, zb = (slide ? -0.407 : -0.42) * L, zm = zb + L, kind = p.tube, post = p.carriage === 3 || p.carriage === 5, belly = 1.3 * c, seg = g.low ? 14 : g.detail === 'high' ? 44 : 32;
    const cheek = belly + 0.012, th = post ? 0.02 : 0.045 + c * 0.25, a = p.aim * D, out = cheek + th;
    /** height of the trunnions */ const yT = [p.wheel + 0.13 + c * 0.6, 0.42 + c * 1.6, 0.17 + c * 1.45, 1.12, 1, 0.3][p.carriage], under = (z: number) => yT + Math.sin(a) * z - 1.2 * c / Math.cos(a);
    const gun = (on: Pick<Inside, 'part'>, y: number) => on.part('elevate', [0, y, 0], (b, i) => {
      b.use('tube', { grain: 'z' }).lathe(tube(kind, c, zb, zm), { seg }); b.rod(-out - 0.004, out + 0.004, c * 0.46, c * 0.46, { axis: 'x', seg: b.low ? 8 : 20 });
      b.use('dark').at({ z: zm - Math.min(3 * c, L * 0.4) + 0.002 }, () => b.rod(0, 0.002, c * 0.498, c * 0.498, { seg }));
      const back = kind === 2 ? 0.72 : 1.17; b.use('tube').box(0, back * c, zb + 0.55 * c, c * 0.42, c * 0.2, c * 0.42, c * 0.05); b.use('dark').at({ z: zb + 0.55 * c }, () => b.rod(back * c + c * 0.09, back * c + c * 0.115, c * 0.07, c * 0.07, { axis: 'y', seg: 8 }));
      if (p.badge) b.use('tube').at({ y: 0.9 * c, z: zb + 0.62 * L, rx: 2 }, () => { // lies on top of the tube, chin towards the gunner
        const q = c * 0.42; b.sphere(0, q * 0.3, q * 0.22, q * 0.62, 1, 0.62, 1.05); b.box(0, q * 0.32, -q * 0.44, q * 0.68, q * 0.5, q * 0.42, q * 0.08); for (const t of [38, -38]) b.at({ y: q * 0.14, z: -q * 0.1, ry: t }, () => { b.rod(-q * 1.25, q * 1.25, q * 0.13, q * 0.13, { axis: 'x', seg: b.low ? 6 : 10 }); for (const x of [-1.25, 1.25]) for (const z of [-0.12, 0.12]) b.sphere(x * q, 0, z * q, q * 0.18); });
        b.use('dark').both(() => b.sphere(q * 0.25, q * 0.58, q * 0.06, q * 0.17, 1, 0.8, 1.1)); b.sphere(0, q * 0.56, -q * 0.24, q * 0.08); if (!b.low) for (let i = -1; i <= 1; i++) b.box(i * q * 0.18, q * 0.57, -q * 0.52, q * 0.04, q * 0.03, q * 0.2, 0);
      });
      if (p.dolphins) b.use('tube').both(() => b.sweep(spline([v3(0.36 * c, 0.86 * c, -0.75 * c), v3(0.42 * c, 1.4 * c, -0.45 * c), v3(0.42 * c, 1.5 * c, 0), v3(0.42 * c, 1.38 * c, 0.5 * c), v3(0.36 * c, 0.84 * c, 0.8 * c)], b.low ? 6 : 14), t => c * (0.11 + 0.03 * Math.sin(t * Math.PI)), { seg: b.low ? 6 : 10 }));
      if (post) { b.use('iron'); bar(b, [0, 0, zb - (kind === 2 ? 0 : 1.1 * c)], [0, 0.05, zb - 0.42], 0.012); b.use('wood', { grain: 'z' }); bar(b, [0, 0.036, zb - 0.32], [0, 0.056, zb - 0.47], 0.017, 0.02); i.anchor('hand_r_grip', [0, 0.046, zb - 0.4], [90, 0, 0]); }
      const muzzle = [0.9, 0.84, 1.04][kind]; i.mount({ id: 'plain_muzzle', label: 'Muzzle', kind: 'cannon_muzzle', pos: [0, 0, zm], host: { r: muzzle * c, bore: c / 2 } }); i.anchor('muzzle_point', [0, 0, zm]); i.anchor('sight_eye', [0, p.carriage === 5 ? 0.11 : 1.4 * c, zb - 0.45]); i.anchor('vent_point', [0, back * c + c * 0.12, zb + 0.55 * c]);
    }, elevates(post ? -20 : -5, post ? 35 : 15, p.aim), [-p.aim, 0, 0]);
    const strap = (z: number, y: number, b = g) => b.use('iron').both(() => { b.at({ x: cheek + th / 2 }, () => b.sweep(spline([v3(0, y - 0.002, z - c), v3(0, y + c * 0.06, z - c * 0.66), v3(0, y + c * 0.42, z - c * 0.46), v3(0, y + c * 0.61, z), v3(0, y + c * 0.42, z + c * 0.46), v3(0, y + c * 0.06, z + c * 0.66), v3(0, y - 0.002, z + c)], b.low ? 8 : 18), { w: th * 0.7, h: 0.01 })); });
    const cheeks = (o: P2[], b = g) => { b.use('wood', { grain: 'z' }).both(() => b.at({ x: cheek + th / 2 }, () => b.plate(o, th, { bevel: 0.006 }))); };
    /** the fork a swivel gun turns in, `y` above its pin */
    const fork = (b: Builder, y: number, stem: number) => { b.use('iron'); b.rod(-0.04, 0.02, 0.075, 0.07, { axis: 'y' }); b.rod(0.01, stem, 0.02, 0.02, { axis: 'y' }); b.sweep(spline([v3(-cheek - 0.01, y + c * 0.5, 0), v3(-cheek - 0.01, y - c, 0), v3(-cheek * 0.7, y - 0.11, 0), v3(0, y - 0.125, 0), v3(cheek * 0.7, y - 0.11, 0), v3(cheek + 0.01, y - c, 0), v3(cheek + 0.01, y + c * 0.5, 0)], b.low ? 10 : 24), { w: 0.034, h: 0.018 }, { normal: v3(0, 0, 1) }) };
    if (p.carriage === 0) {
      const R = p.wheel, T = Math.max(1.35, L * 1.12), half = out + 0.17, top = yT - c * 0.1, trailY = (z: number) => 0.07 + (yT - c * 1.5 - 0.17) * (z + T) / (T - 0.25);
      cheeks([[-0.62, trailY(-0.62) - 0.06], [0.2, R - 0.06, 0.05], [0.24, top - 0.02, 0.03], [0.14, top], [-0.16, top], [-0.3, top - 0.05, 0.05], [-0.62, trailY(-0.62) + 0.1, 0.04]]);
      g.use('wood', { grain: 'z' }); beam(g, [0, trailY(-T) , -T], [0, trailY(-0.25), -0.25], Math.min(cheek * 2 + 0.03, 0.2), 0.14); beam(g, [0, trailY(-0.62), -0.7], [0, trailY(-0.2), -0.1], cheek * 2.1 + 0.03, 0.12);
      g.box(0, R, 0, half * 2 - 0.12, 0.13, 0.12, 0.012); g.use('iron').at({ y: R }, () => g.rod(-half - 0.09, half + 0.09, 0.028, 0.028, { axis: 'x' })); strap(0, top);
      g.box(0, 0.075, -T - 0.004, Math.min(cheek * 2 + 0.04, 0.21), 0.148, 0.05, 0.01); g.at({ z: -T - 0.075, y: 0.075 }, () => g.torus(0.05, 0.013, { axis: 'y', seg: g.low ? 10 : 20 }));
      for (const z of [-T * 0.8, -T * 0.55]) { const w = Math.min(cheek * 2 + 0.03, 0.2) + 0.012; g.at({ y: trailY(z), z, rx: -Math.atan2(trailY(0) - trailY(-T), T) / D }, () => g.box(0, 0, 0, w, 0.152, 0.04, 0.004)); }
      g.both(() => { for (const [z, y] of [[-0.45, trailY(-0.45) + 0.04], [0.12, R + 0.04], [-0.15, R + 0.06]]) g.pin(out, y, z, 0.018, 0.008, false); });
      const ze = zb + 0.22 * L, ye = under(ze); g.rod(trailY(ze) + 0.03, ye + 0.012, 0.02, 0.02, { axis: 'y' }); g.at({ z: ze, y: 0 }, () => { g.rod(trailY(ze) - 0.02, ye + 0.012, 0.02, 0.02, { axis: 'y' }); const y = trailY(ze) + (ye - trailY(ze)) * 0.62; g.rod(y - 0.012, y + 0.012, 0.055, 0.055, { axis: 'y' }); for (let i = 0; i < 4; i++) g.at({ y, ry: i * 90 + 20 }, () => g.rod(0.04, 0.1, 0.009, 0.011, { seg: 6 })); });
      for (const s of [1, -1]) part(s > 0 ? 'wheel_l' : 'wheel_r', [s * half, R, 0], b => spokeWheel(b, R, { spokes: 12 }), rolls);
      mount({ id: 'tools', label: 'Side of the trail', kind: 'tools', pos: [Math.min(cheek * 2 + 0.03, 0.2) / 2 + 0.004, trailY(-T * 0.55), -T * 0.55], rot: [-Math.atan2(trailY(0) - trailY(-T), T) / D, 0, 0], host: { len: T * 0.85, r: c / 2 } });
      anchor('stand_point', [-0.75, 0, -T * 0.55]); mount(stack(half + 0.55, -T * 0.4, c / 2)); mount(front(1.35, 1.35));
    } else if (p.carriage === 1) {
      const k = Math.max(0.75, L / 1.9), R1 = 0.17, R2 = 0.145, zf = 0.3 * k, zr = -0.62 * k, top = yT - c * 0.08, lo = 0.2, s = (top - lo - 0.12) / 4;
      cheeks([[0.46 * k, lo], [0.46 * k, top - 0.05, 0.03], [0.3 * k, top], [-0.12 * k, top], [-0.12 * k, top - s], [-0.32 * k, top - s], [-0.32 * k, top - 2 * s], [-0.5 * k, top - 2 * s], [-0.5 * k, top - 3 * s], [-0.68 * k, top - 3 * s], [-0.74 * k, top - 4 * s, 0.03], [-0.74 * k, lo], [-0.42 * k, lo], [-0.2 * k, lo + 0.07, 0.1], [0.08 * k, lo]]);
      g.use('wood', { grain: 'x' }); g.box(0, R1 + 0.045, zf, out * 2 + 0.03, 0.13, 0.15, 0.01); g.box(0, R2 + 0.06, zr, out * 2 + 0.03, 0.13, 0.14, 0.01); g.box(0, lo + 0.1, 0.34 * k, cheek * 2 + 0.02, 0.16, 0.07, 0.008);
      const bed = lo + 0.13; g.use('wood', { grain: 'z' }).box(0, bed, -0.34 * k, cheek * 2 + 0.02, 0.05, 0.7 * k, 0.006); g.use('iron'); for (const z of [zf, zr]) g.at({ z, y: z > 0 ? R1 : R2 }, () => g.rod(-out - 0.17, out + 0.17, 0.03, 0.03, { axis: 'x' }));
      const ze = zb + 0.14 * L, ye = under(ze), h = Math.max(0.03, ye - bed - 0.02); g.use('wood', { grain: 'z' }).at({ y: bed + 0.02, z: ze }, () => { g.plate([[-0.2, 0], [0.1, 0], [0.1, h + 0.012 + 0.1 * Math.sin(a)], [-0.2, h * 0.55]], c * 1.1, { bevel: 0.006 }); g.at({ y: h * 0.3, z: -0.26 }, () => g.lathe([[0, -0.03], [0.02, -0.024], [0.026, 0], [0.014, 0.03], [0.014, 0.07], [0, 0.07]], { seg: g.low ? 6 : 12 })); });
      strap(0, top); g.use('iron').both(() => { for (const [z, y] of [[0.36 * k, lo + 0.1], [-0.4 * k, lo + 0.12], [zf, top - 0.1]] as const) g.pin(out, y, z, 0.02, 0.01, false); g.at({ x: out + 0.03, y: lo + 0.16, z: -0.2 * k }, () => { g.torus(0.045, 0.01, { axis: 'x', seg: g.low ? 10 : 20 }); g.at({ y: 0.045 }, () => g.rod(-0.04, 0.014, 0.014, 0.014, { axis: 'x' })); }); });
      for (const [n, z, R] of [['front', zf, R1], ['rear', zr, R2]] as const) for (const q of [1, -1]) part(`wheel_${n}_${q > 0 ? 'l' : 'r'}`, [q * (out + 0.085), R, z], b => truckWheel(b, R, 0.09), rolls);
      mount({ id: 'tools', label: 'Side of the carriage', kind: 'tools', pos: [out + 0.012, lo + 0.22, -0.1 * k], host: { len: 1.3 * k, r: c / 2 } }); anchor('stand_point', [-0.3, 0, zb - 1]); mount(stack(out + 0.65, -0.3, c / 2));
      const side = 0.46 * k + 0.035; // where the ship's side begins when the gun is run out
      mount({ id: 'ropes', label: 'Ropes to the ship', kind: 'gun_ropes', pos: [0, lo + 0.1, -0.74 * k], host: { out, side, ring: lo + 0.16, k, top, y: lo + 0.1 } }); mount({ id: 'port', label: "Ship's side", kind: 'gun_port', pos: [0, 0, side], host: { axis: yT, r: 1.05 * c } });
    } else if (p.carriage === 2) {
      const zf = zm * 0.62, zr = zb - c * 0.4 - 0.12, w = cheek + th / 2; g.use('wood', { grain: 'z' }).both(() => g.box(w, 0.09, (zf + zr) / 2, th + 0.05, 0.18, zf - zr, 0.012));
      g.use('wood', { grain: 'x' }); for (const z of [zf - 0.12, 0, zr + 0.14]) g.box(0, 0.07, z, w * 2 + th + 0.2, 0.14, 0.16, 0.012); cheeks([[-0.3, 0.1], [0.3, 0.1], [0.2, yT - c * 0.1], [-0.2, yT - c * 0.1]]); strap(0, yT - c * 0.1);
      const ze = zb + 0.12, ye = yT + Math.sin(a) * ze - (kind === 2 ? 0.72 : 1.2) * c; g.use('wood', { grain: 'x' }).box(0, Math.max(0.05, (ye + 0.02) / 2), ze, w * 2, Math.max(0.1, ye + 0.02), 0.16, 0.01); g.box(0, 0.2, zr + 0.05, w * 2 + th, 0.26, 0.1, 0.012); mount(front(zm + 0.45, zm + 0.45));
      g.use('iron').both(() => { for (const z of [zf - 0.12, zr + 0.14]) g.box(w, 0.092, z, th + 0.062, 0.184, 0.05, 0.004); }); anchor('stand_point', [-0.9, 0, zr]); mount(stack(w + 0.75, -0.2, c / 2)); mount({ id: 'tools', label: 'Side of the bed', kind: 'tools', pos: [w + th / 2 + 0.032, 0.13, (zf + zr) / 2], host: { len: (zf - zr) * 0.9, r: c / 2 } });
    } else if (slide) { // runs back on two timbers that turn round a pin in the deck
      const k = L / 1.35, H = 0.28, base = 0.13, back = -0.86 * k, fore = 0.64 * k, x = cheek + th / 2, w = th + 0.04; g.use('iron').rod(0, base, 0.1, 0.1, { axis: 'y' }); g.rod(0, 0.018, 0.15, 0.15, { axis: 'y' });
      part('traverse', [0, base, 0], (b, i) => {
        b.use('wood', { grain: 'z' }).both(() => b.box(x, H - 0.08 - base, (back + fore) / 2, w, 0.16, fore - back, 0.01)); b.use('wood', { grain: 'x' }); b.box(0, 0.06, 0, x * 2, 0.12, 0.26, 0.01); for (const z of [back + 0.07, fore - 0.07]) b.box(0, 0.06, z, x * 2, 0.12, 0.13, 0.01);
        b.use('iron').both(() => { for (const z of [back, fore]) b.box(x, H - 0.08 - base, z, w + 0.012, 0.172, 0.024, 0.003); for (const z of [back + 0.16, fore - 0.14]) { b.at({ x: x + w / 2 + 0.028, y: 0.075 - base, z }, () => { b.use('iron').rod(-0.022, 0.022, 0.075, 0.075, { axis: 'x' }); b.rod(-w * 0.7, 0.034, 0.018, 0.018, { axis: 'x' }); }); b.box(x + w / 2 + 0.003, 0.02, z, 0.012, 0.13, 0.05, 0.002); } });
        b.at({ y: H - 0.09 - base, z: back - 0.012 }, () => { b.at({ y: -0.045, z: -0.008 }, () => b.torus(0.045, 0.009, { axis: 'z' })); b.rod(-0.018, 0.075, 0.013, 0.013); }); b.box(0, 0.06, back + 0.02, 0.09, 0.09, 0.06, 0.004);
        i.part('carriage', [0, H - base, 0.28 * k], (q, j) => {
          const y = yT - H, top = y - c * 0.08, s = (top - 0.16) / 4; cheeks([[0.28 * k, 0.004], [0.28 * k, top - 0.12, 0.03], [0.15 * k, top], [-0.11 * k, top], [-0.11 * k, top - s], [-0.23 * k, top - s], [-0.23 * k, top - 2 * s], [-0.36 * k, top - 2 * s], [-0.36 * k, top - 3 * s], [-0.48 * k, top - 3 * s], [-0.48 * k, 0.004]], q);
          const bed = 0.36 * top / 0.7; q.use('wood', { grain: 'x' }); q.box(0, 0.19, 0.2 * k, cheek * 2 + 0.02, 0.34, 0.09, 0.008); q.box(0, 0.075, -0.4 * k, cheek * 2 + 0.02, 0.12, 0.1, 0.008); q.use('wood', { grain: 'z' }).box(0, bed, -0.1 * k, cheek * 2 + 0.02, 0.05, 0.5 * k, 0.006);
          const ze = zb + 0.16 * L, h = Math.max(0.03, y + Math.sin(a) * ze - 1.2 * c / Math.cos(a) - bed - 0.02); q.at({ y: bed + 0.02, z: ze }, () => { q.plate([[-0.16, 0], [0.1, 0], [0.1, h + 0.012 + 0.1 * Math.sin(a)], [-0.16, h * 0.6]], c * 1.1, { bevel: 0.006 }); q.at({ y: h * 0.32, z: -0.22 }, () => q.lathe([[0, -0.03], [0.02, -0.024], [0.026, 0], [0.014, 0.03], [0.014, 0.07], [0, 0.07]], { seg: q.low ? 6 : 12 })); });
          strap(0, top, q); q.use('iron').both(() => { for (const [z, v] of [[0.2 * k, 0.12], [0.2 * k, 0.28], [-0.4 * k, 0.08]] as const) q.pin(out, v, z, 0.02, 0.01, false); q.box(x, 0.02, 0, th + 0.05, 0.03, 0.05, 0.004); q.box(out + 0.016, -0.02, 0, 0.014, 0.1, 0.05, 0.003); });
          j.mount({ id: 'tools', label: 'Side of the carriage', kind: 'tools', pos: [out + 0.002, 0.34 * top / 0.7, -0.08 * k], host: { len: 1.15 * k, r: c / 2 } }); gun(j, y);
        }, kicks(0.42 * k));
        i.anchor('stand_point', [0, -base, back - 0.34]);
      }, traverses(180)); mount(stack(0.95 * k + 0.55, -0.35, c / 2));
    } else if (p.carriage === 5) { // the origin is on top of the rail; the deck is 85 cm lower
      g.use('iron'); g.box(0, 0.007, 0, 0.11, 0.014, 0.2, 0.003); g.rod(0.01, 0.03, 0.055, 0.045, { axis: 'y' }); for (const z of [-0.075, 0.075]) g.both(() => g.at({ x: 0.035, y: 0.013, z }, () => g.rod(0, 0.01, 0.012, 0.009, { axis: 'y', seg: 8 })));
      part('traverse', [0, 0.05, 0], (b, i) => { const y = yT - 0.05; fork(b, y, y - 0.12); gun(i, y); }, traverses(180)); anchor('stand_point', [-0.2, -0.85, zb - 0.62]);
    } else {
      g.use('wood', { grain: 'y' }).loft([{ t: 0.06, w: 0.2, h: 0.2, e: 7 }, { t: 0.72, w: 0.17, h: 0.17, e: 7 }], { axis: 'y', linear: true }); g.box(0, 0.045, 0, 0.62, 0.09, 0.16, 0.01); g.box(0, 0.045, 0, 0.16, 0.09, 0.62, 0.01); g.use('iron'); for (const y of [0.16, 0.66]) g.box(0, y, 0, 0.198, 0.035, 0.198, 0.004);
      part('traverse', [0, 0.72, 0], (b, i) => { const y = yT - 0.72; fork(b, y, 0.3); gun(i, y); }, traverses(180));
      anchor('stand_point', [-0.2, 0, zb - 0.62]); mount(stack(0.65, 0, c / 2));
    }
    if (!post && !slide) gun({ part }, yT);
  },
});

// ---------------------------------------------------------------- mortars
weapon({
  ...PLACED, id: 'mortar', label: 'Mortar', tags: 'siege artillery infantry bomb thrower fortress soldier ship bomb ketch',
  params: [slider('length', 'Tube length', 0.45, 1.5, 0.72, 'mm'), slider('bore', 'Bore', 0.05, 0.3, 0.22, 'mm'), slider('aim', 'Looks up by', 45, 80, 55, '°', 1), choice('build', 'Build', ['Cast, on a timber bed', 'Tube, on two legs', 'Cast, on a turntable'])],
  slots: { tube: { label: 'Tube', mat: mat('bronze', '#8a6a3c') }, wood: { label: 'Bed', mat: mat('oldwood', '#6a5138') }, iron: { label: 'Fittings', mat: mat('iron') }, dark: { label: 'Inside', mat: mat('dark') } },
  styles: {
    siege: { label: 'Siege mortar', era: 'gunpowder' },
    ship: { label: "Ship's mortar", era: 'gunpowder', params: { build: 2, length: 0.85, bore: 0.26, aim: 50 }, mats: { tube: mat('iron', '#2f2d2b'), wood: mat('paint', '#5a2a22') } },
    infantry: { label: 'Infantry mortar', era: 'wartime', params: { build: 1, length: 1.2, bore: 0.081, aim: 62 }, mats: { tube: mat('paint', '#4d523b'), iron: mat('paint', '#434834') } },
    modern: { label: 'Modern mortar', era: 'modern', params: { build: 1, length: 1.4, bore: 0.081, aim: 65 }, mats: { tube: mat('parkerized', '#34372f'), iron: mat('anodised', '#2b2e2a') } },
  },
  build({ g, p, part, mount, anchor }) {
    const c = p.bore, L = p.length, a = p.aim * D, seg = g.low ? 14 : g.detail === 'high' ? 44 : 32;
    if (p.build !== 1) {
      const yT = 0.24 + c * 0.85, zm = L - c * 0.9, w = c * 0.92, th = 0.05 + c * 0.2, zf = Math.max(0.5, c * 2.6), zr = -Math.max(0.42, c * 2.2), n = c * 0.34;
      const bed = (g: Builder, on: Inside) => {
        g.use('wood', { grain: 'z' }).both(() => g.box(w + th / 2, 0.12, (zf + zr) / 2, th, 0.24, zf - zr, 0.012)); g.box(0, 0.14, (zf + zr) / 2, w * 2 + 0.01, 0.16, zf - zr - 0.12, 0.01);
        g.both(() => g.at({ x: w + th / 2 }, () => g.plate([[-c * 1.3, 0.22], [c * 1.3, 0.22], [c * 0.62, yT, 0.03], [-c * 0.62, yT, 0.03]], th * 0.92, { bevel: 0.006 }))); const zs = Math.min(zf - 0.1, zm * Math.cos(a) * 0.62 + c * 0.5); g.use('wood', { grain: 'x' }).box(0, 0.28, zs, w * 2, 0.16, 0.16, 0.012);
        g.use('iron').both(() => { for (const z of [zf - 0.05, zr + 0.05]) g.box(w + th / 2, 0.123, z, th + 0.012, 0.246, 0.045, 0.004); for (const z of [zf - 0.16, zr + 0.16]) { g.at({ x: w + th + 0.006, y: 0.13, z }, () => { g.at({ y: -0.045, x: 0.016 }, () => g.torus(0.045, 0.01, { axis: 'x', seg: g.low ? 10 : 20 })); g.rod(-0.02, 0.026, 0.013, 0.013, { axis: 'x' }); }); } g.at({ x: w + th / 2 }, () => g.sweep(spline([v3(0, yT - 0.002, -c * 0.6), v3(0, yT + c * 0.1, -c * 0.44), v3(0, yT + n + 0.004, 0), v3(0, yT + c * 0.1, c * 0.44), v3(0, yT - 0.002, c * 0.6)], g.low ? 6 : 12), { w: th * 0.6, h: 0.01 })); });
        on.part('elevate', [0, yT, 0], (b, i) => {
          b.use('tube', { grain: 'z' }).lathe([[0, -c * 0.95], [0.45 * c, -c * 0.86], [0.78 * c, -c * 0.55], [0.88 * c, -c * 0.1], [0.88 * c, c * 0.35], [0.95 * c, c * 0.37], [0.95 * c, c * 0.52], [0.86 * c, c * 0.54], [0.8 * c, zm - c * 0.42], [0.86 * c, zm - c * 0.38], [0.92 * c, zm - c * 0.1], [0.88 * c, zm], [0.52 * c, zm], [0.5 * c, zm - c * 0.04], [0.5 * c, zm - L * 0.45], [0, zm - L * 0.45]], { seg }); b.rod(-w - th, w + th, n, n, { axis: 'x', seg: b.low ? 8 : 20 }); b.use('dark').at({ z: zm - L * 0.45 + 0.002 }, () => b.rod(0, 0.002, c * 0.498, c * 0.498, { seg }));
          b.use('tube').sweep(spline([v3(-0.2 * c, 0.8 * c, c * 0.62), v3(-0.18 * c, 1.12 * c, c * 0.7), v3(0.18 * c, 1.12 * c, c * 0.7), v3(0.2 * c, 0.8 * c, c * 0.62)], b.low ? 6 : 14), c * 0.07); b.use('dark').at({ z: -c * 0.35 }, () => b.rod(c * 0.8, c * 0.87, c * 0.05, c * 0.05, { axis: 'y', seg: 8 }));
          i.mount({ id: 'plain_muzzle', label: 'Muzzle', kind: 'cannon_muzzle', pos: [0, 0, zm], host: { r: 0.88 * c, bore: c / 2 } }); i.anchor('muzzle_point', [0, 0, zm]);
        }, elevates(45, 80, p.aim), [-p.aim, 0, 0]);
        on.mount({ id: 'tools', label: 'Side of the bed', kind: 'tools', pos: [w + th + 0.014, 0.17, 0], host: { len: (zf - zr) * 0.9, r: c / 2 } });
      };
      if (p.build === 0) { bed(g, { part, mount, anchor }); anchor('stand_point', [-0.8, 0, zr]); mount(stack(w + 0.8, 0, c / 2)); mount(front(1.4, 1.4)); }
      else { // turns on a round platform, as on the deck of a bomb ketch
        const R = Math.hypot(w + th, Math.max(zf, -zr)) + 0.06, n = g.low ? 20 : 48; g.use('iron').lathe([[0, 0], [R + 0.05, 0], [R + 0.05, 0.03], [R - 0.05, 0.045], [0, 0.045]], { axis: 'y', seg: n });
        part('traverse', [0, 0.04, 0], (b, i) => { b.use('wood', { grain: 'z', pattern: 'ribs', size: 0.12 }).rod(0, 0.1, R - 0.012, R - 0.012, { axis: 'y', seg: n }); b.use('iron').at({ y: 0.05 }, () => b.pipe(-0.03, 0.03, R, R - 0.02, { axis: 'y', seg: n })); b.at({ y: 0.096 }, () => bed(b, i)); }, traverses(180));
        anchor('stand_point', [-R - 0.35, 0, zr]); mount(stack(R + 0.6, 0, c / 2));
      }
    } else {
      // base plate, and on it everything that turns; the angle comes from the slider, because legs and tube tilt together
      const y0 = 0.075, R = 0.13 + c * 1.4, d = L * 0.7, py = y0 + d * Math.sin(a), pz = d * Math.cos(a), r = c * 0.56, ribs = g.low ? 4 : 8; g.use('iron').lathe([[0, 0], [R, 0], [R, 0.014], [R * 0.86, 0.022], [R * 0.36, 0.04], [0, 0.046]], { axis: 'y', seg: g.low ? 12 : 28 });
      for (let i = 0; i < ribs; i++) g.at({ ry: i * 360 / ribs }, () => g.plate([[0.02, 0.02], [R * 0.93, 0.015], [R * 0.93, 0.028], [0.05, 0.062]], 0.01, { bevel: 0 })); g.lathe([[0, 0.03], [0.05, 0.034], [0.05, 0.062], [0.034, 0.068], [0, 0.068]], { axis: 'y' });
      part('traverse', [0, y0, 0], (b, i) => {
        b.at({ rx: -p.aim }, () => {
          b.use('tube', { grain: 'z' }).lathe([[0, -0.026], [0.018, -0.024], [0.026, -0.006], [0.02, 0.012], [r * 0.7, 0.03], [r * 1.12, 0.05], [r * 1.12, 0.14], [r, 0.15], [r, L - 0.05], [r * 1.12, L - 0.045], [r * 1.12, L], [c * 0.5, L], [c * 0.5, L * 0.55], [0, L * 0.55]], { seg: b.low ? 12 : 26 }); b.use('dark').rod(L * 0.55 + 0.002, L * 0.55 + 0.004, c * 0.498, c * 0.498, { seg: b.low ? 12 : 26 });
          b.use('iron').at({ z: d }, () => { b.pipe(-0.03, 0.03, r + 0.016, r - 0.002); b.both(() => b.box(r + 0.02, 0, 0, 0.03, 0.03, 0.05, 0.004)); b.box(0, -r - 0.03, 0, 0.05, 0.05, 0.06, 0.006); }); b.at({ x: r + 0.05, y: 0.03, z: d - 0.02 }, () => { b.use('iron'); b.box(-0.03, -0.02, 0, 0.05, 0.02, 0.03, 0.003); b.box(0, 0.02, 0, 0.036, 0.075, 0.05, 0.005); b.at({ y: 0.075, z: 0 }, () => { b.rod(-0.05, 0.05, 0.014); b.use('dark').rod(-0.052, 0.0505, 0.0105); }); });
        });
        const u = v3(0, Math.cos(a), -Math.sin(a)), h: Vec = [0, py - y0 - u.y * (r + 0.05), pz - u.z * (r + 0.05)], zF = h[2] + 0.2 + L * 0.12, fx = 0.2 + L * 0.13, my = h[1] * 0.42; b.use('iron'); b.box(h[0], h[1], h[2], 0.12, 0.045, 0.05, 0.006);
        b.both(() => { const foot: Vec = [fx, -y0 + 0.02, zF]; bar(b, [0.035, h[1], h[2]], foot, 0.016, 0.013); b.at({ x: fx, y: -y0, z: zF }, () => b.lathe([[0, 0], [0.05, 0], [0.05, 0.007], [0.018, 0.02], [0, 0.03]], { axis: 'y', seg: b.low ? 8 : 14 })); }); const t = 1 - my / h[1], q = (k: number) => 0.035 + (fx - 0.035) * k; bar(b, [-q(t), my + (-y0 + 0.02) * t, h[2] + (zF - h[2]) * t], [q(t), my + (-y0 + 0.02) * t, h[2] + (zF - h[2]) * t], 0.008);
        b.at({ x: -0.06, y: h[1], z: h[2] }, () => b.at({ rz: 180 }, () => handwheel(b, 0.04, { metal: 'iron', knob: 'dark' }))); b.at({ y: h[1] - 0.16, z: h[2] + 0.02 }, () => b.rod(0, 0.15, 0.018, 0.018, { axis: 'y' })); const m: Vec = [0, y0 * 0 + L * Math.sin(a), L * Math.cos(a)]; i.anchor('muzzle_point', m, [-p.aim, 0, 0]); i.mount({ id: 'plain_muzzle', label: 'Muzzle', kind: 'cannon_muzzle', pos: m, rot: [-p.aim, 0, 0], host: { r: r * 1.12, bore: c / 2 } });
      }, traverses(8));
      anchor('stand_point', [-0.65, 0, 0.1]); mount(stack(0.85, -0.1, c / 2, c * 4.4)); mount(front(1.5, 1.5));
    }
  },
});

// ---------------------------------------------------------------- field guns that load from behind
weapon({
  ...PLACED, id: 'gun_field', label: 'Field gun', tags: 'artillery howitzer anti-tank soldier battery mountain shield',
  params: [slider('barrel', 'Barrel length', 1.0, 3.8, 2.3, 'mm'), slider('bore', 'Bore', 0.037, 0.155, 0.077, 'mm'), slider('wheel', 'Wheel radius', 0.35, 0.7, 0.62, 'mm'), choice('wheels', 'Wheels', ['Wooden spokes', 'Rubber tyres']), choice('trail', 'Trail', ['One', 'Split']), choice('shield', 'Shield', ['No', 'Yes'], 1), choice('brake', 'Muzzle brake', ['No', 'Yes']), slider('aim', 'Looks up by', -5, 40, 4, '°', 1)],
  slots: { paint: { label: 'Paint', mat: mat('paint', '#5c6148') }, metal: { label: 'Bare metal', mat: mat('satin', '#8b8f92') }, wood: { label: 'Wheels', mat: mat('paint', '#5c6148') }, iron: { label: 'Fittings', mat: mat('iron') }, tyre: { label: 'Tyres', mat: mat('rubber') }, dark: { label: 'Inside', mat: mat('dark') } },
  styles: {
    quick: { label: 'Quick-firing field gun', era: 'wartime' },
    antitank: { label: 'Anti-tank gun', era: 'wartime', params: { barrel: 3.1, bore: 0.057, wheel: 0.44, wheels: 1, trail: 1, brake: 1, aim: 1 }, mats: { paint: mat('paint', '#8c7a52') } },
    mountain: { label: 'Mountain gun', era: 'frontier', params: { barrel: 1.2, bore: 0.07, wheel: 0.48, shield: 0, aim: 6 }, mats: { paint: mat('iron', '#44464a'), wood: mat('ash', '#7a5a3a') } },
    howitzer: { label: 'Heavy howitzer', era: 'coldwar', params: { barrel: 2.5, bore: 0.13, wheel: 0.52, wheels: 1, trail: 1, brake: 1, aim: 18 }, mats: { paint: mat('paint', '#4c5239') } },
  },
  build({ g, p, part, mount, anchor }) {
    const c = p.bore, L = p.barrel, R = p.wheel, half = 0.72 + c, T = Math.max(1.5, L * 0.8), split = p.trail === 1, seg = g.low ? 12 : 28, yB = R + 0.12, up = 0.2 + c * 0.9, r = c * 0.92;
    g.use('paint'); g.box(0, R, 0, half * 2 - 0.16, 0.11, 0.14, 0.012); g.rod(R - 0.02, yB, 0.13, 0.13, { axis: 'y' }); g.use('iron').at({ y: R }, () => g.rod(-half - 0.1, half + 0.1, 0.03, 0.03, { axis: 'x' }));
    const feet: number[] = split ? [0.85, -0.85] : [0]; for (const x of feet) { const s = Math.sign(x), a0: Vec = [s * 0.26, R - 0.02, -0.03], b0: Vec = [x, 0.1, -T]; g.use('paint'); if (split) beam(g, a0, b0, 0.1, 0.13); else { for (const q of [1, -1]) beam(g, [q * 0.17, R - 0.02, 0], [q * 0.1, 0.1, -T], 0.055, 0.17); for (const k of [0.45, 0.68, 0.93]) g.box(0, R - 0.02 + (0.12 - R) * k, -T * k, 0.34 - 0.13 * k, 0.1, 0.1, 0.008); }
      g.box(x, 0.17, -T - 0.012, split ? 0.32 : 0.36, 0.34, 0.03, 0.006); g.box(x, 0.13, -T + 0.03, 0.12, 0.13, 0.14, 0.008); g.use('iron').at({ x, y: 0.21, z: -T - 0.02 }, () => { g.at({ z: -0.09 }, () => g.torus(0.045, 0.013, { axis: 'y', seg: g.low ? 10 : 18 })); g.box(0, 0, -0.02, 0.04, 0.03, 0.07, 0.004); }); g.use('iron').at({ x, y: 0.32, z: -T + 0.12 }, () => { g.rod(-0.12, 0.12, 0.012, 0.012, { axis: 'x' }); g.rod(-0.17, 0.01, 0.012, 0.012, { axis: 'y' }); }); }
    for (const s of [1, -1]) part(s > 0 ? 'wheel_l' : 'wheel_r', [s * half, R, 0], b => (p.wheels ? tyreWheel(b, R, 0.15) : spokeWheel(b, R, { w: 0.06, spokes: 12 })), rolls);
    part('traverse', [0, yB, 0], (b, i) => {
      const w = c * 1.15 + 0.05; b.use('paint'); b.rod(-0.012, 0.045, 0.18, 0.17, { axis: 'y' }); b.both(() => b.at({ x: w + 0.016 }, () => b.plate([[-0.24, 0.02], [0.2, 0.02], [0.1, up + 0.03, 0.05], [-0.1, up + 0.03, 0.05]], 0.032, { bevel: 0.006 }))); b.box(0, 0.05, 0, w * 2 + 0.06, 0.07, 0.36, 0.008);
      if (p.shield) { const H = 0.52 + c, z = 0.26, wi = w + 0.035, W = half - 0.13, lo = -(yB - 0.3); b.at({ z, rx: -8 }, () => b.both(() => { b.prism([[wi, lo], [W, lo], [W, H * 0.72], [W - 0.12, H + 0.12], [wi, H + 0.12]], -0.005, 0.005, { bevel: 0.001 }); if (!b.low) for (const y of [lo + 0.05, 0.1, H]) for (const x of [wi + 0.04, W - 0.13]) b.at({ x, y, z: 0.004 }, () => b.rod(0, 0.006, 0.012, 0.01, { seg: 6 })); })); b.at({ z, rx: -8 }, () => b.box(0, H + 0.07, 0, wi * 2 + 0.05, 0.1, 0.012, 0.001)); b.both(() => bar(b, [w + 0.02, 0.07, 0], [wi + 0.05, 0.06, z], 0.014)); b.both(() => bar(b, [w + 0.02, up - 0.02, 0], [W * 0.75, H * 0.55, z + 0.06], 0.012)); }
      else i.mount({ id: 'shield', label: 'Front of the mounting', kind: 'shield', pos: [0, 0.05, 0.18], host: { gap: w + 0.03, up, low: yB - 0.12, w: half - 0.12 } });
      b.at({ x: w + 0.09, y: up * 0.55, z: -0.16 }, () => { handwheel(b, 0.09, { metal: 'iron', knob: 'wood' }); b.use('paint').rod(-0.1, -0.02, 0.022, 0.022, { axis: 'x' }); });
      i.part('elevate', [0, up, 0], (e, j) => {
        const over = p.wheels === 1, zf = Math.min(L * 0.42, 1.2), yr = over ? c * 1.35 + 0.02 : -c * 1.3 - 0.03, rr = 0.035 + c * 0.3; e.use('paint'); e.box(0, -c * 0.98 - 0.012, (zf - 0.42) / 2, c * 1.8, 0.05, zf + 0.42, 0.008); e.rod(-w - 0.036, w + 0.036, 0.045, 0.045, { axis: 'x' }); e.both(() => e.box(c * 1.05, -c * 0.4, 0, 0.03, c * 1.5, 0.34, 0.006)); e.at({ y: yr }, () => e.rod(-0.4, zf, rr, rr, { seg: e.low ? 10 : 20 }));
        e.use('iron'); for (const z of [-0.33, 0.12, zf - 0.06]) e.box(0, yr / 2 - (over ? 0 : c * 0.2), z, rr * 2 + 0.012, Math.abs(yr) + rr, 0.035, 0.004); e.at({ x: c * 1.05 + 0.05, y: 0.05, z: -0.12 }, () => { e.use('paint'); e.box(-0.02, -0.05, 0, 0.06, 0.1, 0.05, 0.005); e.box(0.012, 0.09, 0, 0.034, 0.2, 0.034, 0.004); e.at({ x: 0.012, y: 0.2 }, () => { e.pipe(-0.09, 0.07, 0.025, 0.018); }); }); j.anchor('sight_eye', [c * 1.05 + 0.062, 0.25, -0.3]);
        j.part('barrel', [0, 0, 0], (k, on) => {
          const zb = -0.34, zm = zb + L, m = zm - (p.brake ? c * 3 : 0); k.use('paint', { grain: 'z' }).lathe([[0, zb + 0.02], [r * 1.2, zb + 0.02], [r * 1.2, zb + L * 0.3], [r * 1.02, zb + L * 0.32], [r * 0.86, zb + L * 0.5], [r * 0.84, zb + L * 0.5 + 0.01], [r * 0.7, m - 0.06], [r * 0.82, m - 0.055], [r * 0.82, m], ...(p.brake ? [] : [[c * 0.5, m], [c * 0.5, m - c * 3], [0, m - c * 3]] as Ring), ...(p.brake ? [[0, m]] as Ring : [])], { seg });
          if (p.brake) { k.at({ z: m }, () => { k.lathe([[c * 0.5, 0], [r * 0.82, 0], [r * 1.18, c * 0.25], [r * 1.22, c * 0.8], [r * 1.22, c * 1.05], [c * 0.5, c * 1.05]], { ring: true, seg }); k.lathe([[c * 0.5, c * 2], [r * 1.22, c * 2], [r * 1.22, c * 2.75], [r * 1.05, c * 3], [c * 0.5, c * 3]], { ring: true, seg }); for (const q of [1, -1]) k.box(0, q * r * 0.9, c * 1.5, c * 0.9, r * 0.5, c * 1.4, 0.004); k.use('dark').rod(-c * 0.1, c * 0.05, c * 0.51, c * 0.51, { seg }); }); }
          else k.use('dark').at({ z: m - c * 3 + 0.002 }, () => k.rod(0, 0.002, c * 0.498, c * 0.498, { seg }));
          k.use('metal').plate([[zb - 0.11, -c * 1.05, 0.015], [zb + 0.05, -c * 1.05, 0.01], [zb + 0.05, c * 1.05, 0.01], [zb - 0.11, c * 1.05, 0.015]], c * 1.9, { bevel: 0.006, round: true });
          on.part('breech', [0, 0, zb - 0.055], q => { q.use('metal').box(c * 0.36, 0, 0.004, c * 1.35, c * 1.2, 0.1, 0.006); q.box(-c * 0.1, 0, -0.03, c * 1.5, c * 1.15, 0.07, 0.006); q.use('iron'); q.at({ x: -c * 0.86 - 0.008, z: 0.01 }, () => { q.rod(-c * 0.4, c * 0.5, 0.016, 0.016, { axis: 'y' }); bar(q, [0, c * 0.4, 0], [-0.03, c * 0.7 + 0.1, -0.06], 0.012, 0.01); q.sphere(-0.03, c * 0.7 + 0.11, -0.063, 0.02); }); }, [slides('open', [-1, 0, 0], c * 1.3)]);
          on.mount({ id: 'plain_muzzle', label: 'Muzzle', kind: 'cannon_muzzle', pos: [0, 0, zm], host: { r: r * (p.brake ? 1.05 : 0.82), bore: c / 2 } }); on.anchor('muzzle_point', [0, 0, zm]); on.anchor('eject_point', [0, 0, zb - 0.12]);
        }, kicks(+Math.min(0.75, L * 0.24).toFixed(3)));
      }, elevates(-5, 45, p.aim), [-p.aim, 0, 0]);
    }, traverses(split ? 27 : 4));
    anchor('stand_point', [0.45, 0, -0.75]); mount(stack(half + 0.75, -0.7, c / 2, 0.4 + c * 3)); mount(front(1.9, 1.9));
  },
});

// ---------------------------------------------------------------- heavy machine guns
/** what a small gun stands on; the head of it is at height h */
function stand(g: Builder, part: Inside['part'], kind: number, h: number, metal: string) {
  if (kind === 0) { g.at({ y: h }, () => { leg(g, [0, -0.05, 0.03], [0, 0.42 + h * 0.2], h, 0.021, metal); for (const s of [1, -1]) leg(g, [s * 0.03, -0.05, -0.03], [s * (0.3 + h * 0.18), -0.36 - h * 0.18], h, 0.021, metal); }); g.use(metal).lathe([[0, h - 0.11], [0.05, h - 0.1], [0.062, h - 0.05], [0.05, h], [0, h]], { axis: 'y' }); }
  else if (kind === 1) { g.use(metal).lathe([[0, 0], [0.3, 0], [0.3, 0.018], [0.11, 0.03], [0.07, 0.12], [0.055, h * 0.6], [0.055, h - 0.09], [0.075, h - 0.08], [0.075, h], [0, h]], { axis: 'y', seg: g.low ? 12 : 28 }); for (let i = 0; i < 6; i++) g.at({ ry: i * 60 }, () => { g.at({ z: 0.24, y: 0.014 }, () => g.rod(0, 0.018, 0.016, 0.016, { axis: 'y', seg: 6 })); if (!g.low && i % 2) g.plate([[0.05, 0.02], [0.2, 0.02], [0.06, 0.2]], 0.012, { bevel: 0.002 }); }); }
  else { const R = 0.32; g.use(metal).at({ y: R }, () => { g.rod(-0.42, 0.42, 0.022, 0.022, { axis: 'x' }); }); g.rod(R - 0.02, h, 0.045, 0.04, { axis: 'y' }); beam(g, [0, R + 0.02, 0.04], [0, 0.05, -1.05], 0.07, 0.07); bar(g, [0, h - 0.12, 0], [0, R - 0.02 - (R - 0.05) * 0.45, -0.5], 0.018); g.box(0, 0.05, -1.06, 0.22, 0.1, 0.03, 0.005); g.at({ y: 0.12, z: -1.06 }, () => g.rod(-0.18, 0.18, 0.014, 0.014, { axis: 'x' })); for (const s of [1, -1]) part(s > 0 ? 'wheel_l' : 'wheel_r', [s * 0.37, R, 0], b => spokeWheel(b, R, { w: 0.045, spokes: 10, wood: metal, iron: 'iron' }), rolls); }
}
weapon({
  ...PLACED, id: 'gun_heavy', label: 'Heavy machine gun', tags: 'emplacement bunker soldier tripod pintle defence trench',
  params: [slider('barrel', 'Barrel', 0.45, 1.2, 0.9, 'mm'), choice('jacket', 'Barrel jacket', ['None', 'Perforated', 'Water jacket']), choice('mount', 'Stands on', ['Tripod', 'Pedestal', 'Wheels']), slider('height', 'Height', 0.5, 1.2, 0.95, 'mm'), choice('brake', 'Muzzle brake', ['No', 'Yes'], 1), slider('aim', 'Looks up by', -10, 40, 0, '°', 1)],
  slots: { metal: { label: 'Receiver', mat: mat('parkerized', '#2b2e2d') }, barrel: { label: 'Barrel', mat: mat('parkerized', '#262829') }, mount: { label: 'Mounting', mat: mat('paint', '#4b5039') }, grip: { label: 'Handles', mat: mat('polymer') }, iron: { label: 'Fittings', mat: mat('iron') }, dark: { label: 'Inside', mat: mat('dark') } },
  styles: {
    tripod: { label: 'Heavy machine gun', era: 'modern', loadout: { belt: 'belt_can' } },
    water: { label: 'Water-cooled machine gun', era: 'wartime', params: { jacket: 2, barrel: 0.72, brake: 0 }, mats: { barrel: mat('paint', '#4f563f'), metal: mat('satin', '#73777a'), grip: mat('walnut'), mount: mat('paint', '#4f563f') }, loadout: { belt: 'belt_can' } },
    pedestal: { label: 'Bunker machine gun', era: 'modern', params: { mount: 1, height: 1.05 }, mats: { mount: mat('paint', '#5b5d58') }, loadout: { belt: 'belt_can', shield: { type: 'gun_shield', mats: { plate: mat('paint', '#5b5d58') } }, optic: 'holo_sight' } },
    wheeled: { label: 'Wheeled machine gun', era: 'wartime', params: { mount: 2, jacket: 1, height: 0.72, brake: 0, barrel: 0.8 }, mats: { grip: mat('beech') }, loadout: { belt: 'belt_can', shield: { type: 'gun_shield', params: { width: 0.5, height: 0.42, shape: 1 } } } },
    deck: { label: 'Patrol boat machine gun', era: 'coldwar', params: { mount: 1, height: 1.1, jacket: 1 }, mats: { mount: mat('paint', '#6d7780') }, loadout: { belt: 'belt_can' } },
  },
  build({ g, p, part, mount, anchor, style }) {
    const h = p.height, yE = 0.11, L = p.barrel, y = 0.055, z1 = 0.17, zm = z1 + L, late = !['water', 'wheeled'].includes(style); stand(g, part, p.mount, h, 'mount');
    part('traverse', [0, h, 0], (b, i) => {
      b.use('mount'); b.rod(-0.004, 0.03, 0.05, 0.046, { axis: 'y' }); b.box(0, 0.032, 0, 0.13, 0.022, 0.12, 0.004); b.both(() => b.at({ x: 0.056 }, () => b.plate([[-0.05, 0.03], [0.05, 0.03], [0.026, yE + 0.026, 0.02], [-0.026, yE + 0.026, 0.02]], 0.014, { bevel: 0.002 })));
      i.mount({ id: 'shield', label: 'Front of the mounting', kind: 'shield', pos: [0, 0.032, 0.062], host: { gap: 0.075, up: yE + y, low: 0.2, w: 0.62 } });
      i.part('elevate', [0, yE, 0], (e, j) => {
        e.use('mount').rod(-0.066, 0.066, 0.016, 0.016, { axis: 'x' }); e.box(0, -0.004, 0, 0.09, 0.03, 0.16, 0.004);
        e.use('metal').plate([[-0.3, 0.008, 0.006], [z1, 0.008, 0.006], [z1, 0.098, 0.004], [-0.3, 0.098, 0.004]], 0.084, { bevel: 0.004 }); e.plate([[-0.22, 0.096], [0.09, 0.096], [0.09, 0.118, 0.012], [-0.2, 0.118, 0.012]], 0.074, { bevel: 0.006, round: true }); e.both(() => { for (const [z, v] of [[-0.27, 0.03], [-0.27, 0.08], [-0.05, 0.03], [0.14, 0.03], [0.14, 0.08]]) e.pin(0.042, v, z, 0.007, 0.003); });
        e.use('dark').box(0.0425, 0.07, 0.02, 0.0016, 0.034, 0.13, 0); e.right(() => { e.box(0.0425, 0.06, -0.06, 0.0016, 0.012, 0.2, 0); }); j.part('charging_handle', [-0.044, 0.06, 0.02], q => { q.use('metal').rod(-0.045, 0.004, 0.008, 0.008, { axis: 'x' }); q.at({ x: -0.045 }, () => q.rod(-0.026, 0.026, 0.0085, 0.0085, { axis: 'y' })); }, [slides('pull', [0, 0, -1], 0.16)]);
        spadeGrips(e, j, { y: 0.052, z: -0.3 }); j.part('trigger', [0, 0.085, -0.318], q => { q.use('metal').box(0, 0, -0.006, 0.03, 0.03, 0.012, 0.002); }, [slides('pull', [0, 0, 1], 0.008)]);
        const r = 0.0205, seg = e.low ? 10 : 22; e.at({ y }, () => {
          if (p.jacket === 2) { const R = 0.05, prof: Ring = [[0, z1 - 0.01], [R + 0.006, z1 - 0.01], [R + 0.006, z1 + 0.03], [R, z1 + 0.032]]; if (!e.low) for (let k = 1; k < 9; k++) { const z = z1 + 0.05 + (L - 0.14) * k / 9; prof.push([R, z - 0.012], [R + 0.004, z - 0.007], [R + 0.004, z + 0.007], [R, z + 0.012]); } prof.push([R, zm - 0.08], [R + 0.005, zm - 0.078], [R + 0.005, zm - 0.05], [0.026, zm - 0.045], [0.02, zm], [0.008, zm], [0.008, zm - 0.03], [0, zm - 0.03]); e.use('barrel').lathe(prof, { seg: e.low ? 12 : 28 }); e.at({ z: z1 + 0.09 }, () => e.rod(R - 0.004, R + 0.022, 0.014, 0.014, { axis: 'y' })); e.at({ z: zm - 0.1 }, () => e.rod(-R - 0.018, -R + 0.004, 0.012, 0.012, { axis: 'y' })); }
          else { e.use('barrel', { grain: 'z' }).lathe([[0, z1 - 0.01], [0.034, z1 - 0.01], [0.034, z1 + 0.05], [r * 1.15, z1 + 0.055], [r * 0.82, zm - 0.04], [r * 0.82, zm], [0.0078, zm], [0.0078, zm - 0.05], [0, zm - 0.05]], { seg }); if (p.jacket === 1) { const e1 = z1 + Math.min(0.5, L * 0.6), n = e.low ? 4 : 8, m = e.low ? 3 : 6; for (const z of [z1 + 0.045, e1]) e.pipe(z - 0.014, z + 0.014, 0.039, 0.016, { seg }); for (let k = 0; k < n; k++) e.at({ rz: k * 360 / n }, () => e.box(0, 0.036, (z1 + 0.045 + e1) / 2, 0.011, 0.004, e1 - z1 - 0.045, 0.001)); for (let k = 1; k < m; k++) e.at({ z: z1 + 0.045 + (e1 - z1 - 0.045) * k / m }, () => e.pipe(-0.006, 0.006, 0.0385, 0.0335, { bevel: 0, seg })); } }
          if (p.brake && p.jacket !== 2) { e.lathe([[0.0085, zm - 0.012], [r, zm - 0.012], [r * 1.35, zm + 0.01], [r * 1.35, zm + 0.09], [r * 1.1, zm + 0.1], [0.0085, zm + 0.1]], { ring: true, seg }); e.use('dark').both(() => { for (const z of [0.03, 0.06]) e.box(r * 1.33, 0, zm + z, 0.004, 0.018, 0.015, 0); }); }
        });
        if (p.jacket !== 2) { e.at({ y, rz: 65 }, () => { e.use('barrel').sweep(spline([v3(0, 0.03, z1 + 0.03), v3(0, 0.075, z1 + 0.03), v3(0, 0.085, z1 + 0.05), v3(0, 0.085, z1 + 0.15)], e.low ? 5 : 12), 0.0075); e.use('grip', { pattern: 'ribs', size: 0.008, grain: 'z' }).at({ y: 0.085 }, () => e.rod(z1 + 0.06, z1 + 0.155, 0.014, 0.014)); }); /* folded to the side, out of the sight line */ }
        const end = zm + (p.brake && p.jacket !== 2 ? 0.1 : 0), top = 0.118, fr = p.jacket === 2 ? 0.054 : 0.016, zf = p.jacket === 2 ? zm - 0.065 : zm - 0.07; e.use('metal'); if (p.jacket !== 2) e.at({ y }, () => e.pipe(zf - 0.014, zf + 0.014, 0.024, 0.012, { seg })); e.plate([[zf - 0.01, y + fr], [zf + 0.01, y + fr], [zf + 0.003, top + 0.024], [zf - 0.003, top + 0.024]], 0.006, { bevel: 0.001 });
        if (late) rail(e, -0.17, 0.05, top + RAIL_H - 0.0005); e.use('metal').plate([[-0.215, top - 0.006], [-0.19, top - 0.006], [-0.195, top + 0.017], [-0.21, top + 0.017]], 0.03, { bevel: 0.0015 }); e.both(() => e.box(0.0095, top + 0.023, -0.2025, 0.011, 0.016, 0.01, 0.001)); /* a notch, lower than the middle of anything on the rail */
        if (late) j.mount({ id: 'optic', label: 'Cover rail', kind: 'rail', pos: [0, top + RAIL_H - 0.0005, 0], range: [-0.165, 0.045] });
        j.mount({ id: 'belt', label: 'Left side of the receiver', kind: 'belt', pos: [0.042, 0.07, 0.02] }); j.anchor('muzzle_point', [0, y, end]); j.anchor('eject_point', [-0.043, 0.04, 0.03]); j.anchor('sight_eye', [0, top + 0.0255, -0.5]);
      }, elevates(-25, 40, p.aim), [-p.aim, 0, 0]);
    }, traverses(180));
    anchor(h > 0.8 ? 'stand_point' : 'kneel_point', [0, 0, -0.72]); mount(stack(0.75, -0.2, 0.0102, 0.138)); mount(front(p.mount === 2 ? 1.0 : 0.95, 1.25));
  },
});

// ---------------------------------------------------------------- hand-cranked
weapon({
  ...PLACED, id: 'gatling', label: 'Crank gun', tags: 'western frontier cavalry fort airship steampunk rotary hand cranked brass',
  params: [slider('barrel', 'Barrels', 0.45, 0.95, 0.72, 'mm'), slider('count', 'Number of barrels', 5, 10, 8, undefined, 1), choice('mount', 'Stands on', ['Field carriage', 'Tripod', 'Pedestal']), slider('height', 'Height of the stand', 0.7, 1.15, 0.95, 'mm'), choice('feed', 'Magazine', ['Upright stick', 'Drum']), choice('jacket', 'Barrel sleeve', ['No', 'Yes'])],
  slots: { brass: { label: 'Housing', mat: mat('brass') }, barrel: { label: 'Barrels', mat: mat('blued') }, wood: { label: 'Carriage', mat: mat('ash', '#7d5a38') }, iron: { label: 'Fittings', mat: mat('iron') }, dark: { label: 'Inside', mat: mat('dark') } },
  styles: {
    field: { label: 'Crank gun on a field carriage', era: 'frontier' },
    tripod: { label: 'Crank gun on a tripod', era: 'frontier', params: { mount: 1, barrel: 0.55, count: 6 } },
    airship: { label: 'Airship crank gun', era: 'fiction', params: { mount: 2, feed: 1, jacket: 1, count: 10, height: 1.0 }, mats: { barrel: mat('brass', '#9a7238'), brass: mat('bronze'), iron: mat('blued') } },
  },
  build({ g, p, part, mount, anchor }) {
    const n = p.count, L = p.barrel, br = 0.0125, c = Math.max(0.036, br * 1.12 / Math.sin(Math.PI / n)), Rh = c + br + 0.018, w = Rh + 0.016, wheel = p.mount === 0, h = wheel ? 0.86 : p.height, seg = g.low ? 12 : 28;
    if (wheel) { const R = 0.62, half = 0.62, T = 1.5; g.use('wood', { grain: 'x' }).box(0, R, 0, half * 2 - 0.14, 0.1, 0.1, 0.01); g.use('wood', { grain: 'z' }); beam(g, [0, R + 0.02, 0.05], [0, 0.065, -T], 0.13, 0.13); g.use('iron'); g.at({ y: R }, () => g.rod(-half - 0.1, half + 0.1, 0.024, 0.024, { axis: 'x' })); g.rod(R + 0.02, h, 0.05, 0.045, { axis: 'y' }); g.box(0, 0.068, -T, 0.142, 0.136, 0.05, 0.006); g.at({ y: 0.08, z: -T - 0.07 }, () => g.torus(0.045, 0.012, { axis: 'y', seg: g.low ? 10 : 18 })); for (const s of [1, -1]) part(s > 0 ? 'wheel_l' : 'wheel_r', [s * half, R, 0], b => spokeWheel(b, R, { w: 0.058, spokes: 12 }), rolls); g.both(() => bar(g, [half - 0.12, R, 0], [0.05, R - (R - 0.07) * 0.5, -T * 0.52], 0.014)); }
    else stand(g, part, p.mount === 1 ? 0 : 1, h, 'iron');
    part('traverse', [0, h, 0], (b, i) => {
      const up = Rh + 0.075; b.use('iron'); b.rod(-0.004, 0.03, 0.05, 0.046, { axis: 'y' }); b.box(0, 0.034, 0, w * 2 + 0.03, 0.022, 0.09, 0.004); b.both(() => b.at({ x: w + 0.008 }, () => b.plate([[-0.045, 0.026], [0.045, 0.026], [0.024, up + 0.024, 0.02], [-0.024, up + 0.024, 0.02]], 0.014, { bevel: 0.002 })));
      i.mount({ id: 'shield', label: 'Front of the mounting', kind: 'shield', pos: [0, 0.034, 0.046], host: { gap: w + 0.03, up, low: 0.2, w: 0.55 } });
      i.part('elevate', [0, up, 0], (e, j) => {
        const z1 = 0.06, zm = z1 + L, zr = -0.27; e.use('iron').rod(-w - 0.018, w + 0.018, 0.016, 0.016, { axis: 'x' }); e.use('brass', { grain: 'z' }).lathe([[0, zr - 0.05], [Rh * 0.35, zr - 0.046], [Rh * 0.45, zr - 0.02], [Rh * 0.92, zr], [Rh * 0.92, zr + 0.02], [Rh, zr + 0.03], [Rh, z1 - 0.02], [Rh + 0.006, z1 - 0.018], [Rh + 0.006, z1 + 0.006], [0, z1 + 0.006]], { seg }); e.sphere(0, 0, zr - 0.062, 0.02);
        e.use('iron').both(() => e.box(w - 0.006, 0, (zr + zm) / 2 - 0.02, 0.012, 0.026, zm - zr - 0.09, 0.002)); for (const z of [zm - 0.075]) e.at({ z }, () => { e.pipe(-0.014, 0.014, w, c + br + 0.003, { seg }); });
        j.part('barrels', [0, 0, z1], q => { q.use('barrel', { grain: 'z' }); for (let k = 0; k < n; k++) q.at({ rz: 360 / n * k }, () => q.at({ y: c }, () => q.lathe([[0, 0], [br, 0], [br * 0.86, L], [0.0045, L], [0.0045, L - 0.03], [0, L - 0.03]], { seg: q.low ? 6 : 12 }))); q.use('iron'); for (const z of [L * 0.45, L - 0.075]) q.at({ z }, () => q.rod(-0.009, 0.009, c + br * 0.6, c + br * 0.6, { seg })); q.rod(0, L - 0.02, 0.012, 0.012); }, [turns('spin', [0, 0, 1], Math.PI * 2 / n)]);
        if (p.jacket) { e.use('brass', { grain: 'z' }).pipe(z1 - 0.004, z1 + L * 0.5, w + 0.004, c + br + 0.004, { seg }); e.use('dark'); for (let k = 0; k < 6; k++) e.at({ rz: k * 60 + 30 }, () => { for (const z of [0.12, 0.26, 0.4]) e.box(0, w + 0.0032, z1 + L * z, 0.014, 0.002, L * 0.09, 0); }); }
        j.part('crank', [-w - 0.004, 0, zr + 0.07], (q, on) => { q.use('brass').rod(-0.04, 0.02, 0.022, 0.022, { axis: 'x' }); q.use('iron').box(-0.045, -0.045, 0, 0.012, 0.125, 0.022, 0.002); q.use('wood').at({ y: -0.1 }, () => q.lathe([[0, -0.15], [0.013, -0.148], [0.017, -0.11], [0.015, -0.062], [0.01, -0.05], [0, -0.05]], { axis: 'x' })); on.anchor('hand_r_grip', [-0.1, -0.1, 0], [0, 0, 90]); }, [turns('spin', [1, 0, 0], Math.PI / 3)]);
        if (p.feed) e.at({ y: Rh + 0.02, z: -0.06 }, () => { e.use('brass').box(0, -0.01, 0, 0.05, 0.05, 0.08, 0.004); e.use('iron').at({ y: 0.09 }, () => e.lathe([[0, -0.045], [0.085, -0.045], [0.092, -0.038], [0.092, 0.038], [0.085, 0.045], [0.03, 0.045], [0.026, 0.055], [0, 0.055]], { axis: 'z', seg })); e.use('brass'); for (let k = 0; k < 8; k++) e.at({ y: 0.09, rz: k * 45 }, () => e.box(0, 0.055, 0.045, 0.01, 0.06, 0.004, 0.001)); });
        else j.part('stick', [0.0, Rh - 0.004, -0.06], q => { q.use('brass').box(0, 0.012, 0, 0.042, 0.032, 0.09, 0.004); q.use('iron').box(0, 0.16, 0, 0.022, 0.28, 0.078, 0.003); q.use('brass').box(0, 0.3, 0, 0.026, 0.012, 0.082, 0.002); q.use('dark').box(0.0114, 0.16, 0, 0.001, 0.24, 0.05, 0); }, [slides('remove', [0, 1, 0], 0.32)]);
        e.use('iron'); e.at({ x: w - 0.006 }, () => { e.plate([[zm - 0.084, 0.008], [zm - 0.066, 0.008], [zm - 0.072, 0.07], [zm - 0.077, 0.07]], 0.005, { bevel: 0.001 }); e.plate([[zr + 0.03, 0.008], [zr + 0.055, 0.008], [zr + 0.046, 0.062], [zr + 0.036, 0.062]], 0.026, { bevel: 0.002 }); e.both(() => e.box(0.0085, 0.067, zr + 0.041, 0.009, 0.014, 0.008, 0.001)); }); /* on the left rail: the magazine stands in the middle */
        j.anchor('muzzle_point', [0, c, zm]); j.anchor('sight_eye', [w - 0.006, 0.0705, zr - 0.3]); j.anchor('eject_point', [0, -Rh, -0.06]); e.use('iron'); bar(e, [w * 0.55, -Rh * 0.35, zr + 0.01], [0.085, -0.03, zr - 0.11], 0.009); e.use('wood').at({ x: 0.085, z: zr - 0.115, y: -0.03 }, () => e.lathe([[0, -0.062], [0.014, -0.058], [0.017, 0], [0.014, 0.05], [0, 0.056]], { axis: 'y' })); j.anchor('hand_l_grip', [0.085, -0.03, zr - 0.115]);
      }, elevates(-15, 25));
    }, traverses(wheel ? 12 : 180));
    anchor('stand_point', [0, 0, -0.8]); mount(stack(wheel ? 1.35 : 0.8, -0.3, 0.006, 0.071)); mount(front(1.25, 1.25));
  },
});

// ---------------------------------------------------------------- anti-aircraft guns
weapon({
  ...PLACED, id: 'gun_flak', label: 'Anti-aircraft gun', tags: 'flak autocannon ship deck bunker airfield soldier quad',
  params: [choice('barrels', 'Barrels', ['One', 'Two', 'Four']), slider('length', 'Barrel length', 0.9, 2.2, 1.6, 'mm'), slider('bore', 'Bore', 0.02, 0.04, 0.03, 'mm'), choice('base', 'Base', ['Cross', 'Round, bolted down']), slider('aim', 'Looks up by', -5, 80, 25, '°', 1)],
  slots: { paint: { label: 'Paint', mat: mat('paint', '#6a6f5a') }, metal: { label: 'Guns', mat: mat('parkerized', '#2a2d2e') }, iron: { label: 'Fittings', mat: mat('iron') }, grip: { label: 'Handles', mat: mat('beech') }, dark: { label: 'Inside', mat: mat('dark') } },
  styles: {
    single: { label: 'Light flak gun', era: 'wartime' },
    twin: { label: 'Twin flak gun', era: 'wartime', params: { barrels: 1, bore: 0.037, length: 1.9 }, mats: { paint: mat('paint', '#8c7a52') } },
    quad: { label: 'Quad flak gun', era: 'wartime', params: { barrels: 2, bore: 0.02, length: 1.3 }, mats: { paint: mat('paint', '#5b5e5c') } },
    deck: { label: 'Naval deck gun', era: 'wartime', params: { base: 1, aim: 15 }, mats: { paint: mat('paint', '#7d8890') }, loadout: { shield: { type: 'gun_shield', params: { width: 0.85, height: 0.75, shape: 2 }, mats: { plate: mat('paint', '#7d8890') } } } },
  },
  build({ g, p, part, mount, anchor }) {
    const c = p.bore, L = p.length, four = p.barrels === 2, spots: [number, number][] = [[[0, 0]], [[0.11, 0], [-0.11, 0]], [[0.25, 0.1], [-0.25, 0.1], [0.25, -0.12], [-0.25, -0.12]]][p.barrels] as [number, number][], w = [0.13, 0.24, 0.4][p.barrels], h0 = 0.3, up = 0.72, seg = g.low ? 10 : 24;
    g.use('paint'); if (p.base) { g.lathe([[0, 0], [0.55, 0], [0.55, 0.025], [0.4, 0.04], [0.34, 0.12], [0.32, h0], [0, h0]], { axis: 'y', seg: g.low ? 14 : 36 }); for (let i = 0; i < 8; i++) g.at({ ry: i * 45 }, () => g.at({ z: 0.49, y: 0.02 }, () => g.rod(0, 0.026, 0.022, 0.022, { axis: 'y', seg: 6 }))); }
    else { for (let i = 0; i < 4; i++) g.at({ ry: 45 + i * 90 }, () => { beam(g, [0, 0.16, 0.1], [0, 0.13, 1.05], 0.12, 0.12); g.at({ z: 1.02 }, () => { g.lathe([[0, 0], [0.12, 0], [0.12, 0.012], [0.045, 0.03], [0.04, 0.22], [0, 0.22]], { axis: 'y', seg: g.low ? 8 : 18 }); g.use('iron').at({ y: 0.215 }, () => g.rod(-0.1, 0.1, 0.012, 0.012, { axis: 'x' })); g.use('paint'); }); }); g.lathe([[0, 0.05], [0.26, 0.05], [0.33, 0.12], [0.33, h0], [0, h0]], { axis: 'y', seg: g.low ? 12 : 30 }); }
    part('traverse', [0, h0, 0], (b, i) => {
      b.use('paint'); b.lathe([[0, -0.004], [0.36, -0.004], [0.36, 0.05], [0.3, 0.07], [0, 0.07]], { axis: 'y', seg: b.low ? 12 : 30 }); b.box(0, 0.06, -0.18, w * 2 + 0.44, 0.035, 0.7, 0.005); b.both(() => b.at({ x: w + 0.03 }, () => b.plate([[-0.3, 0.06], [0.2, 0.06], [0.09, up + 0.06, 0.06], [-0.09, up + 0.06, 0.06]], 0.04, { bevel: 0.006, holes: b.low ? [] : [[[-0.16, 0.16, 0.03], [0.1, 0.16, 0.03], [0.05, up * 0.62, 0.02], [-0.07, up * 0.62, 0.02]]] })));
      const sx = w + 0.2, zs = -0.5; seat(b, [sx - 0.06, 0.07, -0.3], [sx, 0.36, zs]); b.right(() => seat(b, [sx - 0.06, 0.07, -0.3], [sx, 0.36, zs])); i.anchor('seat_point', [sx, 0.36, zs]); i.anchor('seat_point_r', [-sx, 0.36, zs]); i.anchor('hand_l_grip', [w + 0.31, 0.62, -0.14]); i.anchor('hand_r_grip', [w + 0.11, 0.62, -0.14]); /* both on the rim of the left wheel, for the one in seat_point; the right place is its mirror image */
      b.use('iron').both(() => { b.box(w + 0.12, 0.62, -0.14, 0.18, 0.08, 0.08, 0.006); b.at({ x: w + 0.21, y: 0.62, z: -0.14 }, () => b.at({ ry: 90 }, () => handwheel(b, 0.1, { metal: 'iron', knob: 'grip' }))); b.use('paint').box(w + 0.2, 0.14, 0.12, 0.2, 0.02, 0.24, 0.003); b.box(w + 0.09, 0.1, 0.05, 0.06, 0.08, 0.2, 0.004); b.use('iron'); });
      i.mount({ id: 'shield', label: 'Front of the mounting', kind: 'shield', pos: [0, 0.07, 0.2], host: { gap: w + 0.08, up, low: 0.1, w: 0.95 } });
      i.part('elevate', [0, up, 0], (e, j) => {
        e.use('iron').rod(-w - 0.056, w + 0.056, 0.045, 0.045, { axis: 'x' }); e.use('paint'); e.box(0, four ? 0 : -0.07, 0.02, w * 1.72, four ? 0.09 : 0.06, 0.34, 0.006); if (four) e.both(() => e.box(0.25, -0.01, 0.0, 0.075, 0.28, 0.24, 0.006));
        spots.forEach(([x, y], k) => {
          e.use('metal'); e.box(x, y, -0.12, 0.09, 0.11, 0.62, 0.008); e.box(x, y + 0.005, -0.46, 0.075, 0.09, 0.08, 0.02); e.at({ x, y }, () => e.pipe(0.17, 0.3, c * 1.25, c * 0.85, { seg }));
          const s = Math.sign(x) || 1, side = four; // four guns are fed from outside, one or two from above
          j.part(`mag_${k + 1}`, side ? [x + s * 0.043, y, -0.1] : [x, y + 0.054, -0.1], q => { q.use('paint').at(side ? { rz: -90 * s } : {}, () => q.plate([[-0.07, 0], [0.07, 0], [0.085, side ? 0.16 : 0.26, 0.01], [-0.05, side ? 0.17 : 0.27, 0.01]], 0.055, { bevel: 0.005 })); }, [slides('remove', side ? [s, 0, 0] : [0, 1, 0], 0.3)]);
          j.part(`barrel_${k + 1}`, [x, y, 0.2], (q, on) => { q.use('metal', { grain: 'z' }).lathe([[0, -0.06], [c * 0.84, -0.06], [c * 0.84, L * 0.3], [c * 0.72, L * 0.32], [c * 0.62, L - c * 4], [c * 0.72, L - c * 3.9], [c * 1.25, L], [c * 1.1, L], [c * 0.5, L - c * 2.4], [c * 0.5, L - c * 4], [0, L - c * 4]], { seg }); on.anchor(spots.length > 1 ? `muzzle_point_${k + 1}` : 'muzzle_point', [0, 0, L]); }, kicks(0.09));
        });
        if (spots.length > 1) j.anchor('muzzle_point', [0, spots.length === 4 ? -0.01 : 0, 0.2 + L]);
        const yr = four ? 0.34 : 0.3, xr = w + 0.0; e.use('iron'); const yc = four ? 0 : -0.06; bar(e, [w * 0.75, yc, 0.1], [xr, yr - 0.1, 0.16], 0.012); e.at({ x: xr, y: yr, z: 0.16 }, () => { for (const R of [0.1, 0.055]) e.torus(R, 0.004, { seg: e.low ? 12 : 28 }); for (let k = 0; k < 4; k++) e.at({ rz: k * 90 }, () => e.rod(0, 0.1, 0.0028, 0.0028, { axis: 'y', seg: 5 })); }); bar(e, [w * 0.75, yc, -0.08], [xr, yr - 0.016, -0.24], 0.01, 0.006); e.at({ x: xr, y: yr, z: -0.24 }, () => e.torus(0.015, 0.003, { seg: e.low ? 8 : 16 })); j.anchor('sight_eye', [xr, yr, -0.45]);
      }, elevates(-10, 85, p.aim), [-p.aim, 0, 0]);
    }, traverses(180));
    mount(stack(1.35, 0, c / 2, c * 9)); mount(front(1.7, 1.7)); anchor('stand_point', [-1.1, 0, -0.6]);
  },
});

// ---------------------------------------------------------------- turrets that aim by themselves
weapon({
  ...PLACED, id: 'turret', label: 'Automatic turret', tags: 'sentry defence drone robot base security bunker space tower laser missile',
  params: [choice('weapon', 'Weapon', ['Twin guns', 'Rotary gun', 'Beam emitter', 'Missile pods']), choice('base', 'Base', ['Three legs', 'Plinth']), slider('size', 'Size', 0.7, 2, 1, 'x'), slider('barrel', 'Barrel length', 0.7, 1.4, 1, 'x'), choice('fins', 'Side armour', ['No', 'Yes'], 1)],
  slots: { shell: { label: 'Armour', mat: mat('paint', '#d0d3d4') }, frame: { label: 'Frame', mat: mat('anodised', '#2a2d31') }, barrel: { label: 'Barrels', mat: mat('parkerized', '#1f2224') }, accent: { label: 'Accent', mat: mat('paint', '#d8751f') }, glow: { label: 'Eye', mat: mat('glow', '#ff4a30') }, dark: { label: 'Inside', mat: mat('dark') } },
  styles: {
    sentry: { label: 'Sentry gun', era: 'future' },
    field: { label: 'Army sentry gun', era: 'modern', params: { weapon: 1 }, mats: { shell: mat('paint', '#5d6249'), accent: mat('paint', '#3c402f'), glow: mat('glow', '#ffb030') } },
    beam: { label: 'Laser turret', era: 'future', params: { weapon: 2, base: 1 }, mats: { glow: mat('glow', '#35c8ff'), accent: mat('paint', '#2c6fa8') } },
    missile: { label: 'Missile turret', era: 'future', params: { weapon: 3, base: 1, size: 1.35 }, mats: { shell: mat('ceramic', '#8d949b') } },
    fortress: { label: 'Fortress turret', era: 'scifi', params: { weapon: 0, base: 1, size: 1.9, barrel: 1.3 }, mats: { shell: mat('paint', '#4d5359'), accent: mat('paint', '#9b2f28') } },
  },
  build({ g, p, part, mount }) {
    const S = p.size, V = (x: number, y: number, z: number): Vec => [x * S, y * S, z * S], big = (b: Builder, fn: () => void) => b.at({ s: S }, fn), hb = p.base ? 0.42 : 0.62, seg = g.low ? 12 : 30, kind = p.weapon;
    big(g, () => {
      if (p.base) { g.use('frame').lathe([[0, 0], [0.34, 0], [0.34, 0.03], [0.3, 0.05], [0, 0.05]], { axis: 'y', seg }); g.use('shell').loft([{ t: 0.045, w: 0.5, h: 0.5, e: 5 }, { t: 0.14, w: 0.44, h: 0.44, e: 5 }, { t: 0.3, w: 0.27, h: 0.27, e: 4 }, { t: hb - 0.05, w: 0.24, h: 0.24, e: 3 }], { axis: 'y' }); g.use('accent').box(0, 0.12, 0.222, 0.12, 0.05, 0.02, 0.004, -8); g.use('frame'); for (let i = 0; i < 4; i++) g.at({ ry: 45 + i * 90 }, () => { g.box(0, 0.03, 0.31, 0.09, 0.06, 0.12, 0.01); g.at({ z: 0.335, y: 0.056 }, () => g.rod(0, 0.016, 0.018, 0.018, { axis: 'y', seg: 6 })); }); }
      else { for (let i = 0; i < 3; i++) g.at({ ry: i * 120 }, () => { const o: Vec[] = [[0, hb - 0.1, 0.05], [0, hb - 0.16, 0.24], [0, 0.03, 0.47]]; g.use('frame'); beam(g, o[0], o[1], 0.06, 0.07); beam(g, o[1], o[2], 0.045, 0.055); g.use('shell'); beam(g, [0, hb - 0.2, 0.29], [0, 0.2, 0.42], 0.075, 0.05); g.use('accent').at({ y: hb - 0.16, z: 0.24 }, () => g.rod(-0.045, 0.045, 0.036, 0.036, { axis: 'x', seg: g.low ? 8 : 16 })); g.use('frame').at({ z: 0.475 }, () => g.lathe([[0, 0], [0.065, 0], [0.065, 0.012], [0.03, 0.04], [0, 0.045]], { axis: 'y', seg: g.low ? 8 : 16 })); }); g.use('frame').lathe([[0, hb - 0.2], [0.05, hb - 0.2], [0.085, hb - 0.14], [0.085, hb - 0.05], [0, hb - 0.05]], { axis: 'y', seg }); }
      g.use('frame').lathe([[0, hb - 0.055], [0.1, hb - 0.055], [0.1, hb], [0, hb]], { axis: 'y', seg });
    });
    part('traverse', V(0, hb, 0), (b, i) => {
      big(b, () => { b.use('frame'); b.rod(-0.004, 0.035, 0.115, 0.115, { axis: 'y', seg }); b.box(0, 0.04, 0, 0.36, 0.035, 0.16, 0.008); b.use('shell').both(() => b.at({ x: 0.175 }, () => b.plate([[-0.08, 0.02, 0.01], [0.08, 0.02, 0.01], [0.055, 0.24, 0.04], [-0.055, 0.24, 0.04]], 0.034, { bevel: 0.006 }))); b.use('accent').both(() => b.at({ x: 0.192, y: 0.19 }, () => b.rod(-0.006, 0.008, 0.032, 0.03, { axis: 'x', seg: b.low ? 8 : 18 }))); });
      i.part('elevate', V(0, 0.19, 0), (e, j) => {
        const N = p.barrel; big(e, () => {
          e.use('frame').rod(-0.17, 0.17, 0.03, 0.03, { axis: 'x' }); e.use('shell').plate([[-0.19, -0.05, 0.02], [0.12, -0.075, 0.02], [0.2, -0.03, 0.02], [0.17, 0.075, 0.03], [-0.06, 0.1, 0.03], [-0.19, 0.06, 0.02]], 0.24, { bevel: 0.022, round: true }); e.use('frame').box(0, 0.01, -0.19, 0.15, 0.07, 0.05, 0.008); if (!e.low) { e.use('dark'); for (const y of [-0.008, 0.01, 0.028]) e.box(0, y, -0.2155, 0.12, 0.008, 0.002, 0); }
          e.use('frame').at({ y: 0.1, z: -0.0 }, () => { e.plate([[-0.07, -0.02], [0.085, -0.02], [0.075, 0.03, 0.008], [-0.05, 0.035, 0.012]], 0.09, { bevel: 0.006 }); e.use('dark').at({ y: 0.006, z: 0.078 }, () => e.rod(-0.01, 0.01, 0.021, 0.021, { seg: e.low ? 8 : 18 })); e.use('glow').at({ y: 0.006, z: 0.0885 }, () => e.sphere(0, 0, 0, 0.0135)); });
          if (p.fins) e.use('accent').both(() => e.at({ x: 0.122 }, () => e.plate([[-0.15, 0.015, 0.008], [-0.03, 0.03, 0.008], [-0.03, 0.055, 0.008], [-0.14, 0.045, 0.008]], 0.008, { bevel: 0.002 })));
          if (kind === 2) { e.use('frame').lathe([[0, 0.16], [0.06, 0.16], [0.06, 0.22], [0.042, 0.24], [0.042, 0.24 + 0.26 * N], [0, 0.24 + 0.26 * N]], { seg }); e.use('shell'); for (const a of [90, 210, 330]) e.at({ rz: a - 90 }, () => e.plate([[0.18, 0.038], [0.26 + 0.28 * N, 0.034], [0.24 + 0.24 * N, 0.066], [0.2, 0.074, 0.01]], 0.022, { bevel: 0.004 })); e.use('glow'); for (const t of [0.28, 0.5, 0.72]) e.at({ z: 0.24 + 0.26 * N * t }, () => e.rod(-0.006, 0.006, 0.0445, 0.0445, { seg })); e.at({ z: 0.24 + 0.26 * N }, () => e.lathe([[0, -0.002], [0.034, -0.002], [0.03, 0.008], [0, 0.014]], { seg })); }
          if (kind === 3) e.both(() => { e.use('frame').box(0.125, 0.055, 0, 0.06, 0.05, 0.12, 0.006); e.at({ x: 0.24, y: 0.07 }, () => { e.use('shell').box(0, 0, 0.02, 0.15, 0.15, 0.42 * N, 0.012); e.use('frame').box(0, 0, 0.02 + 0.21 * N, 0.13, 0.13, 0.008, 0.002); for (const x of [-0.032, 0.032]) for (const y of [-0.032, 0.032]) { e.use('dark').at({ x, y, z: 0.02 + 0.21 * N }, () => e.rod(0, 0.006, 0.025, 0.025, { seg: e.low ? 8 : 18 })); e.use('accent').at({ x, y, z: 0.02 + 0.21 * N }, () => e.lathe([[0, 0.004], [0.019, 0.004], [0.012, 0.014], [0, 0.02]], { seg: e.low ? 8 : 16 })); } }); });
          if (kind < 2) { e.use('frame').box(0, -0.02, 0.17, kind ? 0.12 : 0.17, 0.09, 0.07, 0.01); e.right(() => { e.use('frame').box(0.15, -0.1, -0.05, 0.07, 0.12, 0.17, 0.01); e.box(0.12, -0.045, 0.0, 0.05, 0.03, 0.06, 0.004); }); }
        });
        const len = 0.42 * N; if (kind === 0) for (const s of [1, -1]) j.part(s > 0 ? 'barrel_l' : 'barrel_r', V(s * 0.055, -0.02, 0.2), (q, on) => { big(q, () => { q.use('barrel', { grain: 'z' }).lathe([[0, -0.03], [0.022, -0.03], [0.022, len * 0.4], [0.014, len * 0.42], [0.012, len - 0.07], [0.018, len - 0.065], [0.018, len], [0.0075, len], [0.0075, len - 0.05], [0, len - 0.05]], { seg: q.low ? 8 : 18 }); q.use('dark'); for (let k = 0; k < 4; k++) q.at({ rz: k * 90 }, () => q.box(0, 0.0176, len - 0.034, 0.008, 0.002, 0.03, 0)); }); on.anchor(s > 0 ? 'muzzle_point_l' : 'muzzle_point_r', V(0, 0, len)); }, kicks(+(0.05 * S).toFixed(3)));
        if (kind === 1) j.part('barrels', V(0, -0.02, 0.2), q => big(q, () => { q.use('barrel', { grain: 'z' }); for (let k = 0; k < 6; k++) q.at({ rz: k * 60 }, () => q.at({ y: 0.026 }, () => q.lathe([[0, -0.03], [0.0095, -0.03], [0.0085, len], [0.004, len], [0.004, len - 0.04], [0, len - 0.04]], { seg: q.low ? 6 : 12 }))); q.use('frame'); for (const z of [0.02, len * 0.55, len - 0.04]) q.at({ z }, () => q.rod(-0.009, 0.009, 0.039, 0.039, { seg })); }), [turns('spin', [0, 0, 1], Math.PI / 3)]);
        j.anchor('muzzle_point', kind === 0 ? V(0, -0.02, 0.2 + len) : kind === 1 ? V(0, 0.006, 0.2 + len) : kind === 2 ? V(0, 0, 0.255 + 0.26 * N) : V(0, 0.07, 0.03 + 0.21 * N)); j.anchor('sensor_point', V(0, 0.106, 0.1));
      }, elevates(-20, 60));
    }, traverses(180));
    mount(front(1.15 * Math.max(1, S), 1.3 * Math.max(1, S)));
  },
});

// ---------------------------------------------------------------- bolt throwers
weapon({
  ...PLACED, id: 'ballista', label: 'Ballista', tags: 'ancient roman greek siege scorpion bolt thrower dragon hunter castle tower torsion',
  params: [slider('length', 'Slide length', 0.9, 2.2, 1.3, 'mm'), slider('span', 'Arm length', 0.3, 0.8, 0.42, 'mm'), slider('height', 'Height', 0.8, 1.35, 1.1, 'mm'), slider('aim', 'Looks up by', -5, 35, 8, '°', 1), choice('state', 'String', ['Spanned', 'At rest'])],
  slots: { wood: { label: 'Wood', mat: mat('ash', '#8a6440') }, iron: { label: 'Fittings', mat: mat('iron') }, bronze: { label: 'Washers', mat: mat('bronze') }, rope: { label: 'Rope', mat: mat('cord', '#b9a77f') }, head: { label: 'Bolt head', mat: mat('forged') }, fletching: { label: 'Fletching', mat: mat('leather', '#8a3d2a') } },
  styles: {
    scorpion: { label: 'Scorpion', era: 'ancient' },
    siege: { label: 'Castle ballista', era: 'medieval', params: { length: 1.8, span: 0.62, height: 1.2 }, mats: { wood: mat('oldwood'), bronze: mat('iron') } },
    monster: { label: 'Monster hunter ballista', era: 'fiction', params: { length: 2.1, span: 0.78, height: 1.25, aim: 20 }, mats: { wood: mat('ebony'), bronze: mat('blued'), iron: mat('forged', '#4c4a4c'), rope: mat('cord', '#4a2a28'), head: mat('steel') } },
  },
  build({ g, p, part, mount, anchor }) {
    const L = p.length, k = 0.7 + 0.3 * L / 1.3, h = p.height, A = p.span, zf = L * 0.36, zr = zf - L, hx = 0.17 * k, hh = 0.17 * k, spr = 0.3 + h * 0.28;
    g.use('wood', { grain: 'y' }).loft([{ t: 0.12, w: 0.13 * k, h: 0.13 * k, e: 7 }, { t: h - 0.02, w: 0.12 * k, h: 0.12 * k, e: 7 }], { axis: 'y', linear: true }); for (const a of [0, 125, 235]) g.at({ ry: a }, () => { g.use('wood', { grain: 'z' }); beam(g, [0, 0.06, 0], [0, 0.06, spr + 0.1], 0.1 * k, 0.12); beam(g, [0, 0.1, spr], [0, h * 0.62, 0.03], 0.075 * k, 0.08); g.use('iron').box(0, 0.062, spr + 0.09, 0.1 * k + 0.01, 0.124, 0.05, 0.004); }); g.use('iron'); for (const y of [h * 0.62, h - 0.05]) g.box(0, y, 0, 0.13 * k + 0.012, 0.045, 0.13 * k + 0.012, 0.004);
    part('traverse', [0, h - 0.02, 0], (b, i) => {
      b.use('iron'); b.rod(-0.004, 0.03, 0.075 * k, 0.07 * k, { axis: 'y' }); b.both(() => b.at({ x: 0.075 * k }, () => b.plate([[-0.06, 0.012], [0.06, 0.012], [0.03, 0.15, 0.025], [-0.03, 0.15, 0.025]], 0.016, { bevel: 0.003 }))); b.box(0, 0.022, 0, 0.15 * k + 0.012, 0.02, 0.12, 0.003);
      i.part('elevate', [0, 0.12, 0], (e, j) => {
        const y = 0.07, wB = 0.115 * k; e.use('iron').rod(-0.09 * k - 0.012, 0.09 * k + 0.012, 0.016, 0.016, { axis: 'x' }); e.use('wood', { grain: 'z' }).box(0, 0, (zf + zr) / 2, wB, 0.09, L, 0.008); e.both(() => e.box(wB * 0.34, y - 0.018, (zf + zr) / 2, wB * 0.3, 0.036, L * 0.98, 0.004)); e.use('iron'); for (const z of [zr + 0.05, zr * 0.5, zf - 0.05]) e.box(0, 0, z, wB + 0.008, 0.098, 0.03, 0.003);
        // the frame with its two rope springs
        const zF = zf - 0.12, X = hx + 0.06 * k, yF = y + 0.01; e.use('wood', { grain: 'x' }); for (const s of [1, -1]) e.at({ y: yF + s * hh, z: zF }, () => e.plate([[-0.085 * k, -0.024], [0.085 * k, -0.024], [0.085 * k, 0.024], [-0.085 * k, 0.024]], (X + 0.09 * k) * 2, { bevel: 0.006 })); e.use('wood', { grain: 'y' }).both(() => { e.box(X + 0.07 * k, yF, zF, 0.034 * k, hh * 2, 0.13 * k, 0.005); e.box(X - 0.068 * k, yF, zF + 0.028 * k, 0.03 * k, hh * 2, 0.07 * k, 0.005); });
        e.use('rope', { pattern: 'cord', size: 0.012, grain: 'x' }).both(() => e.at({ x: X, z: zF }, () => e.lathe([[0, yF - hh - 0.05], [0.042 * k, yF - hh - 0.05], [0.034 * k, yF], [0.042 * k, yF + hh + 0.05], [0, yF + hh + 0.05]], { axis: 'y', seg: e.low ? 8 : 18 }))); e.use('bronze').both(() => { for (const s of [1, -1]) e.at({ x: X, z: zF, y: yF + s * (hh + 0.038) }, () => { e.pipe(-0.018, 0.018, 0.062 * k, 0.041 * k, { axis: 'y', seg: e.low ? 10 : 22 }); e.box(0, s * 0.02, 0, 0.1 * k, 0.014, 0.018, 0.002); }); }); e.use('iron').both(() => { for (const s of [1, -1]) e.box(X + 0.07 * k, yF + s * hh * 0.75, zF, 0.034 * k + 0.008, 0.026, 0.13 * k + 0.008, 0.003); });
        // arms: swept back when spanned, nearly square to the slide at rest
        const an = (p.state ? 12 : 52) * D, tip = v3(X + Math.cos(an) * A, yF, zF - Math.sin(an) * A), ru = zr + L * 0.3; e.use('wood', { grain: 'x' }).both(() => e.limb([v3(X - 0.05 * Math.cos(an), yF, zF + 0.05 * Math.sin(an)), v3(X + Math.cos(an) * A * 0.5, yF, zF - Math.sin(an) * A * 0.5), tip], t => ({ w: (0.062 - 0.026 * t) * k, h: (0.056 - 0.024 * t) * k, e: 3 }), { normal: v3(0, 1, 0) })); e.use('iron').both(() => e.at({ x: tip.x - 0.012, y: yF, z: tip.z + 0.012 }, () => e.box(0, 0, 0, 0.034, 0.046 * k, 0.04, 0.005)));
        const zs = p.state ? tip.z + 0.0 : ru + 0.03, rest = zF - Math.sin(12 * D) * A; j.part('string', [0, yF, zs], q => q.use('rope', { pattern: 'spiral', size: 0.006, grain: 'x' }).sweep([v3(-tip.x + 0.01, 0, tip.z - zs), v3(-0.02, 0, 0), v3(0.02, 0, 0), v3(tip.x - 0.01, 0, tip.z - zs)], 0.0075, { seg: q.low ? 5 : 8 }), [p.state ? { action: 'draw', type: 'stretch', axis: [0, 0, -1], amount: +Math.min(0.99, rest - ru).toFixed(3) } : { action: 'release', type: 'stretch', axis: [0, 0, 1], amount: +Math.min(0.99, rest - zs).toFixed(3) }]);
        e.use('iron').box(0, y + 0.012, ru - 0.02, wB * 0.8, 0.034, 0.09, 0.005); e.box(0, y + 0.03, ru - 0.02, 0.022, 0.03, 0.12, 0.004); j.part('trigger', [-wB * 0.42, y + 0.012, ru - 0.03], q => { q.use('iron').rod(-0.05, 0.012, 0.009, 0.009, { axis: 'x' }); q.at({ x: -0.05 }, () => q.sphere(0, 0, 0, 0.015)); }, [turns('pull', [1, 0, 0], 0.5)]);
        j.part('crank', [0, 0.02, zr + 0.13], q => { q.use('wood', { grain: 'x' }).rod(-0.16 * k, 0.16 * k, 0.03, 0.03, { axis: 'x' }); q.use('iron').both(() => { q.at({ x: 0.13 * k }, () => { q.pipe(-0.012, 0.012, 0.036, 0.028, { axis: 'x' }); for (let n = 0; n < 4; n++) q.at({ rx: n * 90 + 20, x: 0.022 }, () => { q.use('wood', { grain: 'y' }).rod(0, 0.19, 0.013, 0.011, { axis: 'y', seg: q.low ? 5 : 10 }); }); q.use('iron'); }); }); }, [turns('spin', [1, 0, 0], Math.PI * 2)]); e.use('iron').both(() => e.box(wB * 0.5 + 0.008, 0.012, zr + 0.13, 0.018, 0.1, 0.09, 0.004)); e.use('rope').both(() => bar(e, [wB * 0.3, 0.056, zr + 0.13], [wB * 0.18, y + 0.012, ru - 0.05], 0.005));
        const B = Math.min(L * 0.62, 1.15), z0 = zs + 0.012; if (!p.state) j.part('round', [0, y + 0.012, z0], q => { q.use('wood', { grain: 'z' }).lathe([[0, 0], [0.011, 0], [0.015, B * 0.4], [0.013, B * 0.86], [0, B * 0.86]], { seg: q.low ? 6 : 12 }); q.use('head').lathe([[0, B * 0.85], [0.0165, B * 0.85], [0.017, B * 0.9], [0, B]], { seg: 4, phase: Math.PI / 4 }); q.use('fletching'); for (const a of [0, 120, 240]) q.at({ rz: a }, () => q.plate([[0.03, 0.006], [0.19, 0.008], [0.16, 0.042], [0.05, 0.052]], 0.005, { bevel: 0 })); }, [slides('remove', [0, 0, 1], 0.95)]);
        j.anchor('muzzle_point', [0, y + 0.012, zf]); j.anchor('sight_eye', [0, y + hh * 0.55, zr - 0.1]);
      }, elevates(-10, 45, p.aim), [-p.aim, 0, 0]);
    }, traverses(180));
    anchor('stand_point', [0, 0, zr - 0.25]); mount(stack(0.95, zr * 0.4, 0.013, 0.9)); mount(front(1.3 + L * 0.2, 1.4));
  },
});
