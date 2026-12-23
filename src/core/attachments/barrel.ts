/** Muzzle devices, things under and beside the barrel, rails. */
import { blade } from '../blade';
import { mat } from '../materials';
import { spline, v3, type Builder } from '../mesh';
import { attachment, choice, slider } from '../registry';
import { rail, RAIL_H } from '../gunkit';
import { railClamp } from './optics';
import type { Era } from '../types';

const RECENT: Era[] = ['modern', 'coldwar'];
const steel = { label: 'Body', mat: mat('parkerized', '#222323') }, body = { label: 'Body', mat: mat('anodised', '#1b1c1e') }, poly = { label: 'Body', mat: mat('polymer') };

// ---------------------------------------------------------------- muzzle: origin at the shoulder of the thread, +Z forward
/** tube with lengthwise slots, made of ribs between two rings */
function slottedTube(g: Builder, z0: number, z1: number, r: number, bore: number, n: number, share: number, skipBottom = false) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 360 - 90, w = (skipBottom && i === 0 ? 1 : 1 - share) * Math.PI / n * 2 * r * 0.96;
    g.at({ rz: a }, () => g.box((r + bore) / 2 + 0.0002, 0, (z0 + z1) / 2, r - bore, w, z1 - z0 + 0.0006, 0)); }
}
attachment({
  id: 'flash_hider', label: 'Flash hider', group: 'Muzzle', fits: ['muzzle'], eras: RECENT, params: [slider('length', 'Length', 0.035, 0.075, 0.046, 'mm'), choice('shape', 'Shape', ['Birdcage', 'Three-prong'])], slots: { body: steel },
  build({ g, p, host, anchor }) {
    const L = p.length, bore = host.bore * 1.25 + 0.0008, r = Math.max(0.0108, host.r * 1.55), a = L * 0.42; g.use('body');
    g.pipe(0, a, r, host.r * 0.98, { bevel: 0.001 }); g.both(() => g.box(r * 0.93, 0, 0.0085, 0.0014, 0.0105, 0.009, 0.0003));
    if (p.shape) { for (let i = 0; i < 3; i++) g.at({ rz: i * 120 + 90 }, () => g.plate([[a - 0.001, bore], [L, bore + 0.0012], [L, r - 0.001, 0.001], [L - 0.004, r], [a - 0.001, r]], r * 1.02, { bevel: 0.0012 })); }
    else { slottedTube(g, a, L - 0.006, r * 0.985, bore + 0.0012, 6, 0.42, true); g.pipe(L - 0.0065, L, r, bore, { bevel: 0.001 }); }
    anchor('muzzle_point', [0, 0, L]);
  },
});
attachment({
  id: 'muzzle_brake', label: 'Muzzle brake', group: 'Muzzle', fits: ['muzzle'], eras: RECENT, params: [slider('length', 'Length', 0.04, 0.095, 0.062, 'mm'), slider('ports', 'Ports', 1, 4, 3, undefined, 1), choice('shape', 'Shape', ['Boxy', 'Round'])], slots: { body: steel },
  build({ g, p, host, anchor }) {
    const L = p.length, r = Math.max(0.0115, host.r * 1.65), bore = host.bore * 1.4, n = Math.round(p.ports), a = 0.016, step = (L - a) / n; g.use('body');
    const ring = (z0: number, z1: number, hole: number) => (p.shape ? g.pipe(z0, z1, r, hole, { bevel: 0.0008 }) : g.prism([[-r * 1.08, -r * 0.7, 0.003], [r * 1.08, -r * 0.7, 0.003], [r * 1.08, r * 0.7, 0.003], [-r * 1.08, r * 0.7, 0.003]], z0, z1, { bevel: 0.0008, holes: [circle(hole, g.low ? 8 : 16)] }));
    ring(0, a, host.r * 0.98); for (let i = 0; i < n; i++) ring(a + step * (i + 0.52), a + step * (i + 1), bore);
    for (const s of [1, -1]) g.box(0, s * r * (p.shape ? 0.83 : 0.58), a + (L - a) / 2, r * 1.1, r * 0.24, L - a, 0.0004); // top and bottom bridges
    anchor('muzzle_point', [0, 0, L]);
  },
});
const circle = (r: number, n: number): [number, number][] => Array.from({ length: n }, (_, i) => [Math.cos(i / n * Math.PI * 2) * r, Math.sin(i / n * Math.PI * 2) * r]);
attachment({
  id: 'suppressor', label: 'Silencer', group: 'Muzzle', fits: ['muzzle'], eras: ['modern', 'coldwar', 'wartime'],
  params: [slider('length', 'Length', 0.1, 0.24, 0.165, 'mm'), slider('radius', 'Diameter', 0.026, 0.05, 0.038, 'mm'), choice('shape', 'Shape', ['Plain', 'Fluted', 'Stepped', 'Slab-sided']), choice('wrap', 'Heat cover', ['No', 'Yes'])],
  slots: { body: { label: 'Body', mat: mat('anodised', '#202224') }, wrap: { label: 'Heat cover', mat: mat('webbing', '#6e6248') } },
  build({ g, p, host, anchor }) {
    const L = p.length, r = Math.max(p.radius / 2, host.r * 1.5), bore = host.bore * 1.5 + 0.0005; g.use('body', { grain: 'z' });
    if (p.shape === 3) { const w = r * 0.92, h = r * 1.35; g.prism([[-w, -h * 0.7, 0.005], [w, -h * 0.7, 0.005], [w, h, 0.006], [-w, h, 0.006]], 0.006, L, { bevel: 0.0016, holes: [circle(bore, g.low ? 8 : 16)] }); g.pipe(0, 0.0075, r * 0.8, host.r * 0.98); g.box(0, h * 0.7 - 0.006, L + 0.0002, w * 1.3, 0.002, 0.001, 0); }
    else {
      const q: [number, number][] = [[host.r * 0.98, 0], [r * 0.72, 0], [r * 0.78, 0.0012], [r * 0.78, 0.012], [r, 0.016]];
      if (p.shape === 2) q.push([r, L * 0.42], [r * 0.86, L * 0.45]); const e = p.shape === 2 ? r * 0.86 : r;
      q.push([e, L - 0.02], [e - 0.001, L - 0.0195], [e - 0.001, L - 0.018], [e, L - 0.0175], [e, L - 0.0018], [e - 0.0018, L], [bore + 0.0014, L], [bore, L - 0.0014], [bore, L - 0.03], [host.r * 0.98, L - 0.03]); g.lathe(q, { ring: true });
      g.use('body', { pattern: 'checker', size: 0.0018, grain: 'z' }).pipe(0.0025, 0.0105, r * 0.795, r * 0.7);
      if (p.shape === 1 && !g.low) { g.use('body'); for (let i = 0; i < 12; i++) g.at({ rz: i * 30 }, () => g.box(r, 0, L * 0.52, 0.0022, r * 0.26, L - 0.06, 0.0009)); }
    }
    if (p.wrap && p.shape !== 3) { g.use('wrap', { pattern: 'weave', size: 0.003 }).pipe(0.022, L - 0.03, r + 0.0032, r - 0.002, { bevel: 0.0016 }); g.use('wrap'); for (const z of [0.04, L * 0.5, L - 0.05]) g.pipe(z - 0.005, z + 0.005, r + 0.0042, r + 0.002); }
    anchor('muzzle_point', [0, 0, L]);
  },
});
attachment({
  id: 'thread_cap', label: 'Thread cap', group: 'Muzzle', fits: ['muzzle'], eras: RECENT, params: [], slots: { body: steel },
  build({ g, host, anchor }) { g.use('body', { pattern: 'checker', size: 0.0016 }).pipe(0, 0.0155, host.r * 1.3, host.bore * 1.2); anchor('muzzle_point', [0, 0, 0.0155]); },
});
attachment({
  id: 'choke', label: 'Extended choke', group: 'Muzzle', fits: ['choke'], eras: ['modern', 'coldwar', 'wartime'], params: [slider('length', 'Length', 0.015, 0.06, 0.03, 'mm'), choice('teeth', 'Front', ['Plain', 'Toothed'])], slots: { body: { label: 'Body', mat: mat('satin', '#54565a') } },
  build({ g, p, host, anchor }) { const r = host.r * 1.03; g.use('body', { pattern: 'checker', size: 0.002 }).pipe(-0.001, 0.008, r * 1.04, host.bore); g.use('body').pipe(0.008, p.length, r, host.bore * 0.97); if (p.teeth) for (let i = 0; i < 8; i++) g.at({ rz: i * 45 }, () => g.box((r + host.bore) / 2, 0, p.length + 0.0022, r - host.bore - 0.0003, r * 0.36, 0.006, 0.0004)); anchor('muzzle_point', [0, 0, p.length]); },
});
attachment({
  id: 'bayonet', label: 'Bayonet', group: 'Muzzle', fits: ['bayonet'], params: [slider('length', 'Blade', 0.15, 0.45, 0.26, 'mm'), choice('shape', 'Shape', ['Knife', 'Spike'])],
  slots: { blade: { label: 'Blade', mat: mat('satin') }, grip: { label: 'Handle', mat: mat('walnut') }, metal: { label: 'Fittings', mat: mat('blued') } },
  build({ g, p, host, anchor }) {
    // the mount faces down (+Y away from the barrel); the blade points along +Z
    const y = 0.017, r = host.r, spike = p.shape === 1, z0 = 0.02;
    g.use('metal').at({ y: -0.012 }, () => g.pipe(z0 - 0.004, z0 + 0.006, r + 0.0045, r * 0.98)); g.box(0, y * 0.45, z0 + 0.001, 0.009, y * 0.9, 0.009, 0.001); g.box(0, y + 0.006, z0 + 0.001, 0.012, 0.03, 0.008, 0.0015);
    g.use('grip', { grain: 'z' }).loft([{ t: z0 - 0.105, o: y, w: 0.019, h: 0.027, e: 3 }, { t: z0 - 0.05, o: y, w: 0.021, h: 0.024, e: 3 }, { t: z0 - 0.002, o: y, w: 0.019, h: 0.027, e: 3 }], { round: 0.002 }); g.use('metal').box(0, y, z0 - 0.108, 0.0195, 0.0275, 0.012, 0.002); g.both(() => { for (const z of [-0.03, -0.075]) g.pin(0.0102, y, z0 + z, 0.0034); });
    g.at({ y, z: z0 + 0.004, rx: 90 }, () => { if (spike) g.use('blade', { grain: 'y' }).lathe([[0, 0], [0.0062, 0], [0.0045, p.length * 0.6], [0, p.length]], { axis: 'y', seg: 4 }); else bladeOf(g, p.length); });
    anchor('blade_tip', [0, y, z0 + p.length]);
  },
});
const bladeOf = (g: Builder, L: number) => blade(g, { y: 0, length: L, width: 0.024, thick: 0.005, section: 'singleFuller', fullerTo: 0.75, profile: t => (t < 0.8 ? 1 : Math.max(0, 1 - ((t - 0.8) / 0.2) ** 1.7)), curve: t => (t < 0.8 ? 0 : 0.01 * ((t - 0.8) / 0.2) ** 1.7), distal: 0.7 });

// ---------------------------------------------------------------- on rails and slots: +Y away from the weapon, +Z forward
attachment({
  id: 'foregrip', label: 'Vertical grip', group: 'Under barrel', fits: ['rail', 'slot'], facing: 'down', eras: RECENT, length: () => 0.04, params: [slider('length', 'Length', 0.04, 0.115, 0.08, 'mm'), slider('angle', 'Lean', -15, 25, 6, '°')], slots: { body: poly },
  build({ g, p, anchor }) {
    railClamp(g, 0, 0.042, 0.007); g.use('body', { pattern: 'ribs', size: 0.0045, grain: 'y' }).at({ y: 0.004, rx: p.angle }, () => { const L = p.length; g.loft([{ t: 0, w: 0.024, h: 0.036, e: 3 }, { t: L * 0.2, w: 0.0255, h: 0.029, e: 2.6 }, { t: L * 0.55, w: 0.0275, h: 0.031, e: 2.5 }, { t: L, w: 0.026, h: 0.03, e: 2.6 }], { axis: 'y', round: 0.003, steps: 3 }); g.use('body').rod(L - 0.004, L + 0.004, 0.0142, 0.0125, { axis: 'y' }); });
    anchor('hand_l_grip', [0, 0.004 + p.length * 0.5, 0]);
  },
});
attachment({
  id: 'angled_grip', label: 'Angled grip', group: 'Under barrel', fits: ['rail', 'slot'], facing: 'down', eras: ['modern'], length: () => 0.11, params: [slider('size', 'Size', 0.8, 1.2, 1, 'x')], slots: { body: poly },
  build({ g, p, anchor }) {
    railClamp(g, -0.03, 0.03, 0.005); railClamp(g, 0.034, 0.03, 0.005); const s = p.size;
    g.use('body').plate([[-0.056 * s, 0.002], [0.056 * s, 0.002], [0.055 * s, 0.01, 0.004], [0.028 * s, 0.018, 0.02], [-0.022 * s, 0.041 * s, 0.01], [-0.047 * s, 0.043 * s, 0.006], [-0.056 * s, 0.02, 0.01]], 0.027, { bevel: 0.006, round: true, holes: [[[-0.043 * s, 0.0095, 0.004], [0.002, 0.0095, 0.004], [-0.022 * s, 0.027 * s, 0.006], [-0.041 * s, 0.03 * s, 0.004]]] });
    g.use('body', { pattern: 'ribs', size: 0.005, grain: 'z' }); g.at({ y: 0.027, z: 0.006, rx: 27 }, () => g.box(0, 0.0012, 0, 0.018, 0.005, 0.044, 0.0015));
    anchor('hand_l_grip', [0, 0.03, 0.005]);
  },
});
attachment({
  id: 'hand_stop', label: 'Hand stop', group: 'Under barrel', fits: ['rail', 'slot'], facing: 'down', eras: ['modern'], length: () => 0.04, params: [], slots: { body: poly },
  build({ g }) { railClamp(g, 0, 0.036, 0.004); g.use('body').plate([[-0.024, 0.002], [0.022, 0.002], [0.017, 0.012, 0.006], [0.021, 0.026, 0.004], [0.008, 0.026, 0.004], [-0.014, 0.008, 0.02]], 0.022, { bevel: 0.003, round: true }); },
});
attachment({
  id: 'bipod', label: 'Bipod', group: 'Under barrel', fits: ['rail', 'slot'], facing: 'down', eras: ['modern', 'coldwar', 'wartime'], length: () => 0.05, params: [slider('length', 'Leg length', 0.13, 0.32, 0.2, 'mm'), slider('spread', 'Spread', 12, 40, 25, '°'), choice('state', 'Position', ['Open', 'Folded'])], slots: { body: { label: 'Body', mat: mat('anodised', '#232526') }, feet: { label: 'Feet', mat: mat('rubber') } },
  build({ g, p }) {
    railClamp(g, 0, 0.046, 0.012); g.use('body').box(0, 0.017, 0.004, 0.034, 0.013, 0.026, 0.002); g.both(() => g.pin(0.017, 0.017, 0.004, 0.0055, 0.0015));
    g.both(() => g.at({ x: 0.0165, y: 0.018, z: 0.004, rz: p.state ? 0 : -p.spread, rx: p.state ? -88 : 0 }, () => {
      const L = p.length; g.use('body').box(0, 0.006, 0, 0.011, 0.02, 0.015, 0.0015); g.rod(0.01, L * 0.56, 0.0062, 0.0062, { axis: 'y' }); g.rod(L * 0.52, L * 0.6, 0.0078, 0.0078, { axis: 'y' }); g.rod(L * 0.55, L, 0.0044, 0.0044, { axis: 'y' });
      g.use('body', { pattern: 'ribs', size: 0.0035, grain: 'y' }).rod(L * 0.2, L * 0.42, 0.0068, 0.0068, { axis: 'y' }); g.use('feet').lathe([[0, L - 0.012], [0.0075, L - 0.01], [0.009, L + 0.003], [0.0065, L + 0.008], [0, L + 0.009]], { axis: 'y' });
    }));
  },
});
attachment({
  id: 'flashlight', label: 'Weapon light', group: 'Lights & lasers', fits: ['rail', 'slot'], eras: ['modern', 'coldwar'], length: () => 0.04, params: [slider('length', 'Length', 0.07, 0.15, 0.108, 'mm'), slider('head', 'Head size', 0.022, 0.038, 0.029, 'mm'), choice('state', 'Light', ['Off', 'On'])],
  slots: { body, lens: { label: 'Lens', mat: mat('lens', '#9aa3ad') }, light: { label: 'Light colour', mat: mat('glow', '#fff3d8') } },
  build({ g, p, anchor }) {
    const r = 0.0108, R = p.head / 2, L = p.length, y = 0.0105 + r, z0 = -L * 0.5, z1 = L * 0.5; railClamp(g, -0.004, 0.026, 0.006); g.box(0, 0.0085, -0.004, 0.012, 0.007, 0.022, 0.001);
    g.at({ y }, () => { g.use('body'); g.lathe([[0, z0], [r * 0.8, z0], [r * 0.86, z0 + 0.001], [r * 0.86, z0 + 0.012], [r, z0 + 0.014], [r, z1 - 0.036], [R, z1 - 0.024], [R, z1 - 0.001], [R - 0.0008, z1], [R - 0.0022, z1], [R - 0.0026, z1 - 0.005], [0, z1 - 0.005]]);
      g.use('body', { pattern: 'checker', size: 0.0022 }).pipe(z0 + 0.018, z1 - 0.042, r + 0.0005, r - 0.002); g.use('body'); for (const z of [0, 1, 2]) g.pipe(z1 - 0.022 + z * 0.005, z1 - 0.0195 + z * 0.005, R + 0.001, R - 0.002); g.use('body').pipe(-0.013, 0.005, r + 0.0024, r - 0.001);
      g.use(p.state ? 'light' : 'lens').lathe([[0, z1 - 0.0056], [R - 0.0026, z1 - 0.0056], [R - 0.0026, z1 - 0.0036], [0, z1 - 0.0028]]); g.use('body').rod(z0 - 0.0025, z0 + 0.001, r * 0.5); });
    anchor('light', [0, y, z1]);
  },
});
attachment({
  id: 'pistol_light', label: 'Pistol light', group: 'Lights & lasers', fits: ['pistol_rail'], eras: ['modern'], length: () => 0.02, params: [choice('state', 'Light', ['Off', 'On']), choice('laser', 'Laser', ['No', 'Yes'])],
  slots: { body, lens: { label: 'Lens', mat: mat('lens', '#9aa3ad') }, light: { label: 'Light colour', mat: mat('glow', '#fff3d8') }, dot: { label: 'Laser', mat: mat('glow', '#2aff4a') } },
  build({ g, p, anchor }) {
    railClamp(g, 0, 0.03, 0.005); g.use('body').plate([[-0.021, 0.003, 0.002], [0.026, 0.003, 0.002], [0.026, 0.024, 0.003], [-0.012, 0.024, 0.004], [-0.021, 0.014, 0.004]], 0.0265, { bevel: 0.003, round: true });
    g.at({ y: 0.0145 }, () => { g.use('body').pipe(0.018, 0.043, 0.0132, 0.0112); for (let i = 0; i < 3; i++) g.pipe(0.027 + i * 0.0045, 0.0292 + i * 0.0045, 0.0142, 0.012); g.use(p.state ? 'light' : 'lens').rod(0.034, 0.0375, 0.0114, 0.0114, { bevel: 0 }); }); g.use('body').both(() => g.box(0.0085, 0.0155, -0.0225, 0.0085, 0.014, 0.005, 0.0012));
    if (p.laser) { g.use('body').box(0, 0.0275, 0.012, 0.012, 0.009, 0.03, 0.002); g.use('dot').at({ y: 0.0275 }, () => g.rod(0.0265, 0.0275, 0.0026, 0.0026, { bevel: 0 })); }
    anchor('light', [0, 0.0145, 0.043]);
  },
});
attachment({
  id: 'laser', label: 'Laser module', group: 'Lights & lasers', fits: ['rail', 'slot'], eras: ['modern'], length: () => 0.08, params: [slider('length', 'Length', 0.05, 0.11, 0.082, 'mm')], slots: { body: { label: 'Body', mat: mat('polymer', '#6e6148') }, dot: { label: 'Laser', mat: mat('glow', '#2aff4a') }, glass: { label: 'Glass', mat: mat('lens') } },
  build({ g, p, anchor }) {
    const L = p.length / 2; railClamp(g, 0, 0.036, 0.005); g.use('body').plate([[-L, 0.003, 0.002], [L, 0.003, 0.002], [L, 0.022, 0.003], [L * 0.5, 0.0265, 0.003], [-L * 0.8, 0.0265, 0.003], [-L, 0.02, 0.003]], 0.041, { bevel: 0.0024 });
    for (const x of [-0.0115, 0.0115]) g.at({ x, y: 0.014 }, () => { g.use('body').pipe(L - 0.001, L + 0.0045, 0.0078, 0.0052); g.use(x > 0 ? 'dot' : 'glass').rod(L - 0.001, L + 0.001, 0.0053, 0.0053, { bevel: 0 }); }); g.use('body').rod(0.025, 0.031, 0.0058, 0.0052, { axis: 'y' }); g.box(0.012, 0.0265, -L * 0.45, 0.008, 0.003, 0.016, 0.001);
    anchor('laser', [0.0115, 0.014, L + 0.0045]);
  },
});
attachment({
  id: 'rail_section', label: 'Rail section', group: 'Rails', fits: ['slot'], eras: ['modern'], length: p => p.length, params: [slider('length', 'Length', 0.03, 0.14, 0.07, 'mm', 0.01)], slots: { body },
  build({ g, p, mount }) { const L = p.length / 2; rail(g, -L, L, RAIL_H + 0.0005, 'body'); g.use('body'); mount({ id: 'rail', label: 'On this rail', kind: 'rail', pos: [0, RAIL_H + 0.0005, 0], range: [-L, L] }); },
});
attachment({
  id: 'rail_cover', label: 'Rail cover', group: 'Rails', fits: ['rail', 'slot'], eras: ['modern'], length: p => p.length, params: [slider('length', 'Length', 0.05, 0.17, 0.1, 'mm', 0.01), choice('shape', 'Surface', ['Ribbed', 'Ladder'])], slots: { body: poly },
  build({ g, p }) {
    const L = p.length / 2, n = Math.round(p.length / 0.01); g.use('body').prism([[-0.0126, -0.0058, 0.0012], [-0.0098, -0.0062], [-0.0098, 0.0002], [0.0098, 0.0002], [0.0098, -0.0062], [0.0126, -0.0058, 0.0012], [0.0128, 0.0014, 0.0022], [0.0094, 0.0042, 0.002], [-0.0094, 0.0042, 0.002], [-0.0128, 0.0014, 0.0022]], -L, L, { bevel: 0.0008 });
    if (p.shape) for (let i = 0; i < n; i++) g.box(0, 0.0046, -L + 0.01 * (i + 0.5), 0.0165, 0.0034, 0.0052, 0.0008); else g.use('body', { pattern: 'ribs', size: 0.0036, grain: 'z' }).prism([[-0.0088, 0.003], [0.0088, 0.003], [0.0074, 0.0056, 0.001], [-0.0074, 0.0056, 0.001]], -L + 0.004, L - 0.004, { bevel: 0.0006 });
  },
});
attachment({
  id: 'rail_riser', label: 'Rail riser', group: 'Rails', fits: ['rail'], eras: ['modern', 'coldwar'], length: p => p.length, params: [slider('length', 'Length', 0.04, 0.14, 0.08, 'mm', 0.01), slider('height', 'Height', 0.01, 0.03, 0.016, 'mm')], slots: { body },
  build({ g, p, mount }) { const L = p.length / 2, h = p.height; railClamp(g, 0, p.length * 0.9, 0.004); g.use('body').plate([[-L, 0.003], [L, 0.003], [L, h - RAIL_H + 0.0004], [-L, h - RAIL_H + 0.0004]], 0.0158, { bevel: 0.0008, holes: h > 0.017 ? [[[-L * 0.7, 0.0055, 0.002], [L * 0.7, 0.0055, 0.002], [L * 0.7, h - RAIL_H - 0.0015, 0.002], [-L * 0.7, h - RAIL_H - 0.0015, 0.002]]] : [] }); rail(g, -L, L, h, 'body'); mount({ id: 'rail', label: 'On the riser', kind: 'rail', pos: [0, h, 0], range: [-L, L] }); },
});
attachment({
  id: 'scope_base', label: 'Scope base rail', group: 'Rails', fits: ['drilled'], eras: ['modern', 'coldwar'], params: [], slots: { body },
  build({ g, host, mount }) { const L = (host.len ?? 0.13) / 2; rail(g, -L, L, RAIL_H + 0.002, 'body'); g.use('body').box(0, 0.0008, 0, 0.0155, 0.0035, L * 2, 0.0004); mount({ id: 'rail', label: 'Scope rail', kind: 'rail', pos: [0, RAIL_H + 0.002, 0], range: [-L, L] }); },
});
attachment({
  id: 'sling', label: 'Sling', group: 'Slings', fits: ['sling'], params: [slider('slack', 'Slack', 0.02, 0.35, 0.13, 'mm'), slider('width', 'Width', 0.015, 0.045, 0.028, 'mm')], slots: { strap: { label: 'Strap', mat: mat('webbing') }, metal: { label: 'Buckles', mat: mat('blued') } },
  build({ g, p, host }) {
    const e = v3(host.dx, host.dy, host.dz), n = g.low ? 10 : 34, bow = p.slack, out = 0.012, pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = 4 * t * (1 - t); return v3(e.x * t + out * Math.min(1, s * 2), e.y * t - bow * s ** 0.85, e.z * t); });
    g.use('strap', { pattern: 'weave', size: 0.0024, grain: 'z' }).limb(pts, () => ({ w: p.width, h: 0.0024, e: 8 }), { normal: v3(1, 0, 0).cross(v3(0, 0, -1)).normalize(), seg: 8 });
    for (const [i, j] of [[0, 1], [n, n - 1]]) { const q = pts[i], d = pts[j].clone().sub(q).normalize(); g.use('metal'); g.sweep(spline([v3(-p.width / 2, 0, 0), v3(-p.width / 2, 0.008, 0), v3(0, 0.0145, 0), v3(p.width / 2, 0.008, 0), v3(p.width / 2, 0, 0), v3(-p.width / 2, 0, 0)].map(k => q.clone().addScaledVector(d, -k.y * 0.5).add(v3(k.x, 0, 0))), 14), 0.0016); }
    g.at({ x: pts[Math.round(n * 0.3)].x, y: pts[Math.round(n * 0.3)].y, z: pts[Math.round(n * 0.3)].z }, () => g.box(0, 0, 0, p.width * 1.15, 0.006, 0.02, 0.0012, 0));
  },
});
