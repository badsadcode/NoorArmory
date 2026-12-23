/** More to hold, to light and to feed: grips, lasers, stocks, magazines. Frames as in barrel.ts (rails: +Y away from the weapon), stocks.ts (they extend along -Z) and feed.ts (they hang along -Y). */
import { mat } from '../materials';
import { spline, v3 } from '../mesh';
import { slides, turns } from '../motion';
import { attachment, choice, slider } from '../registry';
import type { Era } from '../types';
import { body, railClamp } from './optics';
import { buttpad, tube } from './stocks';

const RECENT: Era[] = ['modern', 'coldwar'], poly = { label: 'Body', mat: mat('polymer') }, pad = { label: 'Butt pad', mat: mat('rubber') }, metal = { label: 'Metal parts', mat: mat('anodised', '#26282a') }, lensSlot = { label: 'Lens', mat: mat('lens', '#9aa3ad') };
const colour = (v: string) => ({ label: 'Laser', mat: mat('glow', v) });

// ---------------------------------------------------------------- under the barrel
attachment({
  id: 'grip_skeleton', label: 'Skeleton grip', group: 'Under barrel', fits: ['rail', 'slot'], facing: 'down', eras: ['modern'], length: () => 0.05, params: [slider('length', 'Length', 0.06, 0.1, 0.078, 'mm'), slider('lean', 'Lean', -10, 25, 12, '°')], slots: { body: { label: 'Body', mat: mat('anodised', '#2a2c2f') } },
  build({ g, p, anchor }) {
    const L = p.length; railClamp(g, 0, 0.05, 0.007); g.use('body').at({ y: 0.003, rx: p.lean }, () => {
      g.plate([[-0.0235, 0, 0.002], [0.0235, 0, 0.002], [0.0165, 0.013, 0.008], [0.0135, L * 0.5, 0.01], [0.0165, L - 0.002, 0.005], [0.011, L + 0.002, 0.004], [-0.014, L + 0.002, 0.004], [-0.0175, L - 0.004, 0.005], [-0.0145, L * 0.5, 0.01], [-0.0165, 0.013, 0.008]], 0.0205, { bevel: 0.0026, round: true, rim: 0.6, holes: [[[-0.009, 0.013, 0.003], [0.009, 0.013, 0.003], [0.0072, L * 0.42, 0.003], [-0.0078, L * 0.42, 0.003]], [[-0.0078, L * 0.53, 0.003], [0.0072, L * 0.53, 0.003], [0.0092, L - 0.007, 0.003], [-0.0105, L - 0.007, 0.003]]] });
      for (let i = 0; i < 5; i++) g.box(0, L * (0.24 + i * 0.13), 0.0152, 0.013, 0.0036, 0.0032, 0.0008); });
    anchor('hand_l_grip', [0, 0.003 + L * 0.5, 0]);
  },
});
attachment({
  id: 'grip_hook', label: 'Swept foregrip', group: 'Under barrel', fits: ['rail', 'slot'], facing: 'down', eras: ['modern'], length: () => 0.07, params: [slider('size', 'Size', 0.85, 1.2, 1, 'x')], slots: { body: poly, pad: { label: 'Rubber', mat: mat('rubber', '#151617') } },
  build({ g, p, anchor }) {
    const s = p.size; railClamp(g, -0.02, 0.026, 0.005); railClamp(g, 0.022, 0.026, 0.005); g.use('body').plate([[-0.04, 0.0025], [0.038, 0.0025], [0.04, 0.009, 0.004], [0.024, 0.014, 0.01], [0.007 * s, 0.028 * s, 0.016], [0.004 * s, 0.05 * s, 0.01], [0.008 * s, 0.064 * s, 0.004], [-0.006 * s, 0.068 * s, 0.005], [-0.021 * s, 0.053 * s, 0.012], [-0.024 * s, 0.031 * s, 0.016], [-0.033, 0.014, 0.01], [-0.042, 0.009, 0.004]], 0.0255, { bevel: 0.0065, round: true });
    g.use('pad', { pattern: 'stipple', size: 0.0017 }).both(() => g.at({ x: 0.0122 }, () => g.plate([[-0.019 * s, 0.027 * s, 0.004], [0.001 * s, 0.027 * s, 0.004], [-0.001 * s, 0.05 * s, 0.004], [-0.006 * s, 0.06 * s, 0.003], [-0.0165 * s, 0.05 * s, 0.004]], 0.0032, { bevel: 0.0009 }))); anchor('hand_l_grip', [0, 0.04 * s, -0.005]);
  },
});
attachment({
  id: 'grip_pod', label: 'Grip with legs', group: 'Under barrel', fits: ['rail', 'slot'], facing: 'down', eras: ['modern'], length: () => 0.045, params: [slider('length', 'Grip length', 0.075, 0.11, 0.09, 'mm'), choice('state', 'Legs', ['Inside', 'Out'])], slots: { body: poly, legs: { label: 'Legs', mat: mat('satin', '#55585b') }, feet: { label: 'Feet', mat: mat('rubber') } },
  build({ g, p, part, anchor }) {
    const L = p.length, out = p.state === 1, n = 0.062; railClamp(g, 0, 0.044, 0.008); g.use('body', { pattern: 'ribs', size: 0.0052, grain: 'y' }).at({ y: 0.004 }, () => g.loft([{ t: 0, w: 0.026, h: 0.036, e: 3.4 }, { t: L * 0.25, w: 0.027, h: 0.031, e: 3 }, { t: L, w: 0.029, h: 0.033, e: 3 }], { axis: 'y', round: 0.0025, steps: 3 })); g.use('body').at({ y: 0.004 }, () => g.loft([{ t: L - 0.006, w: 0.0315, h: 0.0355, e: 3 }, { t: L + 0.003, w: 0.0315, h: 0.0355, e: 3 }], { axis: 'y', linear: true, round: 0.0014 })); g.box(0.0145, 0.004 + L * 0.8, 0, 0.004, 0.012, 0.01, 0.001);
    // both legs ride in the grip and spread once they are out
    part('legs', [0, 0.004 + L, 0], q => q.both(() => q.at({ x: 0.0058, y: out ? -0.006 : -n + 0.004, rz: out ? -28 : 0 }, () => { q.use('legs').box(0, n / 2, 0, 0.0075, n, 0.012, 0.0014); q.use('feet').box(0, n + 0.0015, 0, 0.0095, 0.007, 0.0165, 0.002); })), [slides('unfold', [0, out ? -1 : 1, 0], n - 0.01)]);
    anchor('hand_l_grip', [0, 0.004 + L * 0.5, 0]);
  },
});

// ---------------------------------------------------------------- lights and lasers
attachment({
  id: 'light_compact', label: 'Offset compact light', group: 'Lights & lasers', fits: ['rail', 'slot'], eras: ['modern'], length: () => 0.03, params: [choice('state', 'Light', ['Off', 'On']), slider('head', 'Head size', 0.026, 0.04, 0.033, 'mm'), slider('turn', 'Angle', -60, 60, 35, '°')], slots: { body, lens: lensSlot, light: { label: 'Light colour', mat: mat('glow', '#fff3d8') } },
  build({ g, p, anchor }) {
    const R = p.head / 2, y = 0.0075 + R; railClamp(g, 0, 0.026, 0.006); const a = p.turn * Math.PI / 180, r = 0.0118; g.at({ y: 0.003, rz: p.turn }, () => { g.use('body').plate([[-0.009, 0], [0.009, 0], [0.0075, y - r + 0.0025], [-0.0075, y - r + 0.0025]], 0.0095, { bevel: 0.001 });
      g.at({ y }, () => { g.use('body').lathe([[0, -0.029], [r - 0.0015, -0.029], [r, -0.0275], [r, 0.004], [R, 0.015], [R, 0.0295], [R - 0.0008, 0.0305], [R - 0.0026, 0.0305], [R - 0.003, 0.0265], [0, 0.0265]]); for (let i = 0; i < 4; i++) g.pipe(-0.004 + i * 0.0035, -0.0022 + i * 0.0035, r + 0.0016, r - 0.001, { bevel: 0.0003 }); for (let i = 0; i < 6 && !g.low; i++) g.at({ rz: i * 60 + 30 }, () => g.box(R, 0, 0.0225, 0.0022, R * 0.4, 0.008, 0.0005));
        g.use(p.state ? 'light' : 'lens').lathe([[0, 0.0262], [R - 0.0028, 0.0262], [R - 0.0028, 0.0282], [0, 0.029]]); g.use('body').rod(-0.0322, -0.0285, r * 0.6, r * 0.66); }); });
    anchor('light', [-Math.sin(a) * y, 0.003 + Math.cos(a) * y, 0.0305]);
  },
});
attachment({
  id: 'laser_slim', label: 'Slim laser', group: 'Lights & lasers', fits: ['rail', 'slot'], eras: RECENT, length: () => 0.03, params: [slider('length', 'Length', 0.045, 0.1, 0.066, 'mm'), choice('state', 'Laser', ['Off', 'On'], 1)], slots: { body, dot: colour('#ff2a2a'), lens: lensSlot },
  build({ g, p, anchor }) {
    const L = p.length / 2, r = 0.0072, y = 0.0065 + r; railClamp(g, 0, 0.026, 0.006); g.use('body').box(0, 0.0065, 0, 0.011, 0.006, 0.02, 0.001); g.at({ y }, () => { g.lathe([[0, -L], [r - 0.001, -L], [r, -L + 0.001], [r, L - 0.001], [r - 0.001, L], [r * 0.5, L], [r * 0.45, L - 0.0015], [0, L - 0.0015]]); g.pipe(-0.0085, 0.0085, r + 0.0022, r - 0.0006); g.use('body', { pattern: 'checker', size: 0.0016 }).pipe(-L + 0.002, -L + 0.01, r + 0.0008, r - 0.0006); g.use(p.state ? 'dot' : 'lens').rod(L - 0.0018, L - 0.0008, r * 0.44, r * 0.44, { bevel: 0 }); g.use('body'); g.rod(r, r + 0.0032, 0.0028, 0.0024, { axis: 'y' }); });
    anchor('laser', [0, y, L]);
  },
});
attachment({
  id: 'pistol_laser', label: 'Pistol laser', group: 'Lights & lasers', fits: ['pistol_rail'], eras: ['modern'], length: () => 0.02, params: [choice('state', 'Laser', ['Off', 'On'], 1)], slots: { body, dot: colour('#2aff4a'), lens: lensSlot },
  build({ g, p, anchor }) {
    railClamp(g, 0, 0.026, 0.005); g.use('body').plate([[-0.0195, 0.003, 0.002], [0.0215, 0.003, 0.002], [0.0215, 0.0155, 0.004], [0.016, 0.0185, 0.003], [-0.01, 0.0185, 0.004], [-0.0195, 0.011, 0.004]], 0.0235, { bevel: 0.0026, round: true }); g.at({ x: 0.004, y: 0.0105 }, () => { g.use('body').pipe(0.0205, 0.0228, 0.0044, 0.0026); g.use(p.state ? 'dot' : 'lens').rod(0.0205, 0.0219, 0.0027, 0.0027, { bevel: 0 }); }); g.use('body').both(() => g.box(0.007, 0.0095, -0.0208, 0.0065, 0.0095, 0.0045, 0.001)); g.both(() => g.at({ x: 0.0115, y: 0.0115, z: 0.004 }, () => g.box(0, 0, 0, 0.0016, 0.0052, 0.016, 0.0005)));
    anchor('laser', [0.004, 0.0105, 0.0228]);
  },
});
attachment({
  id: 'pressure_pad', label: 'Switch pad and cable', group: 'Lights & lasers', fits: ['rail', 'slot'], eras: ['modern'], length: () => 0.055, params: [slider('cable', 'Cable', 0.05, 0.16, 0.095, 'mm'), choice('side', 'Runs along', ['Left', 'Right'])], slots: { body: { label: 'Pad', mat: mat('rubber', '#1a1b1c') }, cable: { label: 'Cable', mat: mat('rubber', '#101011') } },
  build({ g, p }) {
    const s = p.side ? -1 : 1, z = 0.0275, C = p.cable; g.use('body').prism([[-0.0122, -0.0056, 0.001], [-0.0098, -0.006], [-0.0098, 0.0002], [0.0098, 0.0002], [0.0098, -0.006], [0.0122, -0.0056, 0.001], [0.0122, 0.0015, 0.002], [0.0092, 0.005, 0.002], [-0.0092, 0.005, 0.002], [-0.0122, 0.0015, 0.002]], -z, z, { bevel: 0.001 }); g.use('body', { pattern: 'ribs', size: 0.003, grain: 'z' }).prism([[-0.0076, 0.004], [0.0076, 0.004], [0.006, 0.0064, 0.001], [-0.006, 0.0064, 0.001]], -z + 0.006, z - 0.006, { bevel: 0.0006 });
    // the cable ends in a clip on the same rail, where the light would be
    g.use('cable').sweep(spline([v3(0, 0.002, z - 0.003), v3(0, 0.0024, z + 0.008), v3(s * 0.0075, 0.004, z + C * 0.3), v3(s * 0.0095, 0.0045, z + C * 0.6), v3(s * 0.004, 0.004, z + C * 0.9), v3(0, 0.003, z + C)], g.low ? 8 : 22), 0.0016, { seg: 6 }); g.use('body').prism([[-0.0122, -0.0056, 0.001], [-0.0098, -0.006], [-0.0098, 0.0002], [0.0098, 0.0002], [0.0098, -0.006], [0.0122, -0.0056, 0.001], [0.0122, 0.0015, 0.002], [0.008, 0.0055, 0.002], [-0.008, 0.0055, 0.002], [-0.0122, 0.0015, 0.002]], z + C - 0.003, z + C + 0.009, { bevel: 0.001 });
  },
});

// ---------------------------------------------------------------- stocks
attachment({
  id: 'stock_skeleton', label: 'Skeleton stock', group: 'Stocks', fits: ['stock'], eras: ['modern'], params: [slider('length', 'Length', 0.2, 0.28, 0.24, 'mm'), slider('cheek', 'Cheek rest height', 0, 0.025, 0.008, 'mm')], slots: { body: { label: 'Frame', mat: mat('anodised', '#2a2c2f') }, pad, cheek: { label: 'Cheek rest', mat: mat('polymer', '#1d1f20') } },
  build({ g, p, host }) {
    const L = -p.length, h = Math.min(host.h, 0.046), t = 0.013; g.use('body').box(0, 0, -0.006, 0.031, h, 0.013, 0.002);
    g.plate([[0.0005, h * 0.42, 0.002], [L, h * 0.42, 0.003], [L, -0.1, 0.003], [L + 0.018, -0.1, 0.004], [L + 0.03, -0.07, 0.012], [L * 0.42, -0.028, 0.02], [-0.016, -h * 0.46, 0.006], [0.0005, -h * 0.46, 0.002]], 0.0185, { bevel: 0.0024, rim: 0.7, holes: [[[-0.024, h * 0.42 - t, 0.004], [L * 0.5, h * 0.42 - t, 0.004], [L * 0.44, -0.0165, 0.005], [-0.024, -h * 0.46 + t * 0.7, 0.004]], [[L * 0.58, h * 0.42 - t, 0.004], [L + 0.014, h * 0.42 - t, 0.004], [L + 0.014, -0.064, 0.006], [L + 0.024, -0.058, 0.006], [L * 0.52, -0.0195, 0.005]]] });
    g.use('cheek').loft([{ t: L + 0.03, o: h * 0.42 + p.cheek + 0.001, w: 0.03, h: 0.013, e: 2.8 }, { t: L * 0.6, o: h * 0.42 + p.cheek + 0.0015, w: 0.033, h: 0.014, e: 2.7 }, { t: L * 0.3, o: h * 0.42 + p.cheek + 0.001, w: 0.03, h: 0.013, e: 2.8 }], { round: 0.003 }); g.use('body'); for (const z of [L + 0.055, L * 0.42]) g.at({ z }, () => g.rod(h * 0.42 - 0.006, h * 0.42 + p.cheek, 0.0034, 0.0034, { axis: 'y' }));
    buttpad(g, L, -0.1, h * 0.42, 0.033, 0.014);
  },
});
attachment({
  id: 'stock_pdw', label: 'Two-rod compact stock', group: 'Stocks', fits: ['stock'], eras: ['modern', 'coldwar'], params: [slider('extend', 'Pulled out', 0, 0.13, 0.09, 'mm')], slots: { body: poly, rods: { label: 'Rods', mat: mat('satin', '#4a4d50') }, pad },
  build({ g, p, host, part }) {
    const h = Math.min(host.h, 0.044), x = 0.0125, B = 0.052; g.use('body').loft([{ t: -B, w: 0.036, h: h * 0.9, e: 4 }, { t: 0.0005, w: 0.034, h: h * 0.94, e: 4 }], { linear: true, round: 0.002 }); g.box(0, -h * 0.45, -B * 0.55, 0.012, 0.006, 0.018, 0.0012);
    part('butt', [0, 0, -B - p.extend], q => { q.use('rods').both(() => q.at({ x, y: h * 0.12 }, () => q.rod(-0.004, p.extend + B * 0.8, 0.0038, 0.0038))); q.use('body').plate([[-0.016, -0.074, 0.004], [-0.003, -0.074, 0.004], [-0.001, -0.02, 0.006], [0, h * 0.42, 0.003], [-0.016, h * 0.42, 0.003]], 0.0345, { bevel: 0.003, round: true }); buttpad(q, -0.0155, -0.074, h * 0.42, 0.034, 0.009); }, [slides('extend', [0, 0, p.extend > 0.065 ? 1 : -1], p.extend > 0.065 ? p.extend : 0.13 - p.extend)]);
  },
});
attachment({
  id: 'stock_brace', label: 'Arm brace', group: 'Stocks', fits: ['stock'], eras: ['modern'], params: [slider('length', 'Length', 0.15, 0.21, 0.178, 'mm')], slots: { metal, body: { label: 'Brace', mat: mat('rubber', '#1c1d1e') }, strap: { label: 'Strap', mat: mat('webbing', '#26272a') } },
  build({ g, p, host }) {
    const r = host.r, L = -p.length, z = L + 0.1; tube(g, p.length - 0.006, r); g.use('body').loft([{ t: L, w: 0.036, h: 0.037, e: 2.8 }, { t: z, w: 0.035, h: 0.036, e: 2.6 }], { linear: true, round: 0.002 });
    g.both(() => g.at({ x: 0.0135 }, () => g.plate([[L, -0.078, 0.014], [L + 0.05, -0.08, 0.016], [z - 0.01, -0.034, 0.02], [z, -0.004, 0.006], [L, -0.004, 0.003]], 0.0062, { bevel: 0.0016, rim: 0.5, holes: [[[L + 0.012, -0.06, 0.008], [L + 0.042, -0.062, 0.01], [L + 0.064, -0.028, 0.008], [L + 0.012, -0.024, 0.006]]] })));
    for (const q of [L + 0.02, L + 0.052]) g.use('strap', { pattern: 'weave', size: 0.0022, grain: 'y' }).at({ y: -0.034, z: q }, () => g.prism([[-0.0192, -0.036, 0.006], [0.0192, -0.036, 0.006], [0.0192, 0.036, 0.012], [-0.0192, 0.036, 0.012]], -0.009, 0.009, { bevel: 0.0004, holes: [[[-0.0168, -0.0336, 0.005], [0.0168, -0.0336, 0.005], [0.0168, 0.0336, 0.011], [-0.0168, 0.0336, 0.011]]] }));
  },
});
attachment({
  id: 'stock_cap', label: 'End cap with ring', group: 'Stocks', fits: ['stock'], eras: RECENT, params: [choice('ring', 'Sling ring', ['No', 'Yes'], 1)], slots: { metal },
  build({ g, p, host }) { const h = Math.min(host.h, 0.05); g.use('metal').prism([[-0.0165, -h / 2, 0.005], [0.0165, -h / 2, 0.005], [0.0165, h / 2, 0.005], [-0.0165, h / 2, 0.005]], -0.01, 0.0005, { bevel: 0.0024 }); g.rod(-0.0125, -0.009, host.r * 0.72, host.r * 0.8); if (p.ring) g.at({ x: 0, y: -h * 0.18, z: -0.016 }, () => { g.sweep(Array.from({ length: g.low ? 8 : 20 }, (_, i, n = g.low ? 8 : 20) => { const a = i / n * Math.PI * 2; return v3(Math.cos(a) * 0.0135, 0, -0.004 + Math.sin(a) * 0.0095); }), 0.0018, { loop: true, seg: 6 }); g.box(0, 0, 0.0052, 0.0085, 0.0075, 0.0075, 0.001); }); },
});

// ---------------------------------------------------------------- magazines
attachment({
  id: 'mag_casket', label: 'Wide high-capacity magazine', group: 'Magazines', fits: ['mag'], eras: ['modern'], when: h => h.d < 0.09, params: [slider('rounds', 'Rounds', 40, 70, 60, undefined, 1)], slots: { body: { label: 'Body', mat: mat('polymer', '#26282a') }, base: { label: 'Floor plate', mat: mat('polymer', '#1d1f20') } },
  build({ g, p, host }) {
    const { w, d } = host, L = 0.052 + p.rounds * (d > 0.05 ? 0.0021 : 0.0027), W = w * 1.78, bow = (host.curve ?? 0.4) * 0.014, key = (t: number, x: number, k = 0) => ({ t, w: x, h: d + k, o: bow * (t / L) ** 2, e: 9 });
    g.at({ rx: host.lean ?? 0 }, () => { g.use('body').loft([key(-L, W, 0.001), key(-L * 0.7, W, 0.001), key(-0.052, W, 0.001), key(-0.03, w), key(0, w), key(0.022, w)], { axis: 'y', linear: true, round: 0.0014 });
      g.use('body', { pattern: 'ribs', size: 0.0072, grain: 'y' }).loft([{ ...key(-L + 0.014, W + 0.0024, -0.016) }, { ...key(-0.058, W + 0.0024, -0.016) }], { axis: 'y', linear: true, round: 0.0008 }); g.use('base').loft([key(-L - 0.007, W + 0.005, 0.007), key(-L + 0.004, W + 0.005, 0.007)], { axis: 'y', linear: true, round: 0.0018 }); });
  },
});
attachment({
  id: 'mag_twin_drum', label: 'Twin drum magazine', group: 'Magazines', fits: ['mag'], eras: ['modern'], when: h => h.d < 0.09, params: [slider('radius', 'Radius', 0.03, 0.044, 0.038, 'mm'), choice('front', 'Front', ['Solid', 'Windows'], 1)], slots: { body: { label: 'Body', mat: mat('polymer', '#26282a') }, window: { label: 'Window', mat: mat('lens', '#5c5140') } },
  build({ g, p, host }) {
    const { w, d } = host, R = p.radius, D = d + 0.006, x = R + 0.002, y = -0.03 - R; g.at({ rx: host.lean ?? 0 }, () => {
      g.use('body').plate([[-d / 2, y - R * 0.5], [d / 2, y - R * 0.5], [d / 2, 0.022], [-d / 2, 0.022]], w, { bevel: 0.0018 }); g.box(0, y, 0, w + 0.008, R * 1.3, D * 0.92, 0.003);
      g.both(() => g.at({ x, y }, () => { g.use('body').lathe([[0, -D / 2], [R - 0.003, -D / 2], [R, -D / 2 + 0.003], [R, D / 2 - 0.003], [R - 0.003, D / 2], [R * 0.86, D / 2], [R * 0.84, D / 2 - 0.0016], [R * 0.3, D / 2 - 0.0016], [R * 0.28, D / 2 + 0.0008], [0, D / 2 + 0.0008]]); for (const z of [-0.25, 0.25]) g.pipe(z * D - 0.003, z * D + 0.003, R + 0.0012, R - 0.002, { bevel: 0.0006 }); if (p.front) for (let i = 0; i < 5; i++) g.at({ rz: i * 72 + 18 }, () => g.use('window').box(R * 0.57, 0, D / 2 - 0.0014, R * 0.36, R * 0.24, 0.0016, 0.0004)); })); });
  },
});
attachment({
  id: 'mag_pull', label: 'Magazine boot', group: 'Magazines', fits: ['mag_foot'], params: [choice('shape', 'Shape', ['Pull loop', 'Bumper']), slider('size', 'Size', 0.8, 1.3, 1, 'x')], slots: { body: { label: 'Rubber', mat: mat('rubber', '#1b1c1d') } },
  build({ g, p, host }) {
    const w = host.w + 0.009, d = host.d + 0.0125, s = p.size; g.use('body'); if (p.shape) { g.at({ z: 0.0003 }, () => g.plate([[-d / 2, -0.015 * s, 0.006], [d / 2, -0.015 * s, 0.006], [d / 2, 0.012, 0.002], [-d / 2, 0.012, 0.002]], w, { bevel: 0.003, round: true })); for (const z of [-0.25, 0, 0.25]) g.box(0, -0.015 * s, z * d, w * 0.8, 0.003, d * 0.13, 0.001); return; }
    g.at({ z: 0.0003 }, () => g.plate([[-d / 2, -0.003, 0.002], [d / 2, -0.003, 0.002], [d / 2, 0.018, 0.002], [-d / 2, 0.018, 0.002]], w, { bevel: 0.0024, round: true }));
    const z = d * 0.36, y = 0.03 * s; g.limb(spline([v3(0, 0, -z), v3(0, -y * 0.5, -z * 0.92), v3(0, -y, -z * 0.45), v3(0, -y * 1.05, z * 0.1), v3(0, -y * 0.7, z * 0.75), v3(0, 0, z)], g.low ? 8 : 20), () => ({ w: w * 0.55, h: 0.0036, e: 5 }), { normal: v3(1, 0, 0), seg: 8 });
  },
});
