/** Things from the shed and the kitchen that end up as weapons. Held like the other melee weapons: origin in the palm, +Y up, working side towards +Z. */
import { blade } from '../blade';
import { mat } from '../materials';
import { wrapMounts } from '../sleeve';
import { spline, v3, type P2 } from '../mesh';
import { slides } from '../motion';
import { choice, slider, weapon } from '../registry';

const held = { hold: 'one' as const, socket: 'hand_r_socket' as const, carry: ['back_socket' as const, 'hip_l_socket' as const] };

weapon({
  id: 'crowbar', label: 'Crowbar', family: 'Axes & blunt', ...held, tags: 'tool improvised survivor pry burglar zombie street worker',
  params: [slider('length', 'Length', 0.36, 0.95, 0.62, 'mm'), slider('thick', 'Thickness', 0.014, 0.026, 0.0195, 'mm'), slider('hook', 'Hook', 0.7, 1.5, 1, 'x'), choice('bar', 'Bar', ['Six-sided', 'Round'])],
  slots: { bar: { label: 'Bar', mat: mat('paint', '#9c2420') }, ends: { label: 'Ends', mat: mat('forged') } },
  styles: { painted: { label: 'Crowbar', era: 'modern' }, black: { label: 'Black wrecking bar', era: 'coldwar', params: { length: 0.76, thick: 0.022 }, mats: { bar: mat('iron') } }, blue: { label: 'Short pry bar', era: 'modern', params: { length: 0.42, thick: 0.017 }, mats: { bar: mat('paint', '#28527a') } } },
  mass: p => 7800 * 0.83 * p.thick ** 2 * p.length * 1.12,
  build({ g, p, mount, anchor }) {
    const L = p.length, t = p.thick, b = -L * 0.3, top = b + L, h = p.hook * 0.036, seg = p.bar ? (g.low ? 8 : 14) : 6;
    // one bent bar in three pieces: straight and painted in the middle, bare and flattened at both ends
    g.use('bar', { grain: 'y' }).limb([v3(0, b + 0.05, 0), v3(0, 0, 0), v3(0, top - h - 0.012, 0)], () => ({ w: t, h: t, e: 2 }), { normal: v3(1, 0, 0), seg });
    const flat = (from: number) => (u: number) => { const q = Math.max(0, (u - from) / (1 - from)); return { w: t * (1.003 - 0.82 * q), h: t * (1.003 + 0.55 * q), e: 2 + q * 3 }; };
    g.use('ends', { grain: 'y' }).limb(spline([v3(0, top - h - 0.016, 0), v3(0, top - h * 0.55, h * 0.1), v3(0, top - 0.004, h * 0.75), v3(0, top - h * 0.1, h * 1.75), v3(0, top - h * 0.85, h * 2.45), v3(0, top - h * 1.35, h * 2.75)], g.low ? 8 : 24), flat(0.5), { normal: v3(1, 0, 0), seg });
    g.limb(spline([v3(0, b + 0.054, 0), v3(0, b + 0.036, 0.0005), v3(0, b + 0.016, 0.005), v3(0, b, 0.013)], g.low ? 5 : 12), flat(0.15), { normal: v3(1, 0, 0), seg });
    // the notch for pulling nails
    g.use('dark').at({ y: top - h * 1.2, z: h * 2.68, rx: -30 }, () => g.box(0, 0, 0, t * 0.26, h * 0.42, t * 0.62, 0));
    wrapMounts(0.07, top - h - 0.04, () => ({ w: t, h: t, e: 2 }), { axis: 'y' }).forEach(mount); anchor('blade_tip', [0, top - h * 1.35, h * 2.75]);
  },
});

weapon({
  id: 'pipe_wrench', label: 'Pipe wrench', family: 'Axes & blunt', ...held, tags: 'tool plumber mechanic improvised survivor heavy spanner',
  params: [slider('length', 'Length', 0.3, 0.75, 0.46, 'mm'), slider('head', 'Head', 0.8, 1.3, 1, 'x'), slider('open', 'Jaw opening', 0, 1, 0.45, 'x')],
  slots: { body: { label: 'Handle', mat: mat('paint', '#a02a22') }, jaw: { label: 'Jaws', mat: mat('forged', '#77787a') }, nut: { label: 'Nut', mat: mat('satin') } },
  styles: { red: { label: 'Pipe wrench', era: 'modern' }, old: { label: 'Old iron pipe wrench', era: 'wartime', params: { length: 0.56, head: 1.1 }, mats: { body: mat('iron'), nut: mat('iron', '#55534f') } }, alloy: { label: 'Light alloy pipe wrench', era: 'modern', params: { length: 0.6 }, mats: { body: mat('alloy') } } },
  mass: (p, s) => (s === 'alloy' ? 0.62 : 1) * 12.5 * p.length ** 2 * (0.7 + 0.3 * p.head),
  build({ g, p, part, anchor }) {
    const k = p.head, L = p.length, b = -0.075 - (L - 0.3) * 0.12, y = b + L - 0.115 * k, w = 0.021 * k, gap = 0.012 + 0.03 * p.open * k;
    // I-beam handle that widens towards the head
    const o: P2[] = [[-0.015, b, 0.01], [0.015, b, 0.01], [0.0135, b + 0.05, 0.03], [0.0165, y - 0.06, 0.02], [0.03 * k, y - 0.004, 0.01], [0.03 * k, y + 0.03 * k, 0.003], [-0.026 * k, y + 0.03 * k, 0.006], [-0.028 * k, y, 0.02], [-0.0145, y - 0.07, 0.03], [-0.0135, b + 0.05, 0.03]];
    g.use('body', { grain: 'y' }).plate(o, w * 0.5, { bevel: 0.0014, holes: [[[-0.0055, b + 0.012, 0.005], [0.0055, b + 0.012, 0.005], [0.0055, b + 0.024, 0.005], [-0.0055, b + 0.024, 0.005]]] });
    for (const s of [-1, 1]) g.sweep([v3(0, b + 0.012, s * 0.0135), v3(0, b + 0.05, s * 0.0128), v3(0, y - 0.065, s * 0.0148), v3(0, y - 0.006, s * 0.026 * k)], { w: w * 0.98, h: 0.0052 }, { normal: v3(0, 0, 1) }); g.box(0, b + 0.004, 0, w * 0.98, 0.009, 0.026, 0.003);
    // housing the hook jaw slides through, and the fixed heel jaw in front of it
    g.box(0, y + 0.016 * k, -0.006 * k, w * 1.5, 0.026 * k, 0.05 * k, 0.003); g.use('jaw', { grain: 'x' }).plate([[-0.004 * k, y + 0.026 * k], [0.034 * k, y + 0.026 * k], [0.037 * k, y + 0.043 * k, 0.002], [-0.004 * k, y + 0.043 * k, 0.002]], w, { bevel: 0.0012 });
    const teeth = (h: typeof g, z0: number, z1: number, at: number, dir: number) => { if (!h.low) for (let z = z0; z < z1 - 0.002; z += 0.0042 * k) h.plate([[z, at], [z + 0.004 * k, at], [z + 0.001 * k, at + dir * 0.0026 * k]], w * 0.97, { bevel: 0 }); }; teeth(g, 0, 0.035 * k, y + 0.0425 * k, 1);
    g.use('nut', { pattern: 'ribs', size: 0.0032, grain: 'y' }).at({ z: -0.013 * k }, () => g.lathe([[0, y - 0.02 * k], [0.0155 * k, y - 0.02 * k], [0.017 * k, y - 0.0185 * k], [0.017 * k, y + 0.0015 * k], [0.0155 * k, y + 0.003 * k], [0, y + 0.003 * k]], { axis: 'y' }));
    part('jaw', [0, y + 0.043 * k + gap, 0], h => { const u = 0.0215 * k, low = -0.043 * k - gap; h.use('jaw', { grain: 'y' }).plate([[-0.022 * k, low - 0.055 * k, 0.002], [-0.0045 * k, low - 0.055 * k, 0.002], [-0.0045 * k, 0, 0.003], [0.036 * k, 0, 0.001], [0.041 * k, 0.006 * k, 0.003], [0.036 * k, u, 0.01], [-0.012 * k, u * 1.45, 0.014], [-0.022 * k, u * 0.9, 0.01]], w * 0.8, { bevel: 0.0014 }); teeth(h, -0.001 * k, 0.035 * k, 0.0005, -1); }, [slides('open', [0, 1, 0], +(0.042 * k - gap).toFixed(4))]);
    anchor('blade_tip', [0, y + 0.06 * k + gap, 0.03 * k]);
  },
});

weapon({
  id: 'pipe', label: 'Metal pipe', family: 'Axes & blunt', ...held, tags: 'tube plumbing improvised street survivor zombie gang club',
  params: [slider('length', 'Length', 0.4, 1.1, 0.72, 'mm'), slider('thick', 'Thickness', 0.02, 0.042, 0.03, 'mm'), choice('end', 'End', ['Thread', 'Coupling', 'Elbow', 'Valve']), choice('tape', 'Grip', ['Bare', 'Taped'])],
  slots: { pipe: { label: 'Pipe', mat: mat('forged', '#7d7f80') }, fitting: { label: 'Fitting', mat: mat('castmetal') }, tape: { label: 'Tape', mat: mat('cord', '#26272a') }, wheel: { label: 'Valve wheel', mat: mat('paint', '#a5281f') } },
  styles: { plain: { label: 'Metal pipe', era: 'modern', params: { end: 1 } }, elbow: { label: 'Pipe with an elbow', era: 'modern', params: { end: 2, tape: 1 } }, valve: { label: 'Pipe with a valve', era: 'modern', params: { end: 3, tape: 1, length: 0.66 } }, copper: { label: 'Copper pipe', era: 'modern', params: { end: 0, thick: 0.027, length: 0.8 }, mats: { pipe: mat('brass', '#a5643c'), fitting: mat('brass', '#a5643c') } } },
  mass: p => 7800 * Math.PI * p.thick * 0.0031 * p.length * 1.08 + (p.end > 1 ? 0.3 : p.end ? 0.12 : 0),
  build({ g, p, mount, anchor }) {
    const R = p.thick / 2, L = p.length, b = -Math.min(0.2, L * 0.24), top = b + L, bore = R - 0.0031, o = { axis: 'y' as const }, S = g.seg(R);
    g.use('pipe', { grain: 'y' }).pipe(b, top - 0.018, R, bore, o); const thread = (y0: number, y1: number) => g.use('pipe', { pattern: 'ribs', size: 0.0022, grain: 'y' }).pipe(y0, y1, R * 0.965, bore, o); thread(top - 0.0185, top); g.use('fitting');
    const six = g.low ? 6 : 8;
    if (p.end === 1) { g.pipe(top - 0.02, top + 0.02, R * 1.3, R * 0.9, { ...o, seg: S }); for (const y of [top - 0.02, top + 0.013]) g.pipe(y, y + 0.007, R * 1.42, R * 0.92, { ...o, seg: S }); }
    if (p.end === 2) { g.pipe(top - 0.018, top - 0.008, R * 1.45, R * 0.9, { ...o, seg: S }); const r = R * 1.9; g.sweep(Array.from({ length: g.low ? 5 : 11 }, (_, i, l = g.low ? 4 : 10) => { const a = (i / l) * Math.PI / 2; return v3(0, top - 0.01 + Math.sin(a) * r, r - Math.cos(a) * r); }), R * 1.25, { seg: S }); g.at({ y: top - 0.01 + r }, () => { g.pipe(r - 0.004, r + 0.008, R * 1.45, bore, { depth: 0.02, seg: S }); g.use('pipe').pipe(r + 0.006, r + 0.04, R, bore, { depth: 0.03, seg: S }); }); }
    if (p.end === 3) { g.at({ y: top + 0.004 }, () => { g.sphere(0, 0, 0, R * 1.6); g.rod(-R * 2.4, R * 2.4, R * 1.12, R * 1.12, { seg: S }); g.rod(R * 2.0, R * 2.6, R * 1.4, R * 1.4, { seg: six }); g.rod(-R * 2.6, -R * 2.0, R * 1.4, R * 1.4, { seg: six }); }); g.rod(top, top + R * 3.1, R * 0.62, R * 0.5, o); g.use('wheel').at({ y: top + R * 3.1 }, () => { const w = R * 2.5; g.torus(w, R * 0.26, { axis: 'y' }); g.rod(-R * 0.35, R * 0.45, R * 0.7, R * 0.6, o); for (let i = 0; i < 4; i++) g.at({ ry: i * 90 + 45 }, () => g.rod(0, w, R * 0.24, R * 0.2, { seg: 6 })); }); }
    if (p.tape) g.use('tape', { pattern: 'spiral', size: 0.016, grain: 'y' }).lathe([[R * 0.98, b + 0.012], [R + 0.0016, b + 0.013], [R + 0.0021, 0], [R + 0.0016, 0.085], [R * 0.98, 0.086]], { ...o, ring: true });
    wrapMounts(0.1, top - 0.04, () => ({ w: R * 2, h: R * 2, e: 2 }), { axis: 'y' }).forEach(mount); anchor('blade_tip', [0, top + (p.end > 1 ? R * 2.5 : 0.01), 0]);
  },
});

weapon({
  id: 'shovel', label: 'Shovel', family: 'Axes & blunt', hold: 'two', socket: 'hand_r_socket', carry: ['back_socket'], tags: 'spade tool garden trench digging improvised survivor farmer gravedigger',
  params: [slider('shaft', 'Shaft', 0.3, 1.1, 0.74, 'mm'), slider('blade', 'Blade length', 0.16, 0.32, 0.27, 'mm'), slider('width', 'Blade width', 0.12, 0.25, 0.2, 'mm'), choice('tip', 'Tip', ['Pointed', 'Square']), choice('handle', 'Handle', ['Plain', 'T-bar', 'D-grip'])],
  slots: { blade: { label: 'Blade', mat: mat('forged') }, shaft: { label: 'Shaft', mat: mat('ash') }, grip: { label: 'Handle', mat: mat('ash') } },
  styles: { round: { label: 'Shovel', era: 'modern', params: { handle: 2 } }, spade: { label: 'Garden spade', era: 'modern', params: { tip: 1, handle: 1, blade: 0.28, width: 0.18 }, mats: { blade: mat('satin') } }, trench: { label: 'Trench spade', era: 'wartime', params: { shaft: 0.4, blade: 0.2, width: 0.15, handle: 0 }, mats: { blade: mat('paint', '#4b5136') } }, long: { label: "Gravedigger's shovel", era: 'frontier', params: { shaft: 1.05, handle: 0 }, mats: { shaft: mat('oldwood'), grip: mat('oldwood'), blade: mat('iron') } } },
  mass: p => 0.55 + 0.9 * p.shaft + 7800 * 0.0019 * p.blade * p.width * 0.95,
  build({ g, p, mount, anchor }) {
    const S = p.shaft, B = p.blade, W = p.width, long = S > 0.55, b = -S * (long ? 0.42 : 0.3), y = b + S, d = 0.031, top = p.handle ? b + 0.1 : b;
    g.use('shaft', { grain: 'y' }).loft([{ t: top, w: d, h: d, e: 2.1 }, { t: 0, w: d * 1.02, h: d * 1.02, e: 2.1 }, { t: y - 0.02, w: d * 1.06, h: d * 1.06, e: 2.1 }], { axis: 'y', round: 0.004, steps: 2 });
    if (p.handle === 1) { g.use('grip', { grain: 'x' }).at({ y: b + 0.012 }, () => g.lathe([[0, -0.066], [0.012, -0.066], [0.0155, -0.06], [0.0165, 0], [0.0155, 0.06], [0.012, 0.066], [0, 0.066]], { axis: 'x' })); g.use('blade').rod(b + 0.004, b + 0.112, 0.0182, 0.0178, { axis: 'y' }); }
    if (p.handle === 2) { g.use('grip', { grain: 'x' }).at({ y: b + 0.01 }, () => g.rod(-0.056, 0.056, 0.0145, 0.0145, { axis: 'x', bevel: 0.002 })); g.use('blade').sweep(spline([v3(-0.05, b + 0.004, 0), v3(-0.052, b + 0.035, 0), v3(-0.026, b + 0.076, 0), v3(0, b + 0.093, 0), v3(0.026, b + 0.076, 0), v3(0.052, b + 0.035, 0), v3(0.05, b + 0.004, 0)], g.low ? 8 : 26), 0.0072); g.rod(b + 0.084, b + 0.15, 0.0185, 0.0178, { axis: 'y' }); }
    // socket, then the dished blade: a thin shell whose rows get narrower towards the tip
    g.use('blade', { grain: 'y' }).loft([{ t: y - 0.11, w: d * 1.18, h: d * 1.18, e: 2.1 }, { t: y - 0.02, w: d * 1.2, h: d * 1.2, e: 2.1 }, { t: y + 0.05, o: -0.004, w: d * 0.95, h: d * 0.62, e: 2.1 }, { t: y + 0.11, o: -0.0075, w: d * 0.4, h: d * 0.16, e: 2 }], { axis: 'y', steps: 3 }); g.pin(d * 0.59, y - 0.075, 0, 0.004, 0.001, false);
    const n = g.low ? 6 : 14, m = g.low ? 6 : 12, h = 0.0021, half = (u: number) => W / 2 * (p.tip ? 1 - 0.07 * u : u < 0.5 ? 1 : Math.sqrt(Math.max(0.0009, 1 - ((u - 0.5) / 0.5) ** 2.2))), rise = (u: number, v: number) => (0.021 * v * v - 0.008) * (1 - 0.5 * u) + 0.012 * (1 - u) ** 6 + 0.016 * u * u;
    g.skin(Array.from({ length: n + 1 }, (_, i) => { const u = p.tip ? i / n : 1 - (1 - i / n) ** 1.6, w = half(u), at = (v: number, s: number) => v3(v * w, y + 0.012 + u * B, rise(u, v * w * 2 / W) + s * h / 2 * (1 - 0.6 * u)); return [...Array.from({ length: m + 1 }, (_, k) => at(k / m * 2 - 1, 1)), ...Array.from({ length: m + 1 }, (_, k) => at(1 - k / m * 2, -1))]; }));
    // rolled treads for the foot
    g.both(() => g.sweep([v3(d * 0.5, y + 0.012, 0.0045), v3(W * 0.3, y + 0.012, 0.0085), v3(W * 0.5 - 0.002, y + 0.0125, 0.025)], 0.0036, { seg: 6 }));
    wrapMounts(0.07, Math.min(y - 0.13, 0.26), () => ({ w: d * 1.04, h: d * 1.04, e: 2.1 }), { axis: 'y' }).forEach(mount); anchor('hand_l_grip', [0, long ? Math.min(y - 0.13, 0.3) : Math.min(y - 0.12, 0.16), 0]); anchor('blade_tip', [0, y + 0.012 + B, 0.02]);
  },
});

weapon({
  id: 'knife_kitchen', label: 'Kitchen knife', family: 'Knives', hold: 'one', socket: 'hand_r_socket', carry: ['hip_l_socket'], tags: 'chef cook butcher cleaver improvised survivor slasher household',
  params: [slider('length', 'Blade length', 0.08, 0.32, 0.21, 'mm'), slider('width', 'Blade width', 0.018, 0.1, 0.046, 'mm'), slider('grip', 'Handle length', 0.095, 0.135, 0.118, 'mm'), choice('shape', 'Blade', ['Chef', 'Cleaver', 'Slicer']), choice('handle', 'Handle', ['Riveted scales', 'Moulded'])],
  slots: { blade: { label: 'Blade', mat: mat('satin', '#b3b7ba') }, grip: { label: 'Handle', mat: mat('ebony') }, rivet: { label: 'Rivets', mat: mat('satin') } },
  styles: { chef: { label: 'Kitchen knife', era: 'modern' }, cleaver: { label: 'Butcher cleaver', era: 'modern', params: { shape: 1, length: 0.18, width: 0.088 }, mats: { grip: mat('walnut') } }, paring: { label: 'Small kitchen knife', era: 'modern', params: { length: 0.1, width: 0.021, grip: 0.1, handle: 1 }, mats: { grip: mat('polymer', '#8a2622') } }, slicer: { label: 'Carving knife', era: 'modern', params: { shape: 2, length: 0.27, width: 0.031 }, mats: { grip: mat('beech') } } },
  mass: p => 0.07 + 7800 * p.length * p.width * (p.shape === 1 ? 0.0031 : 0.0013),
  build({ g, p, anchor }) {
    const top = 0.056, b = top - p.grip, L = p.length, W = p.width, clv = p.shape === 1, thick = clv ? 0.0042 : 0.0023, back = 0.0125, heel = W - back;
    // the back of the blade runs on from the handle; the edge hangs below it, towards +Z
    const tip = [0.3, 0.97, 0.72][p.shape], prof = (t: number) => (t < tip ? 1 : clv ? 1 - 0.06 * (t - tip) / (1 - tip) : Math.max(0, 1 - ((t - tip) / (1 - tip)) ** (p.shape ? 2 : 1.75))), share = clv ? 0 : -0.36;
    blade(g, { y: top + 0.012, length: L, width: W, thick, section: 'single', profile: prof, curve: t => (heel - back) / 2 + share * W * (1 - prof(t)), distal: clv ? 0.9 : 0.4, upright: true });
    g.use('blade', { grain: 'y' }).plate([[-back, top - 0.006], [0.0085, top - 0.006], [0.0095, top + 0.006, 0.004], [Math.max(0.0095, heel * 0.62), top + 0.0135], [-back, top + 0.0135]], thick * 1.05, { bevel: 0.0004 });
    const o: P2[] = [[-0.0125, top, 0.002], [0.0095, top, 0.004], [0.0105, top - 0.03, 0.02], [0.0125, b + 0.03, 0.02], [0.0175, b + 0.006, 0.007], [0.009, b - 0.003, 0.008], [-0.0105, b + 0.002, 0.008], [-0.0135, b + 0.045, 0.04]];
    if (p.handle) g.use('grip', { grain: 'y' }).plate(o, 0.0185, { bevel: 0.006, round: true });
    else { g.use('blade').plate(o, thick * 1.05, { bevel: 0.0004 }); g.use('grip', { grain: 'y' }).both(() => g.at({ x: thick / 2 + 0.0039 }, () => g.plate(o.map(([z, y, r]) => [z * 0.985, y === top ? y - 0.0015 : y + 0.0002, r] as P2), 0.0078, { bevel: 0.0036, round: true }))); g.use('rivet').both(() => { for (const q of [0.18, 0.5, 0.8]) g.pin(thick / 2 + 0.0078, b + p.grip * q, -0.001, 0.0032, 0.0004, false); }); }
    anchor('blade_base', [0, top + 0.012, 0]); anchor('blade_tip', [0, top + 0.012 + L, clv ? heel : (heel - back) / 2 + share * W]);
  },
});
