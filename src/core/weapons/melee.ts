/** Knives, axes, blunt weapons, polearms and staves. */
import { blade, leaf, straight, type Section } from '../blade';
import { mat } from '../materials';
import { loftAt, wrapMounts, type Section as Cut } from '../sleeve';
import { spline, v3, type Builder, type P2 } from '../mesh';
import { choice, slider, weapon } from '../registry';
import { crossguard, GUARD_Y, hilt } from './swords';
import type { BuildCtx } from '../types';

// ================================================================ knives
weapon({
  id: 'knife', label: 'Knife', family: 'Knives', hold: 'one', socket: 'hand_r_socket', carry: ['hip_l_socket', 'hip_r_socket'], tags: 'combat hunter survival assassin rogue tool bowie dagger',
  params: [slider('length', 'Blade length', 0.07, 0.36, 0.17, 'mm'), slider('width', 'Blade width', 0.016, 0.06, 0.032, 'mm'), slider('thick', 'Blade thickness', 0.002, 0.007, 0.0045, 'mm'), slider('grip', 'Handle length', 0.09, 0.13, 0.112, 'mm'), choice('shape', 'Blade', ['Clip point', 'Drop point', 'Double-edged', 'Angular point', 'Hooked']), slider('belly', 'Belly', 0, 0.6, 0.15), choice('handle', 'Handle', ['Scales on a full tang', 'Moulded', 'Stacked leather', 'Turned wood']), choice('guard', 'Guard', ['None', 'Finger guard', 'Cross guard']), choice('saw', 'Serrated back', ['No', 'Yes'])],
  slots: { blade: { label: 'Blade', mat: mat('satin') }, fittings: { label: 'Guard and cap', mat: mat('satin', '#6f7276') }, grip: { label: 'Handle', mat: mat('polymer') } },
  styles: {
    combat: { label: 'Combat knife', era: 'modern', params: { handle: 1, guard: 1, saw: 1 }, mats: { blade: mat('parkerized', '#2c2e2f') } },
    utility: { label: 'Wartime fighting knife', era: 'wartime', params: { handle: 2, guard: 1, length: 0.178, width: 0.03 }, mats: { blade: mat('parkerized', '#3a3c3b'), grip: mat('leather'), fittings: mat('parkerized', '#3a3c3b') } },
    hunting: { label: 'Hunting knife', era: 'modern', params: { shape: 1, handle: 0, guard: 0, length: 0.11, width: 0.03, belly: 0.25 }, mats: { grip: mat('walnut'), fittings: mat('brass') } },
    bowie: { label: 'Bowie knife', era: 'frontier', params: { shape: 0, handle: 3, guard: 2, length: 0.27, width: 0.046, belly: 0.2, thick: 0.006 }, mats: { blade: mat('steel'), grip: mat('walnut', '#4a2a18'), fittings: mat('brass') } },
    dagger: { label: 'Medieval dagger', era: 'medieval', params: { shape: 2, handle: 3, guard: 2, length: 0.27, width: 0.027, thick: 0.006, belly: 0 }, mats: { blade: mat('steel'), grip: mat('ebony') } },
    tanto: { label: 'Angular tactical knife', era: 'modern', params: { shape: 3, handle: 1, guard: 0, length: 0.15 }, mats: { blade: mat('anodised', '#303234'), grip: mat('polymer', '#5f5a42') } },
    flint: { label: 'Stone knife', era: 'ancient', params: { shape: 2, handle: 3, guard: 0, length: 0.12, width: 0.042, thick: 0.007, grip: 0.1, belly: 0.1 }, mats: { blade: mat('stone'), grip: mat('bone'), fittings: mat('leather') }, fixed: ['shape', 'saw', 'handle', 'guard'] },
    karambit: { label: 'Hooked knife', era: 'modern', params: { shape: 4, handle: 0, guard: 0, length: 0.09, width: 0.03 }, mats: { blade: mat('anodised', '#2a2c2e'), grip: mat('polymer', '#23312a') }, fixed: ['shape', 'handle'] },
  },
  build(c) {
    const { g, p, style, mount, anchor } = c, top = 0.05, b = top - p.grip, L = p.length, W = p.width, dbl = p.shape === 2, hook = p.shape === 4;
    const tip = [0.62, 0.55, 0.6, 0.8, 0.3][p.shape], belly = (t: number) => p.belly * Math.exp(-(((t - 0.62) / 0.2) ** 2));
    const prof = dbl ? (style === 'flint' ? leaf(0.7, 0.45) : straight(0.86, 0.45, 1.5)) : (t: number) => { const u = (t - tip) / (1 - tip); return (t < tip ? 1 + belly(t) : (1 + belly(t)) * Math.max(0, p.shape === 3 ? 1 - u : 1 - u ** (p.shape === 0 ? 1.35 : 1.8))); };
    // where the point sits: -0.5 keeps the back straight and lifts the edge to it, +0.5 the other way round. A belly swells the edge only.
    const share = [0.2, -0.22, 0, -0.5, 0.35][p.shape], full = (t: number) => 1 + belly(t);
    const cut = (t: number) => (dbl ? 0 : W * (0.5 * belly(t) + (t < tip ? 0 : share * full(t) * (1 - prof(t) / full(t))))), bend = (t: number) => (hook ? 0.055 * (L / 0.09) * t * t : 0);
    blade(g, { y: top - 0.004, length: L, width: W, thick: p.thick, section: (dbl ? 'diamond' : 'single') as Section, profile: prof, curve: t => cut(t) + bend(t), distal: 0.75, upright: !hook });
    if (p.saw && !dbl && !hook && !g.low) { g.use('blade'); for (let i = 0; i < Math.floor(L * 0.45 / 0.007); i++) { const y = top + L * 0.1 + i * 0.007; g.plate([[-W / 2 + 0.001, y], [-W / 2 - 0.0022, y + 0.001], [-W / 2 + 0.001, y + 0.0062]], p.thick * 0.9, { bevel: 0.0003 }); } }
    const w = 0.024, d = Math.min(0.034, W * 0.9 + 0.006);
    if (p.handle === 0) {
      const o: P2[] = hook ? [[-0.013, top, 0.003], [0.014, top, 0.003], [0.011, top - 0.028, 0.012], [0.0145, b + 0.03, 0.02], [0.02, b + 0.004, 0.012], [0.008, b - 0.008, 0.012], [-0.006, b + 0.008, 0.01], [-0.014, b + 0.05, 0.03]] : [[-d / 2, top, 0.003], [d / 2, top, 0.003], [d / 2 - 0.004, top - 0.022, 0.012], [d / 2, b + 0.045, 0.02], [d / 2 - 0.003, b + 0.02, 0.02], [d / 2 + 0.005, b, 0.006], [-d / 2 + 0.002, b - 0.002, 0.008], [-d / 2 + 0.001, b + 0.04, 0.04]];
      g.use('blade').plate(o, p.thick, { bevel: 0.0005 }); g.use('grip', { grain: 'y' }).both(() => g.at({ x: p.thick / 2 + 0.0042 }, () => g.plate(o.map(([z, y, r]) => [z * 0.985, y > top - 0.001 ? y - 0.004 : y * 0.995 + b * 0.005, r] as P2), 0.0078, { bevel: 0.0038, round: true }))); g.use('fittings').both(() => { for (const q of [0.22, 0.5, 0.78]) g.pin(p.thick / 2 + 0.0082, b + p.grip * q, hook ? 0.001 : 0, 0.003, 0.0004, false); });
      if (hook) { g.use('blade').at({ y: b - 0.016, z: 0.012 }, () => g.torus(0.0155, 0.0036, { axis: 'x' })); }
    } else {
      const pat = p.handle === 1 ? { pattern: 'checker' as const, size: 0.0026 } : p.handle === 2 ? { pattern: 'ribs' as const, size: 0.005 } : {}; g.use('grip', { grain: 'y', ...pat }).loft([{ t: b + 0.006, w: w * 1.02, h: d * 0.98, e: 2.7 }, { t: b + p.grip * 0.3, w: w * 0.98, h: d * 0.88, e: 2.6 }, { t: b + p.grip * 0.6, w: w * 1.04, h: d * 0.98, e: 2.5 }, { t: top - 0.006, w: w * 0.9, h: d * 0.84, e: 2.8 }], { axis: 'y', steps: 5 });
      g.use('fittings').loft([{ t: b - 0.003, w: w * 1.02, h: d * 0.98, e: 2.8 }, { t: b + 0.008, w: w * 1.06, h: d * 1.03, e: 2.7 }], { axis: 'y', linear: true, round: 0.002 }); if (style === 'flint') g.use('fittings', { pattern: 'spiral', size: 0.0035, grain: 'y' }); g.loft([{ t: top - 0.012, w: w * 1.0, h: d * 0.94, e: 2.7 }, { t: top + 0.001, w: w * 0.98, h: d * 0.98, e: 2.7 }], { axis: 'y', linear: true, round: 0.0008 });
      if (p.guard) { g.use('fittings'); if (p.guard === 2) crossguard(g, top, 0.036, 0, 0.013); else g.plate([[-d / 2 - 0.004, top - 0.002, 0.002], [d / 2 + 0.012, top - 0.004, 0.003], [d / 2 + 0.013, top + 0.0015, 0.002], [-d / 2 - 0.004, top + 0.0035, 0.002]], w * 1.12, { bevel: 0.0014 }); }
    }
    if (p.handle && style !== 'flint') mount({ id: 'tassel', label: 'Lanyard', kind: 'tassel', pos: [0, b + 0.002, 0], host: { w, d } });
    anchor('blade_base', [0, top, 0]); anchor('blade_tip', [0, top + L, cut(1) + bend(1)]);
  },
});

// ================================================================ hafts
/** straight round or oval shaft from y0 to y1; slightly uneven when `rough` */
function haft(c: BuildCtx, y0: number, y1: number, w: number, d: number, o: { rough?: number; curve?: number; slot?: string; swell?: number } = {}) {
  const { g, rng } = c, n = Math.max(3, Math.round((y1 - y0) / 0.12)), R = o.rough ?? 0;
  const keys = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, k = 1 + (rng.next() - 0.5) * 0.12 * R, end = o.swell ? 1 + o.swell * Math.exp(-((t / 0.09) ** 2)) : 1; return { t: y0 + (y1 - y0) * t, w: w * k * end, h: d * k * end, o: (rng.next() - 0.5) * 0.01 * R + (o.curve ?? 0) * Math.sin(t * Math.PI * 1.7), x: (rng.next() - 0.5) * 0.008 * R, e: 2.2 }; });
  g.use(o.slot ?? 'haft', { grain: 'y' }).loft(keys, { axis: 'y', steps: R || o.curve ? 4 : 2, round: Math.min(w, d) * 0.12 });
  const along: Along = y => { const f = Math.min(n - 1e-6, Math.max(0, ((y - y0) / (y1 - y0)) * n)), i = Math.floor(f), u = f - i, a = keys[i], b = keys[i + 1], q = (s: number, e: number) => s + (e - s) * u; return { o: q(a.o, b.o), x: q(a.x, b.x), k: Math.max(q(a.w, b.w) / w, q(a.h, b.h) / d) + 0.02 * R }; };
  return along;
}
/** cord or leather round the shaft; `at` gives the shaft's centre line and swelling where it is not straight */
type Along = (y: number) => { o: number; x?: number; k: number };
const wrap = (g: Builder, y0: number, y1: number, w: number, d: number, size = 0.009, at: Along = () => ({ o: 0, k: 1 })) => g.use('wrap', { pattern: 'spiral', size, grain: 'y' }).loft(Array.from({ length: 5 }, (_, i) => { const t = y0 + (y1 - y0) * i / 4, q = at(t); return { t, w: w * q.k + 0.0034, h: d * q.k + 0.0034, o: q.o, x: q.x ?? 0, e: 2.2 }; }), { axis: 'y', linear: true, round: 0.0012 });
/**
 * Wedge-shaped axe blade, thick at the eye and thin at the edge. It spans from the eye (height -lo..hi at z = z0) to a curved
 * edge: `edge` lists its points as (z, y) from bottom to top. `flare` > 1 keeps the neck narrow for longer.
 */
function axeBlade(g: Builder, eye: [number, number], edge: P2[], thick: number, o: { side?: 1 | -1; z0?: number; flare?: number; slot?: string } = {}) {
  const s = o.side ?? 1, z0 = o.z0 ?? 0.008, n = g.low ? 6 : 12, m = edge.length - 1, id = g.surfaceId(o.slot ?? 'head', { grain: 'y' });
  g.skin(Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n, h = (thick * (1 - 0.97 * u ** 0.8)) / 2, e = u ** (o.flare ?? 2.2);
    const pt = (k: number, x: number) => { const [z1, y1] = edge[k], y = eye[0] + (eye[1] - eye[0]) * k / m; return v3(x, y + (y1 - y) * e, s * (z0 + (z1 - z0) * u)); };
    return [...edge.map((_, k) => pt(k, h)), ...edge.map((_, k) => pt(m - k, -h))];
  }), { surfOf: () => id });
}
/** points on a shallow arc from (z, y0) to (z, y1) that bulges by `bow` */
const arc = (g: Builder, z: number, y0: number, y1: number, bow: number, z1 = z): P2[] => { const n = g.low ? 5 : 12; return Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [z + (z1 - z) * t + bow * Math.sin(t * Math.PI), y0 + (y1 - y0) * t] as P2; }); };
const hf = { haft: { label: 'Haft', mat: mat('ash') }, wrap: { label: 'Grip wrap', mat: mat('leather') } };
const haftMounts = (c: BuildCtx, bottom: number, w: number, d: number) => { c.mount({ id: 'tassel', label: 'Wrist strap', kind: 'tassel', pos: [0, bottom + 0.03, 0], host: { w: w * 1.3, d: d * 1.3 } }); };

weapon({
  id: 'axe', label: 'Axe', family: 'Axes & blunt', hold: 'one', socket: 'hand_r_socket', carry: ['hip_r_socket', 'back_socket'], tags: 'viking battle fire hatchet tomahawk survivor barbarian woodcutter',
  params: [slider('length', 'Haft above the hand', 0.22, 1.05, 0.46, 'mm'), slider('below', 'Haft below the hand', 0.08, 0.45, 0.13, 'mm'), slider('reach', 'Head reach', 0.07, 0.2, 0.12, 'mm'), slider('edge', 'Edge length', 0.06, 0.32, 0.13, 'mm'), slider('beard', 'Beard', 0, 1, 0.4), choice('back', 'Back of the head', ['Flat poll', 'Hammer', 'Spike', 'Second blade']), choice('top', 'Top spike', ['No', 'Yes']), slider('curve', 'Haft curve', 0, 0.02, 0.004, 'mm')],
  slots: { head: { label: 'Head', mat: mat('forged') }, ...hf },
  styles: {
    bearded: { label: 'Bearded axe', era: 'medieval', params: { beard: 0.9, edge: 0.16 } },
    battle: { label: 'Battle axe', era: 'medieval', params: { back: 2, reach: 0.13, edge: 0.19, top: 1, length: 0.55, curve: 0 }, mats: { head: mat('satin') } },
    long: { label: 'Broad long axe', era: 'medieval', params: { length: 0.95, below: 0.4, reach: 0.17, edge: 0.27, beard: 0.3, curve: 0 }, mats: { head: mat('satin', '#8b8f92') } },
    double: { label: 'Double-bitted axe', era: 'frontier', params: { back: 3, length: 0.68, below: 0.2, reach: 0.13, edge: 0.15, beard: 0.15, curve: 0 }, fixed: ['back', 'curve'] },
    fire: { label: 'Fire axe', era: 'modern', params: { back: 2, length: 0.62, below: 0.24, reach: 0.14, edge: 0.12, beard: 0.1, curve: 0.012 }, mats: { head: mat('paint', '#9c211a'), haft: mat('ash', '#b48b55'), wrap: mat('rubber') }, fixed: ['back'] },
    hatchet: { label: 'Camp hatchet', era: 'modern', params: { length: 0.27, below: 0.1, reach: 0.105, edge: 0.085, beard: 0.15, curve: 0.01, back: 1 }, mats: { haft: mat('ash') } },
    tactical: { label: 'Tactical tomahawk', era: 'modern', params: { length: 0.3, below: 0.11, reach: 0.11, edge: 0.09, back: 2, curve: 0 }, mats: { head: mat('anodised', '#26282a'), haft: mat('polymer'), wrap: mat('cord', '#4e4a35') } },
  },
  build(c) {
    const { g, p, anchor } = c, y = p.length, w = 0.026, d = 0.034, R = p.reach, E = p.edge / 2, bd = p.beard, two = p.below > 0.18; const along = haft(c, -p.below, y + 0.045, w, d, { curve: -p.curve, swell: 0.25 });
    wrap(g, two ? -p.below + 0.03 : -0.06, two ? Math.min(-0.03, -p.below + 0.17) : 0.06, w, d, 0.009, along); if (two) wrap(g, 0.0, 0.1, w, d, 0.009, along);
    const low = -E * (1 + 0.55 * bd), edge = arc(g, R * 0.88, low, E, R * 0.13, R * 0.9);
    g.at({ y, z: along(y).o }, () => { axeBlade(g, [-0.022, 0.022], edge, 0.034, { flare: 1.7 + bd * 0.9 }); if (p.back === 3) axeBlade(g, [-0.022, 0.022], edge, 0.034, { flare: 1.7 + bd * 0.9, side: -1 });
      g.use('head', { grain: 'y' }).loft([{ t: -0.034, w: 0.037, h: 0.046, e: 2.8 }, { t: -0.022, w: 0.041, h: 0.05, e: 2.8 }, { t: 0.022, w: 0.041, h: 0.05, e: 2.8 }, { t: 0.034, w: 0.037, h: 0.046, e: 2.8 }], { axis: 'y', linear: true, round: 0.0015 });
      if (p.back === 0) g.box(0, 0, -0.027, 0.034, 0.042, 0.016, 0.003); if (p.back === 1) { g.box(0, 0, -0.034, 0.027, 0.03, 0.03, 0.003); g.box(0, 0, -0.052, 0.033, 0.036, 0.014, 0.003); }
      if (p.back === 2) g.at({ z: -0.02 }, () => g.limb(spline([v3(0, 0, 0), v3(0, 0.001, -R * 0.35), v3(0, -0.012, -R * 0.85)], g.low ? 4 : 9), t => ({ w: 0.028 * (1 - t) + 0.0015, h: 0.032 * (1 - t) + 0.0015, e: 5 }), { normal: v3(0, 1, 0), seg: 12 })); });
    if (p.top) { blade(g, { y: y + 0.03, length: 0.13, width: 0.026, thick: 0.013, section: 'diamond', slot: 'head', profile: t => 1 - t }); }
    wrapMounts(two ? 0.13 : 0.075, y - 0.07, t => { const q = along(t); return { w: w * q.k, h: d * q.k, o: q.o, x: q.x, e: 2.2 }; }, { axis: 'y' }).forEach(c.mount);
    haftMounts(c, -p.below, w, d); if (two) anchor('hand_l_grip', [0, -p.below + 0.09, 0]); anchor('impact', [0, y, R]);
  },
});

weapon({
  id: 'blunt', label: 'Mace, hammer or club', family: 'Axes & blunt', hold: 'one', socket: 'hand_r_socket', carry: ['hip_r_socket', 'back_socket'], tags: 'mace knight cleric warhammer bat club morning star police baton survivor',
  params: [choice('head', 'Head', ['Flanged', 'Hammer and spike', 'Studded ball', 'Turned bat', 'Knotty club', 'Sledge', 'Baton']), slider('length', 'Length above the hand', 0.28, 0.85, 0.48, 'mm'), slider('below', 'Length below the hand', 0.07, 0.35, 0.11, 'mm'), slider('size', 'Head size', 0.7, 1.5, 1, 'x'), slider('count', 'Flanges or studs', 4, 9, 7, undefined, 1), choice('nails', 'Nails', ['No', 'Yes'])],
  slots: { head: { label: 'Head', mat: mat('satin') }, ...hf, nails: { label: 'Nails', mat: mat('iron') } },
  styles: {
    mace: { label: 'Flanged mace', era: 'medieval', params: { length: 0.44 }, mats: { haft: mat('satin', '#7d8185') } },
    warhammer: { label: 'War hammer', era: 'medieval', params: { head: 1, length: 0.56 } },
    morningstar: { label: 'Morning star', era: 'medieval', params: { head: 2, length: 0.58 }, mats: { head: mat('iron') } },
    sledge: { label: 'Sledgehammer', era: 'modern', params: { head: 5, length: 0.62, below: 0.24 }, mats: { head: mat('forged'), wrap: mat('rubber') }, fixed: ['head'] },
    bat: { label: 'Baseball bat', era: 'modern', params: { head: 3, length: 0.7, below: 0.13 }, mats: { head: mat('ash', '#b58a57'), haft: mat('ash', '#b58a57'), wrap: mat('cord', '#2a2a2c') }, fixed: ['head'] },
    wirebat: { label: 'Barbed-wire bat', era: 'modern', params: { head: 3, length: 0.7, below: 0.13 }, mats: { head: mat('oldwood', '#9a7a52'), haft: mat('oldwood', '#9a7a52'), wrap: mat('cord', '#6b2a22') }, fixed: ['head'], loadout: { wrap: 'barbed_wire' } },
    nailbat: { label: 'Nailed bat', era: 'modern', params: { head: 3, length: 0.7, below: 0.13, nails: 1 }, mats: { head: mat('oldwood', '#7d6044'), haft: mat('oldwood', '#7d6044'), wrap: mat('cord', '#6b2a22') }, fixed: ['head', 'nails'] },
    club: { label: 'Primitive club', era: 'ancient', params: { head: 4, length: 0.52 }, mats: { head: mat('oldwood'), haft: mat('oldwood') }, fixed: ['head'] },
    baton: { label: 'Police baton', era: 'modern', params: { head: 6, length: 0.42, below: 0.1 }, mats: { haft: mat('anodised', '#1c1d1f'), head: mat('anodised', '#1c1d1f'), wrap: mat('rubber') }, fixed: ['head'] },
  },
  build(c) {
    const { g, p, rng, anchor } = c, y = p.length, s = p.size, B = -p.below, k = p.head, two = p.below > 0.18; let w = 0.024, d = 0.027, body = (_: number): Cut => ({ w, h: d, e: 2.2 }), from = 0.115, to = y - (k === 1 ? 0.19 : 0.1 * s);
    if (k === 0) { w = d = 0.021; g.use('haft', { grain: 'y' }).lathe([[0, B], [0.0135, B], [0.0155, B + 0.004], [0.0105, B + 0.014], [0.0105, y - 0.03 * s], [0, y - 0.03 * s]], { axis: 'y' }); g.use('head', { grain: 'y' }).lathe([[0, y - 0.055 * s], [0.013, y - 0.055 * s], [0.0175, y - 0.048 * s], [0.0155, y - 0.04 * s], [0.0165, y + 0.035 * s], [0.0175, y + 0.043 * s], [0.0125, y + 0.052 * s], [0.0062, y + 0.066 * s], [0.0068, y + 0.072 * s], [0, y + 0.08 * s]], { axis: 'y' }); const n = Math.round(p.count); for (let i = 0; i < n; i++) g.at({ ry: i * 360 / n, y }, () => g.plate([[0.012, -0.044 * s], [0.026 * s, -0.036 * s, 0.006], [0.049 * s, -0.004 * s, 0.002], [0.043 * s, 0.018 * s, 0.01], [0.024 * s, 0.038 * s, 0.004], [0.012, 0.04 * s]], 0.0052, { bevel: 0.0016, taper: z => 1.25 - 0.5 * z / (0.049 * s) })); }
    else if (k === 3) { g.use('haft', { grain: 'y' }).lathe([[0, B], [0.022, B + 0.0005], [0.0245, B + 0.005], [0.023, B + 0.011], [0.015, B + 0.022], [0.0125, B + 0.05], [0.0128, 0.1], [0.0175, 0.25], [0.0265 * s, y * 0.66], [0.0325 * s, y * 0.86], [0.0332 * s, y - 0.035], [0.029 * s, y - 0.01], [0.016 * s, y - 0.0015], [0, y]], { axis: 'y', seg: g.low ? 10 : 28 }); w = d = 0.025; from = y * 0.55; to = y - 0.045; const P = [[0.1, 0.0128], [0.25, 0.0175], [y * 0.66, 0.0265 * s], [y * 0.86, 0.0325 * s], [y - 0.035, 0.0332 * s]]; body = t => { const i = Math.max(1, P.findIndex(q => q[0] >= t)), a = P[i - 1], b = P[i], r = a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); return { w: r * 2, h: r * 2, e: 2 }; }; }
    else if (k === 4) { const n = 7, pts = Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return { t: B + (y - B) * t, w: (0.027 + 0.05 * t ** 2.2 * s) * (1 + (rng.next() - 0.5) * 0.16), h: (0.029 + 0.052 * t ** 2.2 * s) * (1 + (rng.next() - 0.5) * 0.16), o: (rng.next() - 0.5) * 0.012, x: (rng.next() - 0.5) * 0.01 }; }); g.use('head', { grain: 'y' }).loft(pts, { axis: 'y', round: 0.012, steps: 5 }); body = loftAt(pts); from = y * 0.42; to = y - 0.03; for (let i = 0; i < 6; i++) { const a = i * 2.4 + rng.next(), t = 0.62 + i * 0.06, r = (0.027 + 0.05 * t ** 2.2 * s) / 2; g.sphere(Math.cos(a) * r * 0.8, B + (y - B) * t, Math.sin(a) * r * 0.8, 0.011 + rng.next() * 0.007, 1, 1.3, 1); } w = 0.028; d = 0.03; }
    else if (k === 6) { g.use('haft', { grain: 'y' }).lathe([[0, B], [0.0135, B], [0.0155, B + 0.003], [0.0155, 0.09], [0.0142, 0.094], [0.0112, 0.0945], [0.0112, y * 0.62], [0.0102, y * 0.625], [0.0082, y * 0.63], [0.0082, y - 0.012], [0, y - 0.012]], { axis: 'y' }); g.use('head').lathe([[0, y - 0.018], [0.0095, y - 0.018], [0.0108, y - 0.014], [0.0108, y - 0.004], [0.007, y], [0, y]], { axis: 'y' }); w = d = 0.0312; to = y * 0.6; body = () => ({ w: 0.0224, h: 0.0224, e: 2 }); }
    else {
      haft(c, B, y + (k === 2 ? 0 : 0.032 * s), w, d, { swell: 0.15 }); g.use('head', { grain: 'z' });
      if (k === 1) g.at({ y }, () => { g.loft([{ t: -0.026, w: 0.033, h: 0.042, e: 3 }, { t: 0.028, w: 0.033, h: 0.042, e: 3 }], { axis: 'y', linear: true, round: 0.002 }); g.box(0, 0.002, 0.034 * s, 0.024 * s, 0.026 * s, 0.045 * s, 0.003); g.loft([{ t: 0.052 * s, o: 0.002, w: 0.026 * s, h: 0.028 * s, e: 5 }, { t: 0.06 * s, o: 0.002, w: 0.036 * s, h: 0.038 * s, e: 5 }, { t: 0.076 * s, o: 0.002, w: 0.036 * s, h: 0.038 * s, e: 5 }], { linear: true, round: 0.0014 }); g.limb(spline([v3(0, 0.002, -0.012), v3(0, 0.004, -0.05 * s), v3(0, -0.014, -0.108 * s)], g.low ? 4 : 10), t => ({ w: 0.023 * (1 - t) + 0.0015, h: 0.027 * (1 - t) + 0.0015, e: 5 }), { normal: v3(0, 1, 0), seg: 12 }); g.use('head', { grain: 'y' }).lathe([[0, 0.026], [0.0105, 0.026], [0.0085, 0.036], [0, 0.105 * s]], { axis: 'y', seg: 4 }); g.both(() => { g.at({ x: 0.0145 }, () => g.plate([[-0.007, -0.17, 0.003], [0.007, -0.17, 0.003], [0.007, -0.01], [-0.007, -0.01]], 0.003, { bevel: 0.0008 })); for (const q of [-0.06, -0.11, -0.155]) g.pin(0.016, q, 0, 0.0034, 0.001, false); }); });
      if (k === 2) { const r = 0.046 * s; g.sphere(0, y + r * 0.5, 0, r); g.use('head', { grain: 'y' }).lathe([[0, y - 0.085 * s], [0.0165, y - 0.085 * s], [0.0185, y - 0.08 * s], [0.0175, y - 0.03 * s], [0.024, y - 0.012 * s], [0, y - 0.01 * s]], { axis: 'y' }); const n = Math.round(p.count) * 3; for (let i = 0; i < n; i++) { const v = 1 - (i + 0.5) / n * 1.62, q = Math.sqrt(Math.max(0, 1 - v * v)), a = i * 2.39996, dir = v3(Math.cos(a) * q, v, Math.sin(a) * q), o = v3(0, y + r * 0.5, 0); g.limb([o.clone().addScaledVector(dir, r * 0.9), o.clone().addScaledVector(dir, r * 1.08), o.clone().addScaledVector(dir, r * 1.62)], t => ({ w: 0.0135 * (1 - t) + 0.0008, h: 0.0135 * (1 - t) + 0.0008, e: 6 }), { seg: 4 }); } }
      if (k === 5) g.at({ y }, () => { g.loft([{ t: -0.088 * s, w: 0.054 * s, h: 0.056 * s, e: 5 }, { t: -0.078 * s, w: 0.062 * s, h: 0.064 * s, e: 5 }, { t: -0.03 * s, w: 0.058 * s, h: 0.06 * s, e: 4 }, { t: 0.03 * s, w: 0.058 * s, h: 0.06 * s, e: 4 }, { t: 0.078 * s, w: 0.062 * s, h: 0.064 * s, e: 5 }, { t: 0.088 * s, w: 0.054 * s, h: 0.056 * s, e: 5 }], { linear: true }); });
    }
    if (p.nails && (k === 3 || k === 4)) { g.use('nails'); for (let i = 0; i < 14; i++) { const a = i * 2.4 + rng.next() * 0.5, h = y * 0.6 + (i / 14) * y * 0.34, r = 0.032 * s, dir = v3(Math.cos(a), (rng.next() - 0.5) * 0.4, Math.sin(a)), o = v3(0, h, 0); g.sweep([o, o.clone().addScaledVector(dir, r * 1.5), o.clone().addScaledVector(dir, r * 2.25)], t => 0.0021 * (t > 0.9 ? 0.2 : 1), { seg: 6 }); g.sweep([o.clone().addScaledVector(dir, -r * 0.96), o.clone().addScaledVector(dir, -r * 1.04)], 0.0042, { seg: 8 }); } }
    if (k !== 6) { if (two) { wrap(g, B + 0.025, B + 0.16, w, d); wrap(g, 0, 0.09, w, d); } else wrap(g, k === 3 ? B + 0.03 : -0.055, k === 3 ? 0.13 : 0.06, w, d, 0.007); } else g.use('wrap', { pattern: 'ribs', size: 0.0042, grain: 'y' }).lathe([[0.0145, B + 0.008], [0.0166, B + 0.009], [0.0166, 0.086], [0.0145, 0.087]], { axis: 'y', ring: true });
    wrapMounts(from, to, body, { axis: 'y' }).forEach(c.mount);
    if (k !== 3 && k !== 4) haftMounts(c, B, w, d); if (two || k === 3) anchor('hand_l_grip', [0, B + 0.055, 0]); anchor('impact', [0, y, k === 1 || k === 5 ? 0.08 * s : 0.03]);
  },
});

// ================================================================ polearms
weapon({
  id: 'polearm', label: 'Spear or polearm', family: 'Polearms', hold: 'two', socket: 'hand_r_socket', carry: ['back_socket'], tags: 'spear pike halberd glaive trident guard soldier tribal lance naginata',
  params: [choice('head', 'Head', ['Leaf spear', 'Winged spear', 'Halberd', 'Glaive', 'Trident', 'Bill hook', 'Stone point']), slider('up', 'Shaft above the hand', 0.6, 1.5, 1.05, 'mm'), slider('down', 'Shaft below the hand', 0.4, 1.3, 0.8, 'mm'), slider('size', 'Head size', 0.7, 1.4, 1, 'x'), slider('shaft', 'Shaft thickness', 0.022, 0.036, 0.029, 'mm'), choice('langets', 'Side straps', ['No', 'Yes']), choice('tassel', 'Tassel', ['No', 'Yes'])],
  slots: { head: { label: 'Head', mat: mat('satin') }, ...hf, cloth: { label: 'Tassel', mat: mat('linen', '#7a1f1c') } },
  styles: {
    spear: { label: 'Infantry spear', era: 'medieval' }, winged: { label: 'Winged spear', era: 'medieval', params: { head: 1, langets: 1 } }, pike: { label: 'Long pike', era: 'gunpowder', params: { up: 1.5, down: 1.25, size: 0.75, langets: 1 }, fixed: ['up', 'down'] },
    halberd: { label: 'Halberd', era: 'medieval', params: { head: 2, langets: 1, shaft: 0.032 } }, glaive: { label: 'Glaive', era: 'medieval', params: { head: 3, langets: 1 } }, bill: { label: 'Bill hook', era: 'medieval', params: { head: 5, langets: 1 }, mats: { head: mat('forged') } },
    eastern: { label: 'Curved-blade polearm', era: 'medieval', params: { head: 3, size: 0.95, tassel: 1 }, mats: { haft: mat('ebony', '#3a1512'), head: mat('steel') } }, trident: { label: 'Trident', era: 'ancient', params: { head: 4 }, mats: { head: mat('bronze') } }, stone: { label: 'Stone-tipped spear', era: 'ancient', params: { head: 6, up: 0.95, down: 0.7, shaft: 0.026 }, mats: { head: mat('stone'), haft: mat('oldwood') }, fixed: ['head', 'langets'] },
  },
  build(c) {
    const { g, p, anchor, mount } = c, y = p.up, s = p.size, k = p.head, r = p.shaft, stone = k === 6; const along = haft(c, -p.down, stone ? y + 0.05 : y - 0.015, r, r * 1.06, { rough: stone ? 1 : 0 }); let tip = y + 0.28 * s, side = 0;
    if (!stone) { g.use('head', { grain: 'y' }).lathe([[0, y - 0.075], [r / 2 + 0.002, y - 0.075], [r / 2 + 0.0034, y - 0.068], [r / 2 + 0.0026, y - 0.06], [r / 2 + 0.0022, y - 0.01], [0.0098, y + 0.052], [0, y + 0.052]], { axis: 'y' }); g.lathe([[0, -p.down - 0.075], [0.0035, -p.down - 0.07], [r / 2 + 0.002, -p.down + 0.005], [r / 2 + 0.0024, -p.down + 0.045], [r / 2, -p.down + 0.05], [0, -p.down + 0.05]], { axis: 'y' }); }
    const B = y + 0.04;
    if (k < 2) blade(g, { y: B, length: (k ? 0.3 : 0.24) * s, width: (k ? 0.052 : 0.058) * s, thick: 0.013, slot: 'head', section: 'diamond', profile: t => (t < 0.28 ? 0.32 + 0.68 * Math.sin(t / 0.28 * Math.PI / 2) ** 1.4 : Math.max(0, 1 - ((t - 0.28) / 0.72) ** 1.35)), distal: 0.5 });
    if (k === 1) for (const q of [-1, 1]) g.use('head').plate([[q * 0.008, y - 0.012], [q * 0.075 * s, y + 0.03 * s, 0.003], [q * 0.068 * s, y + 0.038 * s, 0.003], [q * 0.012, y + 0.018, 0.008]], 0.0072, { bevel: 0.0022 });
    if (k === 2) { blade(g, { y: B, length: 0.33 * s, width: 0.03 * s, thick: 0.015, slot: 'head', section: 'diamond', profile: t => (t < 0.1 ? 0.7 + 3 * t : 1 - (t - 0.1) / 0.9) }); const R = 0.19 * s; g.at({ y: y - 0.01 }, () => { axeBlade(g, [-0.062 * s, 0.05 * s], arc(g, R * 0.92, -0.135 * s, 0.11 * s, R * 0.1, R * 0.88), 0.0155, { flare: 1.9 }); g.use('head').plate([[-0.008, -0.045 * s], [-0.05 * s, -0.038 * s, 0.03], [-0.145 * s, -0.075 * s], [-0.07 * s, 0.012 * s, 0.05], [-0.008, 0.04 * s]], 0.014, { bevel: 0.003, taper: z => 1.05 + z / (0.17 * s) }); }); tip = B + 0.33 * s; side = R; }
    if (k === 3) { blade(g, { y: B - 0.004, length: 0.5 * s, width: 0.052 * s, thick: 0.0085, slot: 'head', section: 'singleFuller', fullerTo: 0.6, profile: t => (t < 0.12 ? 0.6 + 0.4 * t / 0.12 : t < 0.62 ? 1 + 0.25 * Math.sin((t - 0.12) / 0.5 * Math.PI / 2) : 1.25 * Math.max(0, 1 - ((t - 0.62) / 0.38) ** 2)), curve: t => 0.012 * s * Math.sin(t * 2) - 0.055 * s * t * t }); tip = B + 0.5 * s; g.use('head').loft([{ t: y + 0.028, w: 0.032, h: 0.05, e: 2.6 }, { t: y + 0.036, w: 0.032, h: 0.05, e: 2.6 }], { axis: 'y', linear: true, round: 0.002 }); }
    if (k === 4) { const pr = (z: number, L: number) => { blade(g, { y: B + 0.08 * s + (z ? 0 : 0.01), length: L, width: 0.024 * s, thick: 0.012, slot: 'head', section: 'diamond', profile: t => (t < 0.55 ? 0.42 : t < 0.68 ? 0.42 + 0.58 * (t - 0.55) / 0.13 : 1 - (t - 0.68) / 0.32), curve: () => z }); }; pr(0, 0.24 * s); pr(0.068 * s, 0.2 * s); pr(-0.068 * s, 0.2 * s); g.use('head').limb(spline([v3(0, B + 0.085 * s, -0.068 * s), v3(0, B + 0.045 * s, -0.058 * s), v3(0, B + 0.018 * s, 0), v3(0, B + 0.045 * s, 0.058 * s), v3(0, B + 0.085 * s, 0.068 * s)], g.low ? 8 : 24), t => ({ w: 0.013 + 0.005 * Math.sin(t * Math.PI), h: 0.011 + 0.006 * Math.sin(t * Math.PI), e: 3 }), { normal: v3(1, 0, 0).cross(v3(0, 0, 1)) }); g.rod(B, B + 0.095 * s, 0.0095, 0.006, { axis: 'y' }); tip = B + 0.33 * s; }
    if (k === 5) { blade(g, { y: B, length: 0.3 * s, width: 0.028 * s, thick: 0.013, slot: 'head', section: 'diamond', profile: t => 1 - t * 0.98, curve: t => -0.01 * t }); g.at({ y }, () => { g.use('head').plate([[0.0, 0.03], [0.034 * s, 0.03], [0.05 * s, 0.12 * s, 0.03], [0.085 * s, 0.185 * s, 0.03], [0.15 * s, 0.16 * s], [0.115 * s, 0.215 * s, 0.03], [0.05 * s, 0.225 * s, 0.03], [0.0, 0.15 * s, 0.04], [-0.012, 0.06 * s]], 0.011, { bevel: 0.0032 }); g.use('head').plate([[-0.006, 0.075 * s], [-0.1 * s, 0.094 * s], [-0.006, 0.11 * s]], 0.01, { bevel: 0.002 }); }); tip = B + 0.3 * s; side = 0.15 * s; }
    if (stone) { blade(g, { y: y + 0.012, length: 0.15 * s, width: 0.055 * s, thick: 0.013, slot: 'head', section: 'lens', profile: t => (t < 0.3 ? 0.34 : t < 0.45 ? 0.34 + 0.66 * Math.sin((t - 0.3) / 0.15 * Math.PI / 2) : Math.cos((t - 0.45) / 0.55 * Math.PI / 2) ** 0.75) }); g.use('wrap', { pattern: 'spiral', size: 0.005, grain: 'y' }).loft([{ t: y - 0.05, w: r + 0.007, h: r + 0.009 }, { t: y + 0.02, w: r + 0.011, h: r + 0.014 }, { t: y + 0.056, w: r + 0.004, h: r + 0.012 }], { axis: 'y', round: 0.002 }); tip = y + 0.16 * s; }
    if (p.langets && !stone) { g.use('head').both(() => { g.at({ x: r / 2 + 0.0008 }, () => g.plate([[-0.0065, y - 0.3, 0.004], [0.0065, y - 0.3, 0.004], [0.0065, y - 0.05], [-0.0065, y - 0.05]], 0.0028, { bevel: 0.0007 })); for (const q of [0.1, 0.18, 0.26]) g.pin(r / 2 + 0.002, y - q, 0, 0.003, 0.0009, false); }); }
    if (p.tassel) { for (let i = 0; i < (g.low ? 8 : 26); i++) { const a = i * 2.4, q = r / 2 + 0.003; g.use('cloth', { grain: 'y' }).sweep([v3(Math.cos(a) * q, y - 0.055, Math.sin(a) * q), v3(Math.cos(a) * q * 1.9, y - 0.085, Math.sin(a) * q * 1.9), v3(Math.cos(a) * q * 1.75, y - 0.15 - (i % 5) * 0.007, Math.sin(a) * q * 1.75)], 0.0023, { seg: 5 }); } }
    wrap(g, -0.075, 0.075, r, r * 1.06, 0.0085, along);
    wrapMounts(Math.max(0.1, y - 0.6), y - 0.36, t => { const q = along(t); return { w: r * q.k, h: r * 1.06 * q.k, o: q.o, x: q.x, e: 2.2 }; }, { axis: 'y' }).forEach(mount); mount({ id: 'pennant', label: 'Below the head', kind: 'haft', pos: [0, y - (p.langets ? 0.33 : 0.11), 0], host: { r: r / 2 } }); anchor('hand_l_grip', [0, 0.42, 0]); anchor('blade_tip', [0, tip, 0]); if (side) anchor('impact', [0, y, side]);
  },
});

// ================================================================ staves
weapon({
  id: 'staff', label: 'Staff', family: 'Staves', hold: 'two', socket: 'hand_r_socket', carry: ['back_socket', 'back_l_socket'], tags: 'wizard mage monk walking pilgrim druid quarterstaff shaman sceptre',
  params: [slider('up', 'Above the hand', 0.35, 1.1, 0.78, 'mm'), slider('down', 'Below the hand', 0.3, 1.0, 0.85, 'mm'), slider('thick', 'Thickness', 0.02, 0.042, 0.029, 'mm'), slider('gnarl', 'Gnarled', 0, 1, 0.3), choice('ferrule', 'Metal ends', ['No', 'Yes'], 1), choice('wrapped', 'Grip wrap', ['No', 'Yes'], 1)],
  slots: { ...hf, haft: { label: 'Staff', mat: mat('walnut', '#5c3a22') }, metal: { label: 'Metal', mat: mat('iron') } },
  styles: {
    quarter: { label: 'Quarterstaff', era: 'medieval', params: { gnarl: 0, up: 0.8, down: 0.9 }, mats: { haft: mat('ash') }, loadout: {} }, wizard: { label: "Scholar's staff", era: 'medieval', params: { gnarl: 0.6 }, loadout: { head: 'staff_claw' } }, crook: { label: "Shepherd's crook", era: 'medieval', params: { gnarl: 0.15, ferrule: 0 }, mats: { haft: mat('ash', '#8d6b45') }, loadout: { head: 'staff_crook' } },
    druid: { label: 'Rootwood staff', era: 'ancient', params: { gnarl: 1, ferrule: 0, thick: 0.033 }, mats: { haft: mat('oldwood') }, loadout: { head: 'staff_roots' } }, ceremonial: { label: 'Ceremonial staff', era: 'medieval', params: { gnarl: 0, thick: 0.027 }, mats: { haft: mat('ebony'), metal: mat('gold') }, loadout: { head: { type: 'staff_finial', mats: { metal: mat('gold') } } } },
  },
  build(c) {
    const { g, p, rng, mount, anchor } = c, w = p.thick; const along = haft(c, -p.down, p.up, w, w, { rough: p.gnarl * 1.6 });
    if (p.gnarl > 0.25) for (let i = 0; i < Math.round(p.gnarl * 9); i++) { const y = -p.down * 0.85 + rng.next() * (p.up + p.down * 0.85) * 0.95, a = rng.next() * 7; if (Math.abs(y) < 0.1 && p.wrapped) continue; g.use('haft', { grain: 'y' }).sphere(Math.cos(a) * w * 0.33, y, Math.sin(a) * w * 0.33, w * (0.24 + rng.next() * 0.14), 1, 1.7, 1); }
    if (p.ferrule) { g.use('metal', { grain: 'y' }).lathe([[0, -p.down - 0.016], [w * 0.36, -p.down - 0.014], [w * 0.6, -p.down], [w * 0.63, -p.down + 0.05], [w * 0.6, -p.down + 0.054], [0, -p.down + 0.054]], { axis: 'y' }); g.lathe([[0, p.up - 0.05], [w * 0.6, p.up - 0.05], [w * 0.64, p.up - 0.046], [w * 0.64, p.up - 0.004], [w * 0.5, p.up + 0.006], [0, p.up + 0.006]], { axis: 'y' }); }
    if (p.wrapped) wrap(g, -0.085, 0.085, w, w, 0.009, along); wrapMounts(Math.max(0.1, p.up - 0.34), p.up - 0.12, t => { const q = along(t); return { w: w * q.k, h: w * q.k, o: q.o, x: q.x, e: 2.2 }; }, { axis: 'y' }).forEach(mount); mount({ id: 'head', label: 'Top of the staff', kind: 'staff_head', pos: [0, p.up, 0], host: { r: w / 2 } }); mount({ id: 'pennant', label: 'Below the head', kind: 'haft', pos: [0, p.up - 0.09, 0], host: { r: w / 2 } }); anchor('hand_l_grip', [0, 0.38, 0]); anchor('cast_point', [0, p.up + 0.12, 0]);
  },
});
