/** Angular parts for near-future weapons. Muzzles: origin at the end of the barrel, host r = half the barrel block. Cells: origin at the mouth of the well, host w/d = its size. */
import { mat } from '../materials';
import type { P2 } from '../mesh';
import { attachment, choice, slider } from '../registry';
import { armour, counter, lightLine, octo, slits } from '../techkit';
import type { Era } from '../types';
import { railClamp } from './optics';

const eras: Era[] = ['future', 'scifi'];
const slots = { body: { label: 'Body', mat: mat('anodised', '#1f2225', 0.2) }, shell: { label: 'Armour', mat: mat('polymer', '#34383c') }, glow: { label: 'Light', mat: mat('glow', '#ff7a1f') } };
const muzzle = { fits: ['emitter' as const], group: 'Energy' as const, eras, slots };

attachment({
  ...muzzle, id: 'emitter_shroud', label: 'Slab muzzle brake', params: [slider('length', 'Length', 0.035, 0.1, 0.055, 'mm'), slider('size', 'Size', 1, 1.6, 1.25, 'x')],
  build({ g, p, host, anchor }) {
    const r = host.r * p.size, L = p.length, n = Math.max(1, Math.round((L - 0.014) / 0.017)); g.use('body').prism(octo(r * 1.55, r * 2.1, r * 0.4), -0.004, L - 0.004, { bevel: 0.001, holes: [octo(r * 0.8, r * 0.8, r * 0.2)] });
    armour(g, r * 1.16, [[0.001, -r * 1.05], [L - 0.012, -r * 1.05], [L, -r * 0.2], [L, r * 0.6], [L - 0.008, r * 1.1], [0.001, r * 1.1]], { t: r * 0.44, slot: 'shell', holes: slits(0.008, L - 0.007, n, 0.0, r * 1.0, 0.5, 0.56) });
    g.use('shell').box(0, r * 1.08, L / 2 - 0.004, r * 1.1, r * 0.3, L - 0.012, 0.0012); g.use('glow').both(() => g.box(r * 0.785, 0, L / 2, 0.0014, r * 0.7, L * 0.62, 0)); anchor('muzzle_point', [0, 0, L]);
  },
});
attachment({
  ...muzzle, id: 'emitter_split', label: 'Split-jaw emitter', params: [slider('length', 'Length', 0.04, 0.12, 0.066, 'mm'), slider('gap', 'Gap', 0.3, 1, 0.55, 'x')],
  build({ g, p, host, anchor }) {
    const r = host.r, L = p.length, h = r * p.gap * 0.5; g.use('body').prism(octo(r * 2, r * 2.2, r * 0.5), -0.004, 0.016, { bevel: 0.0014 });
    for (const k of [1, -1]) g.use('shell').plate([[0.002, k * h], [L - (k < 0 ? 0.012 : 0), k * h], [L + (k < 0 ? -0.01 : 0.003), k * (h + r * 0.3)], [L * 0.62, k * (h + r * 1.05)], [0.002, k * (h + r * 1.1)]] as P2[], r * 1.9, { bevel: r * 0.24 });
    g.use('glow').box(0, 0, L * 0.4, r * 0.7, h * 2 + 0.001, L * 0.66, 0); g.use('body').both(() => g.box(r * 0.62, 0, L * 0.3, r * 0.36, h * 2 + 0.002, L * 0.3, 0.0005)); anchor('muzzle_point', [0, 0, L]);
  },
});
attachment({
  ...muzzle, id: 'emitter_block', label: 'Angular silencer', params: [slider('length', 'Length', 0.09, 0.22, 0.15, 'mm'), slider('size', 'Size', 1, 1.7, 1.35, 'x')],
  build({ g, p, host, anchor }) {
    const r = host.r * p.size, L = p.length; g.use('body').prism(octo(r * 1.8, r * 2.3, r * 0.6), -0.004, L, { bevel: 0.0016, holes: [octo(r * 0.7, r * 0.7, r * 0.18)] }); g.use('body').box(0, 0, L - 0.018, r * 0.8, r * 0.8, 0.004, 0);
    armour(g, r * 1.12, [[0.012, -r * 0.8], [L - 0.022, -r * 0.8], [L - 0.01, -r * 0.1], [0.024, -r * 0.1]], { t: r * 0.36, slot: 'shell' }); armour(g, r * 1.12, [[0.028, r * 0.14], [L - 0.006, r * 0.14], [L - 0.012, r * 0.85], [0.014, r * 0.85]], { t: r * 0.36, slot: 'shell' }); lightLine(g, r * 0.96, [[0.028, r * 0.02], [L * 0.4, r * 0.02]], r * 0.13); anchor('muzzle_point', [0, 0, L]);
  },
});
attachment({
  id: 'cell_slab', label: 'Slab magazine', group: 'Energy', fits: ['cell'], eras, params: [slider('length', 'Length', 0.06, 0.2, 0.12, 'mm'), slider('rake', 'Slant', 0, 0.4, 0.18, 'x'), choice('window', 'Charge window', ['Slits', 'Strip', 'None'])], slots,
  build({ g, p, host }) {
    const { w, d } = host, L = p.length, k = p.rake, at = (y: number) => -y * k; // how far forward the slab has come at depth y
    g.use('body').plate([[-d / 2, 0.016], [d / 2, 0.016], [d / 2, -0.004], [at(-L) + d / 2, -L], [at(-L) - d / 2 + 0.006, -L - 0.004], [-d / 2, -0.012]], w, { bevel: 0.003 });
    const a = -0.016, b = -L + 0.01, hole = (): P2[][] => { const n = Math.max(2, Math.round((a - b) / 0.017)), s = (a - b - 0.012) / n; return p.window === 0 ? Array.from({ length: n }, (_, i) => { const y = a - 0.006 - s * (i + 0.5), z = at(y); return [[z - d * 0.2, y - s * 0.32], [z + d * 0.2, y - s * 0.2], [z + d * 0.2, y + s * 0.32], [z - d * 0.2, y + s * 0.2]] as P2[]; }) : p.window === 1 ? [[[at(b) + d * 0.05, b + 0.008], [at(b) + d * 0.22, b + 0.01], [at(a) + d * 0.22, a - 0.006], [at(a) + d * 0.05, a - 0.008]]] : []; };
    armour(g, w / 2 + 0.0026, [[at(b) - d * 0.38, b], [at(b) + d * 0.42, b + 0.003], [at(a) + d * 0.42, a], [at(a) - d * 0.38, a - 0.003]], { t: 0.005, slot: 'shell', bevel: 0.0014, holes: hole() });
    if (p.window < 2) g.use('glow').both(() => g.at({ x: w / 2 - 0.0002 }, () => g.plate([[at(b) - d * 0.24, b + 0.005], [at(b) + d * 0.26, b + 0.006], [at(a) + d * 0.26, a - 0.004], [at(a) - d * 0.24, a - 0.005]], 0.0016, { bevel: 0 })));
    g.use('shell').plate([[at(-L) - d / 2 - 0.001, -L - 0.01], [at(-L) + d / 2 + 0.002, -L - 0.006], [at(-L) + d / 2 + 0.002, -L + 0.006], [at(-L) - d / 2 - 0.001, -L + 0.002]], w + 0.004, { bevel: 0.0024 });
  },
});
attachment({
  id: 'sight_smart', label: 'Smart scope', group: 'Optics', fits: ['rail'], facing: 'up', eras, length: p => p.length * 0.62, params: [slider('length', 'Length', 0.09, 0.24, 0.13, 'mm'), slider('size', 'Size', 0.85, 1.3, 1, 'x')], slots: { ...slots, lens: { label: 'Lens', mat: mat('lens') } },
  build({ g, p, anchor }) {
    const k = p.size, L = p.length / 2, c = 0.031 * k + 0.002, w = 0.034 * k, h = 0.036 * k, b = c - h / 2; railClamp(g, -L * 0.36, 0.022); railClamp(g, L * 0.36, 0.022); g.use('body').plate([[-L * 0.62, 0.004], [L * 0.62, 0.004], [L * 0.5, b + 0.004], [-L * 0.5, b + 0.004]], 0.018, { bevel: 0.002 });
    const bore = g.glass ? { holes: [octo(w * 0.64, h * 0.72, 0.005 * k, c)], rim: 0 } : {};
    g.prism(octo(w * 0.86, h, 0.008 * k, c), -L + 0.004, L - 0.004, { bevel: 0.002, ...bore }); // body, then a hood in front, a screen behind and armour in between
    g.use('shell').prism(octo(w * 1.06, h * 1.08, 0.009 * k, c), L - 0.03, L + 0.004, { bevel: 0.0022, holes: [octo(w * 0.8, h * 0.8, 0.006 * k, c)] }); g.use(g.glass ? 'clear' : 'lens').prism(octo(w * 0.82, h * 0.82, 0.006 * k, c), g.glass ? L - 0.003 : L - 0.012, g.glass ? L - 0.0018 : L - 0.0085, { bevel: 0 });
    armour(g, w * 0.54, [[-L + 0.018, b + 0.004], [L - 0.05, b + 0.004], [L - 0.036, c + 0.004], [L - 0.036, c + h * 0.4], [-L + 0.03, c + h * 0.4], [-L + 0.018, c + h * 0.1]], { t: 0.005, slot: 'shell', holes: slits(-L * 0.4, L - 0.05, Math.max(2, Math.round(L / 0.022)), c + 0.001, 0.008 * k) }); lightLine(g, w * 0.45, [[-L * 0.42, c + 0.001], [L - 0.05, c + 0.001]], 0.008 * k);
    g.use('body').box(0, c + h * 0.5 + 0.002, -L * 0.1, 0.014 * k, 0.008, L * 0.7, 0.002); if (g.glass) g.use('clear').prism(octo(w * 0.66, h * 0.74, 0.005 * k, c), -L + 0.005, -L + 0.0062, { bevel: 0 }); else counter(g, { y: c - 0.0115 * k, z: -L + 0.0035 }, 88, 0.024 * k, 0.021 * k); anchor('sight_eye', [0, c, -L - 0.07]);
  },
});
attachment({
  id: 'sight_frame', label: 'Slim holographic sight', group: 'Optics', fits: ['rail'], facing: 'up', eras, length: () => 0.044, params: [slider('size', 'Size', 0.75, 1.3, 1, 'x')], slots,
  build({ g, p, anchor }) {
    const k = p.size, w = 0.017 * k, h = 0.031 * k, c = 0.0105 + h * 0.52; railClamp(g, 0, 0.034); g.use('body').plate([[-0.022, 0.003], [0.024, 0.003], [0.02, 0.0095], [-0.008, 0.0115], [-0.022, 0.008]], 0.024, { bevel: 0.002 });
    g.at({ rx: 0 }, () => { g.use('shell').prism([[-w * 0.85, 0.008], [w * 0.85, 0.008], [w, 0.014], [w, 0.0105 + h - 0.006], [w - 0.007, 0.0105 + h], [-w + 0.007, 0.0105 + h], [-w, 0.0105 + h - 0.006], [-w, 0.014]], 0.004, 0.017, { bevel: 0.0014, holes: [[[-w * 0.8, 0.0125], [w * 0.8, 0.0125], [w - 0.0026, 0.016], [w - 0.0026, 0.0105 + h - 0.007], [w - 0.008, 0.0105 + h - 0.0026], [-w + 0.008, 0.0105 + h - 0.0026], [-w + 0.0026, 0.0105 + h - 0.007], [-w + 0.0026, 0.016]]] }); });
    // aiming mark: a chevron on a hairline
    g.use('glow').box(0, (c + 0.011) / 2 - 0.001, 0.01, 0.0005, c - 0.012, 0.0005, 0); g.both(() => g.at({ y: c, z: 0.01, rz: 0 }, () => g.prism([[0, 0], [0.0045 * k, -0.005 * k], [0.0045 * k, -0.0036 * k], [0, 0.0014 * k]], -0.0003, 0.0003, { bevel: 0 }))); g.both(() => g.box(w * 0.7, c - 0.001, 0.01, w * 0.62, 0.0006, 0.0005, 0)); g.both(() => g.box(0.0121, 0.0065, -0.006, 0.001, 0.0018, 0.018, 0)); anchor('sight_eye', [0, c, -0.16]); anchor('sight_dot', [0, c, 0.01]);
  },
});
attachment({
  id: 'grip_blade', label: 'Blade foregrip', group: 'Under barrel', fits: ['rail', 'slot'], facing: 'down', eras, length: () => 0.06, params: [slider('length', 'Length', 0.045, 0.09, 0.064, 'mm')], slots: { ...slots, grip: { label: 'Grip', mat: mat('rubber', '#151617') } },
  build({ g, p, anchor }) { // the mount looks down, so +Y points at the ground
    const L = p.length; railClamp(g, 0, 0.056, 0.007); g.use('shell').plate([[-0.03, 0.003], [0.034, 0.003], [0.026, 0.013], [0.012, 0.02], [-0.002, L], [-0.022, L + 0.003], [-0.026, L - 0.006], [-0.016, 0.018]], 0.025, { bevel: 0.0055 }); g.use('grip', { pattern: 'stipple', size: 0.0016 }).both(() => g.at({ x: 0.0116 }, () => g.plate([[-0.011, 0.02], [0.006, 0.02], [-0.006, L - 0.008], [-0.019, L - 0.006]], 0.004, { bevel: 0.0008 }))); anchor('hand_l_grip', [0, L * 0.5, 0]);
  },
});
