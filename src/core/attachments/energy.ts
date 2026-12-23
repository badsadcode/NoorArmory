/** Parts for invented energy weapons. Emitters: origin at the end of the barrel, +Z forward, host r = barrel radius. Cells: origin at the mouth of the well, +Y into the weapon, host w/d = size of the well. */
import { mat } from '../materials';
import { spline, v3, type Builder } from '../mesh';
import { attachment, choice, slider } from '../registry';
import type { Era } from '../types';
import { railClamp } from './optics';

const eras: Era[] = ['scifi', 'fiction'], metal = { label: 'Body', mat: mat('anodised', '#2a2d30') }, trim = { label: 'Trim', mat: mat('satin') }, glow = { label: 'Glow', mat: mat('glow', '#35d6ff') };
const collar = (g: Builder, r: number, bore = r * 0.5) => g.use('body').pipe(-0.012, 0.008, r * 1.28, bore, { bevel: 0.0014 });

attachment({
  id: 'emitter_lens', label: 'Focusing lens', group: 'Energy', fits: ['emitter'], eras, params: [slider('length', 'Length', 0.03, 0.12, 0.05, 'mm'), slider('width', 'Width', 1.2, 2, 1.45, 'x')], slots: { body: metal, trim, glow },
  build({ g, p, host, anchor }) {
    const r = host.r * p.width, L = p.length; collar(g, host.r); g.use('body').lathe([[host.r * 0.5, 0.006], [host.r * 1.2, 0.006], [r, 0.018], [r, L], [r * 0.82, L], [r * 0.82, L - 0.008], [host.r * 0.5, L - 0.008]], { ring: true });
    g.use('glow').lathe([[0, L - 0.0095], [r * 0.83, L - 0.0095], [r * 0.83, L - 0.0065], [r * 0.5, L - 0.0035], [0, L - 0.002]]); g.use('trim').pipe(L - 0.0145, L - 0.0085, r * 1.05, r * 0.85, { bevel: 0.0008 }); anchor('muzzle_point', [0, 0, L]);
  },
});
attachment({
  id: 'emitter_coil', label: 'Coil emitter', group: 'Energy', fits: ['emitter'], eras, params: [slider('length', 'Length', 0.05, 0.18, 0.09, 'mm'), slider('rings', 'Rings', 2, 7, 4, undefined, 1)], slots: { body: metal, trim: { label: 'Rings', mat: mat('brass', '#b46a3c') }, glow },
  build({ g, p, host, anchor }) {
    const r = host.r, L = p.length, n = Math.round(p.rings), u = (L - 0.02) / n; collar(g, r); g.use('glow').pipe(0.004, L - 0.004, r * 0.82, r * 0.45, { bevel: 0.0005 });
    for (let i = 0; i < n; i++) g.use('trim').pipe(0.012 + i * u, 0.012 + i * u + u * 0.5, r * 1.45, r * 0.75, { bevel: 0.0014 }); g.use('body').pipe(L - 0.01, L, r * 1.2, r * 0.5, { bevel: 0.0014 }); g.both(() => g.box(r * 1.36, 0, L / 2 - 0.002, 0.005, 0.0075, L - 0.004, 0.001)); g.both(() => g.box(r * 1.12, 0, L - 0.004, r * 0.6, 0.0075, 0.007, 0.0008)); g.both(() => g.box(r * 1.2, 0, 0.003, r * 0.45, 0.0075, 0.008, 0.0008)); anchor('muzzle_point', [0, 0, L]);
  },
});
attachment({
  id: 'emitter_prongs', label: 'Arc prongs', group: 'Energy', fits: ['emitter'], eras, params: [slider('length', 'Length', 0.05, 0.16, 0.085, 'mm'), slider('count', 'Prongs', 2, 6, 3, undefined, 1)], slots: { body: metal, trim, glow },
  build({ g, p, host, anchor }) {
    const r = host.r, L = p.length, n = Math.round(p.count); collar(g, r); g.use('body').rod(0.005, 0.018, r * 1.28, r * 1.05); g.use('glow').sphere(0, 0, 0.022, r * 0.62);
    for (let i = 0; i < n; i++) g.at({ rz: 360 / n * i + (n === 2 ? 90 : 0) }, () => { g.use('trim').limb(spline([v3(0, r * 0.92, 0.008), v3(0, r * 1.75, L * 0.35), v3(0, r * 1.6, L * 0.7), v3(0, r * 0.75, L)], g.low ? 5 : 14), t => ({ w: 0.0075 - 0.004 * t, h: 0.0085 - 0.0055 * t, e: 3 }), { normal: v3(1, 0, 0), seg: g.low ? 6 : 10 }); }); anchor('muzzle_point', [0, 0, L]);
  },
});
attachment({
  id: 'emitter_flare', label: 'Scatter horn', group: 'Energy', fits: ['emitter'], eras, params: [slider('length', 'Length', 0.03, 0.12, 0.06, 'mm'), slider('width', 'Width', 1.6, 3.2, 2.2, 'x')], slots: { body: metal, trim, glow },
  build({ g, p, host, anchor }) {
    const r = host.r, L = p.length, W = r * p.width; collar(g, r); g.use('body').lathe([[r * 0.5, 0.005], [r * 1.15, 0.005], [r * 1.25, L * 0.3], [W * 0.75, L * 0.75], [W, L], [W * 0.92, L], [W * 0.66, L * 0.76], [r * 0.95, L * 0.36], [r * 0.5, L * 0.3]], { ring: true }); g.use('glow').rod(L * 0.28, L * 0.4, r * 0.98, r * 0.6); g.use('trim').pipe(L - 0.004, L + 0.001, W * 1.03, W * 0.9, { bevel: 0.0007 }); anchor('muzzle_point', [0, 0, L]);
  },
});

attachment({
  id: 'cell_box', label: 'Power cell', group: 'Energy', fits: ['cell'], eras, params: [slider('length', 'Length', 0.035, 0.16, 0.075, 'mm'), choice('window', 'Charge window', ['Bars', 'Strip', 'None'])], slots: { body: metal, trim, glow },
  build({ g, p, host }) {
    const { w, d } = host, L = p.length; g.use('body').plate([[-d / 2, -L, 0.004], [d / 2 - 0.004, -L, 0.004], [d / 2, -L + 0.008], [d / 2, 0.016], [-d / 2, 0.016]], w, { bevel: 0.002 }); g.use('trim').plate([[-d / 2 - 0.002, -L - 0.004, 0.002], [d / 2 - 0.001, -L - 0.004, 0.002], [d / 2 + 0.001, -L + 0.006], [-d / 2 - 0.002, -L + 0.006]], w + 0.003, { bevel: 0.0014 });
    g.use('glow').both(() => { if (p.window === 0) { const n = Math.max(2, Math.floor((L - 0.022) / 0.011)); for (let i = 0; i < n; i++) g.box(w / 2, -0.012 - i * 0.011, 0, 0.0016, 0.005, d * 0.55, 0.0004); } if (p.window === 1) g.box(w / 2, -L / 2 - 0.002, d * 0.12, 0.0016, L - 0.03, d * 0.2, 0.0004); });
  },
});
attachment({
  id: 'cell_canister', label: 'Plasma canister', group: 'Energy', fits: ['cell'], eras, params: [slider('length', 'Length', 0.06, 0.17, 0.095, 'mm'), slider('radius', 'Width', 0.6, 1.5, 0.95, 'x')], slots: { body: metal, trim, glow },
  build({ g, p, host }) {
    const L = p.length, r = Math.min(host.w, host.d) * 0.5 * p.radius + 0.003, R = { axis: 'y' as const, bevel: 0.0016 }; g.use('body').box(0, 0.007, 0, host.w, 0.022, host.d, 0.002); g.rod(-0.016, -0.002, r * 1.12, r * 1.12, R); g.use('glow').rod(-L + 0.012, -0.014, r * 0.9, r * 0.9, { axis: 'y' }); g.use('body').rod(-L, -L + 0.014, r * 1.12, r * 1.12, R);
    g.use('trim'); for (let i = 0; i < 3; i++) g.at({ ry: i * 120 }, () => g.box(0, -L / 2 - 0.003, r * 0.97, 0.0065, L - 0.018, 0.0045, 0.0008)); g.use('trim').rod(-L * 0.55, -L * 0.55 + 0.006, r * 1.02, r * 1.02, { axis: 'y' });
  },
});
attachment({
  id: 'cell_crystal', label: 'Crystal core', group: 'Energy', fits: ['cell'], eras, params: [slider('length', 'Length', 0.04, 0.13, 0.075, 'mm')], slots: { body: metal, trim: { label: 'Claws', mat: mat('brass') }, glow: { label: 'Crystal', mat: mat('crystal', '#35d6ff') } },
  build({ g, p, host }) {
    const L = p.length, r = Math.min(host.w, host.d) * 0.46; g.use('body').box(0, 0.006, 0, host.w, 0.024, host.d, 0.002); g.use('glow').lathe([[0, -L], [r * 0.7, -L * 0.72], [r, -L * 0.3], [r * 0.75, 0.0], [0, 0.0]], { axis: 'y', seg: 6 });
    g.use('trim'); for (let i = 0; i < 4; i++) g.at({ ry: 45 + i * 90 }, () => g.limb(spline([v3(0, -0.001, r * 0.72), v3(0, -L * 0.2, r * 1.06), v3(0, -L * 0.42, r * 0.97)], g.low ? 4 : 8), t => ({ w: 0.0055 - 0.003 * t, h: 0.005 - 0.002 * t, e: 3 }), { normal: v3(1, 0, 0), seg: 6 }));
  },
});
attachment({
  id: 'sight_holo_panel', label: 'Projected sight', group: 'Optics', fits: ['rail'], facing: 'up', eras: ['scifi'], length: () => 0.07, params: [slider('size', 'Size', 0.8, 1.4, 1, 'x'), choice('shape', 'Frame', ['Open arms', 'Ring'])], slots: { body: metal, trim, glow },
  build({ g, p, anchor }) {
    const k = p.size, c = 0.013 + 0.022 * k; railClamp(g, 0, 0.055); g.use('body').plate([[-0.033, 0.003], [0.033, 0.003], [0.026, 0.0135, 0.004], [-0.022, 0.0135, 0.005]], 0.026, { bevel: 0.002 }); g.use('glow').both(() => g.box(0.013, 0.008, -0.004, 0.0012, 0.0026, 0.03, 0.0003));
    if (p.shape) { g.use('body').at({ y: c }, () => g.pipe(0.004, 0.016, 0.0235 * k, 0.0205 * k, { bevel: 0.001 })); g.use('glow').at({ y: c }, () => { g.pipe(0.0085, 0.0115, 0.0207 * k, 0.0195 * k, { bevel: 0.0003 }); }); }
    else { g.use('body').both(() => g.at({ z: 0.01 }, () => g.prism([[0.008, 0.012], [0.013, 0.0115], [0.023 * k, c], [0.021 * k, c + 0.018 * k, 0.001], [0.018 * k, c + 0.018 * k, 0.001], [0.019 * k, c]], -0.006, 0.006, { bevel: 0.0008 }))); g.use('glow').both(() => g.box(0.0195 * k, c + 0.008 * k, 0.01, 0.0036, 0.013 * k, 0.003, 0.0004)); }
    // the picture: a thin cross that hangs in the frame on hairlines
    const w = p.shape ? 0.0205 * k : 0.0195 * k; g.use('glow').box(0, c, 0.01, w * 2, 0.0005, 0.0005, 0); g.box(0, c - (c - 0.0132) / 2, 0.01, 0.0005, c - 0.0132, 0.0005, 0); g.at({ y: c }, () => g.pipe(0.0097, 0.0103, 0.0072 * k, 0.0066 * k, { bevel: 0 })); anchor('sight_eye', [0, c, -0.16]); anchor('sight_dot', [0, c, 0.01]);
  },
});
