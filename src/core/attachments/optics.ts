/** Things that sit on a rail and are looked through. Origin: rail surface, +Y away from the rail, +Z towards the target. */
import { mat } from '../materials';
import type { Builder, P2 } from '../mesh';
import { attachment, choice, slider } from '../registry';
import { turns } from '../motion';
import type { MountDef } from '../types';

export const body = { label: 'Body', mat: mat('anodised', '#1b1c1e') }, glass = { label: 'Glass', mat: mat('lens') }, dot = { label: 'Reticle', mat: mat('glow', '#ff2a1c') };
/** clamp that grips the rail from both sides, with a cross bolt */
export function railClamp(g: Builder, z: number, len: number, top = 0.006, slot = 'body') {
  g.use(slot).prism([[-0.0128, -0.0052, 0.001], [-0.0098, -0.0066], [-0.0098, -0.0032], [-0.0109, -0.0024], [-0.0082, 0.0002], [0.0082, 0.0002], [0.0109, -0.0024], [0.0098, -0.0032], [0.0098, -0.0066], [0.0128, -0.0052, 0.001], [0.0128, 0.002, 0.001], [0.0105, top], [-0.0105, top], [-0.0128, 0.002, 0.001]], z - len / 2, z + len / 2, { bevel: 0.0008 });
  g.right(() => g.at({ x: 0.0125, y: -0.0015, z, ry: 90 }, () => { g.lathe([[0, 0], [0.0046, 0], [0.0046, 0.0032], [0.004, 0.004], [0, 0.004]], { seg: 6 }); }));
}
/** knob with a ribbed rim, axis along local +Y */
export const knob = (g: Builder, r: number, h: number, slot = 'body') => { g.use(slot).rod(0, h * 0.2, r * 0.86, r * 0.86, { axis: 'y' }); g.use(slot, { pattern: 'ribs', size: 0.0016, grain: 'y' }).rod(h * 0.2, h * 0.92, r, r, { axis: 'y', bevel: 0.0006 }); g.use(slot).rod(h * 0.92, h, r * 0.8, r * 0.8, { axis: 'y' }); };
/** round hole for a bore to pass through */
export const circle = (r: number, y = 0, n = 16): P2[] => Array.from({ length: n }, (_, i) => [Math.cos(i / n * Math.PI * 2) * r, y + Math.sin(i / n * Math.PI * 2) * r]);
/** room for a magnifier right behind a sight whose rear end is `half` back and whose axis is h high; only when the rail goes on that far */
export const behind = (host: Record<string, number>, half: number, h: number): MountDef[] => (host.back >= half + 0.045 ? [{ id: 'behind', label: 'Behind the sight', kind: 'sight_back', pos: [0, 0, -half - 0.05], host: { h } }] : []);
/** the front edge of a tube takes caps and shades: r = outside radius there, open = radius of the glass */
export const lensFront = (h: number, z: number, r: number, open: number): MountDef => ({ id: 'front', label: 'Front lens', kind: 'lens_front', pos: [0, h, z], host: { r, open } });
/** lens set back inside a tube */
export const lens = (g: Builder, z: number, r: number, dir: 1 | -1) => g.use(g.glass ? 'clear' : 'glass').lathe([[0, z - dir * 0.003], [r, z - dir * 0.003], [r, z], [r * 0.6, z + dir * 0.0009], [0, z + dir * 0.0014]]);

attachment({
  id: 'red_dot', label: 'Tube red dot', group: 'Optics', fits: ['rail'], facing: 'up', eras: ['modern'], length: p => p.length * 0.6,
  params: [slider('length', 'Length', 0.045, 0.12, 0.066, 'mm'), slider('height', 'Height', 0.024, 0.046, 0.036, 'mm'), slider('tube', 'Tube diameter', 0.028, 0.04, 0.031, 'mm')],
  slots: { body, glass, dot },
  build({ g, p, host, mount, anchor }) {
    const r = p.tube / 2, h = p.height, L = p.length / 2;
    railClamp(g, 0, 0.028, 0.007);
    g.plate([[-0.012, 0.005], [0.012, 0.005], [0.009, h - r + 0.003], [-0.009, h - r + 0.003]], 0.013, { bevel: 0.0014 });
    g.at({ y: h }, () => {
      g.use('body').lathe([[r - 0.0026, -L], [r + 0.0012, -L], [r + 0.0018, -L + 0.001], [r + 0.0018, -L + 0.009], [r, -L + 0.0105], [r, L - 0.0145], [r + 0.0018, L - 0.012], [r + 0.0018, L - 0.001], [r + 0.0012, L], [r - 0.0026, L]], { ring: true });
      g.at({ y: r - 0.0015, z: 0.004 }, () => knob(g, 0.0062, 0.0095)); g.right(() => g.at({ x: r - 0.0015, z: 0.004, rz: -90 }, () => knob(g, 0.0062, 0.009)));
      g.at({ x: r - 0.002, z: 0.003, rz: -90 }, () => knob(g, 0.0085, 0.013));
      lens(g, L - 0.006, r - 0.0024, 1); lens(g, -L + 0.006, r - 0.0024, -1);
    });
    anchor('sight_eye', [0, h, -0.09]); anchor('sight_dot', [0, h, L]); behind(host, L, h).forEach(mount); mount(lensFront(h, L, r + 0.0018, r - 0.0026));
  },
});
/** small open sight: base plate at y = 0, window in front */
export function reflexBody(g: Builder) {
  g.use('body').plate([[-0.023, 0], [0.022, 0], [0.022, 0.0075, 0.002], [0.008, 0.0085], [-0.014, 0.0105, 0.004], [-0.023, 0.0085, 0.003]], 0.025, { bevel: 0.0014 });
  const W = 0.0135, H = 0.0285; // window frame
  g.at({ rx: -6, z: 0.0135 }, () => { g.prism([[-W, 0.004], [W, 0.004], [W, H - 0.004, 0.005], [W * 0.62, H, 0.004], [-W * 0.62, H, 0.004], [-W, H - 0.004, 0.005]], -0.004, 0.0045, { bevel: 0.0009, holes: [[[-W + 0.0022, 0.0095, 0.002], [W - 0.0022, 0.0095, 0.002], [W - 0.0022, H - 0.0058, 0.0045], [W * 0.56, H - 0.0024, 0.003], [-W * 0.56, H - 0.0024, 0.003], [-W + 0.0022, H - 0.0058, 0.0045]]] });
    g.use('clear').prism([[-W + 0.002, 0.009], [W - 0.002, 0.009], [W - 0.002, H - 0.006], [W * 0.56, H - 0.0022], [-W * 0.56, H - 0.0022], [-W + 0.002, H - 0.006]], -0.0006, 0.0006, { bevel: 0 }); });
  g.use('dot').rod(-0.0105, -0.0098, 0.0011, 0.0011, { bevel: 0 }); g.at({ y: 0.0102 }, () => g.rod(-0.0125, -0.0095, 0.0014));
  g.use('body'); g.both(() => { g.pin(0.0125, 0.0055, -0.008, 0.0032, 0.0008, false); g.pin(0.0125, 0.0045, 0.0125, 0.0018); });
}
attachment({
  id: 'reflex_sight', label: 'Open reflex sight', group: 'Optics', fits: ['rail', 'slide_cut'], facing: 'up', eras: ['modern'], length: () => 0.046,
  params: [slider('size', 'Size', 0.8, 1.3, 1, 'x'), slider('height', 'Riser', 0, 0.022, 0.004, 'mm')],
  slots: { body, glass, dot },
  build({ g, p, host, mount, anchor }) {
    const s = p.size, slide = host.slide === 1, y = slide ? 0 : 0.0055 + p.height; if (!slide) railClamp(g, 0, 0.034, 0.0055 + p.height);
    g.at({ y, s }, () => {
      reflexBody(g);
    });
    anchor('sight_eye', [0, y + 0.018 * s, -0.25]); anchor('sight_dot', [0, y + 0.018 * s, 0.0135]); if (!slide) behind(host, 0.023 * s, y + 0.018 * s).forEach(mount);
  },
});
attachment({
  id: 'holo_sight', label: 'Box holographic sight', group: 'Optics', fits: ['rail'], facing: 'up', eras: ['modern'], length: () => 0.09,
  params: [slider('length', 'Length', 0.8, 1.2, 1, 'x')], slots: { body, glass, dot },
  build({ g, p, host, mount, anchor }) {
    const L = 0.047 * p.length; railClamp(g, -0.012, 0.05, 0.004);
    g.use('body').plate([[-L, 0.001], [L, 0.001], [L, 0.014, 0.003], [L * 0.86, 0.0215], [-L * 0.35, 0.0215], [-L * 0.5, 0.019], [-L, 0.017, 0.004]], 0.033, { bevel: 0.0022 });
    // hood around the window
    g.at({ z: L * 0.35 }, () => g.prism([[-0.0195, 0.013], [0.0195, 0.013], [0.0195, 0.049, 0.006], [0.0155, 0.0535, 0.004], [-0.0155, 0.0535, 0.004], [-0.0195, 0.049, 0.006]], -0.021, 0.021, { bevel: 0.0014, holes: [[[-0.0158, 0.021, 0.002], [0.0158, 0.021, 0.002], [0.0158, 0.047, 0.004], [0.0135, 0.05, 0.003], [-0.0135, 0.05, 0.003], [-0.0158, 0.047, 0.004]]] }));
    g.use('clear').prism([[-0.0155, 0.0215], [0.0155, 0.0215], [0.0155, 0.0495], [-0.0155, 0.0495]], L * 0.35 + 0.012, L * 0.35 + 0.0135, { bevel: 0 });
    g.use('body'); for (const z of [-0.6, -0.8]) g.box(0, 0.0185, L * z, 0.012, 0.004, 0.006, 0.0012); g.both(() => { g.pin(0.0165, 0.0085, -L * 0.62, 0.0042, 0.001); g.pin(0.0195, 0.0195, L * 0.6, 0.0022); });
    g.at({ x: 0.0165, y: 0.0085, z: L * 0.35, ry: 90 }, () => g.rod(0, 0.003, 0.0052)); g.use('dot').box(0, 0.0212, L * 0.62, 0.006, 0.0006, 0.004, 0);
    anchor('sight_eye', [0, 0.036, -0.16]); anchor('sight_dot', [0, 0.036, L * 0.35 + 0.0125]); behind(host, L, 0.036).forEach(mount);
  },
});
/** a rifle scope: straight tube, eyepiece, turrets, objective bell */
export function scopeBody(g: Builder, h: number, L: number, obj: number, tube: number, o: { turret?: number; vintage?: boolean; /** something else goes where the left knob would be */ wheel?: boolean } = {}) {
  const r = tube / 2, R = obj / 2 + 0.003, e = r * 1.42, z0 = -L * 0.5, z1 = L * 0.5, t = o.turret ?? 1;
  g.at({ y: h }, () => {
    g.use('body', { grain: 'z' }).lathe([[e - 0.004, z0 + 0.006], [e - 0.0035, z0], [e, z0 + 0.001], [e, z0 + L * 0.1], [e * 0.97, z0 + L * 0.105], [e * 0.97, z0 + L * 0.19], [r, z0 + L * 0.24], [r, z1 - L * 0.3], [r * 1.04, z1 - L * 0.29], [R * 0.97, z1 - L * 0.13], [R, z1 - L * 0.11], [R, z1 - 0.001], [R - 0.0008, z1], [R - 0.003, z1], [R - 0.0034, z1 - 0.014],
      ...((g.glass ? [[R - 0.0034, z1 - L * 0.13], [r - 0.0026, z1 - L * 0.3], [r - 0.0026, z0 + L * 0.24], [e - 0.004, z0 + L * 0.1]] : [[0, z1 - 0.014], [0, z0 + 0.006]]) as [number, number][])], { ring: true });
    if (!o.vintage) { g.use('body', { pattern: 'ribs', size: 0.0024, grain: 'z' }).pipe(z0 + L * 0.2, z0 + L * 0.25, e * 0.99, r * 0.98); g.at({ z: z0 + L * 0.225, rz: -30 }, () => g.box(0, e, 0, 0.004, 0.006, L * 0.03, 0.001)); }
    const zt = -L * 0.03; // turrets
    const q = tube * 0.58, qd = 0.013 * (0.6 + t * 0.4);
    if (g.glass) g.use('body').prism([[-q, -q, 0.003], [q, -q, 0.003], [q, q, 0.003], [-q, q, 0.003]], zt - qd, zt + qd, { bevel: 0.003, holes: [circle(r - 0.0008)], rim: 0 }); else g.use('body').box(0, 0, zt, q * 2, q * 2, qd * 2, 0.003);
    const tr = 0.0085 * (0.8 + 0.4 * t), th = 0.011 * t + 0.003;
    g.at({ y: r * 1.1, z: zt }, () => knob(g, tr, th)); g.right(() => g.at({ x: r * 1.1, z: zt, rz: -90 }, () => knob(g, tr, th * 0.9))); if (!o.vintage && !o.wheel) g.at({ x: r * 1.1, z: zt, rz: -90 }, () => knob(g, tr * 1.15, th * 0.7));
    lens(g, z1 - 0.012, R - 0.0032, 1); lens(g, z0 + 0.0045, e - 0.0034, -1);
  });
}
attachment({
  id: 'scope', label: 'Rifle scope', group: 'Optics', fits: ['rail'], facing: 'up', eras: ['modern', 'coldwar'], length: p => p.length * 0.5,
  params: [slider('length', 'Length', 0.2, 0.4, 0.27, 'mm'), slider('objective', 'Front lens', 0.024, 0.056, 0.042, 'mm'), slider('height', 'Height', 0.03, 0.05, 0.039, 'mm'), slider('turret', 'Turret size', 0.5, 2, 1, 'x'), choice('mount', 'Mount', ['Two rings', 'One-piece'])],
  slots: { body, rings: { label: 'Rings', mat: mat('anodised', '#26282a') }, glass },
  build({ g, p, mount, anchor }) {
    const h = Math.max(p.height, p.objective / 2 + 0.007), L = p.length, tube = 0.03, zs = [-L * 0.16, L * 0.12]; scopeBody(g, h, L, p.objective, tube, { turret: p.turret });
    if (p.mount === 1) { g.use('rings').plate([[-L * 0.21, 0.004], [L * 0.17, 0.004], [L * 0.17, 0.0125, 0.002], [L * 0.09, h - 0.017], [-L * 0.13, h - 0.017], [-L * 0.21, 0.0125, 0.002]], 0.018, { bevel: 0.0016, holes: [[[-L * 0.09, 0.009, 0.002], [L * 0.05, 0.009, 0.002], [L * 0.035, h - 0.021, 0.002], [-L * 0.075, h - 0.021, 0.002]]] }); }
    for (const z of zs) { railClamp(g, z, 0.02, p.mount ? 0.007 : 0.009, 'rings'); if (!p.mount) g.use('rings').plate([[z - 0.0085, 0.006], [z + 0.0085, 0.006], [z + 0.0085, h - 0.014], [z - 0.0085, h - 0.014]], 0.017, { bevel: 0.0012 });
      g.at({ y: h }, () => { g.pipe(z - 0.009, z + 0.009, tube / 2 + 0.0034, tube / 2 - 0.0004); g.both(() => { g.box(tube / 2 + 0.0035, 0, z, 0.0075, 0.0095, 0.0175, 0.001); }); }); }
    anchor('sight_eye', [0, h, -L * 0.5 - 0.085]); anchor('scope_lens', [0, h, L * 0.5 - 0.012]); mount(lensFront(h, L / 2, p.objective / 2 + 0.003, p.objective / 2)); mount({ id: 'side', label: 'Beside the tube', kind: 'sight_side', pos: [0, h, L * 0.17], host: { r: tube / 2 } });
  },
});
attachment({
  id: 'prism_sight', label: 'Compact prism scope', group: 'Optics', fits: ['rail'], facing: 'up', eras: ['modern', 'coldwar'], length: () => 0.09,
  params: [slider('size', 'Size', 0.85, 1.2, 1, 'x')], slots: { body, glass, dot },
  build({ g, p, mount, anchor }) {
    const s = p.size; railClamp(g, 0, 0.05, 0.006);
    g.at({ s }, () => {
      const side: P2[] = [[-0.043, 0.012, 0.004], [-0.026, 0.004], [0.026, 0.004], [0.034, 0.012, 0.004], [0.052, 0.018, 0.003], [0.052, 0.05, 0.004], [0.022, 0.051, 0.006], [0.012, 0.056, 0.005], [-0.026, 0.056, 0.006], [-0.043, 0.048, 0.005]];
      if (!g.glass) g.use('body').plate(side, 0.031, { bevel: 0.0055, round: true });
      else { // the same housing as a shell round an open channel: two walls, floor, roof and both ends
        g.use('body').both(() => g.at({ x: 0.0146 }, () => g.plate(side, 0.0018, { bevel: 0.0009 })));
        g.plate([[-0.043, 0.012, 0.004], [-0.026, 0.004], [0.026, 0.004], [0.034, 0.012, 0.004], [0.052, 0.018, 0.003], [0.052, 0.0204], [-0.043, 0.0204]], 0.0285, { bevel: 0.0006 }); g.plate([[-0.043, 0.0476], [0.052, 0.0476], [0.052, 0.05], [0.022, 0.051, 0.006], [0.012, 0.056, 0.005], [-0.026, 0.056, 0.006], [-0.043, 0.048, 0.002]], 0.0285, { bevel: 0.0006 });
        for (const [z, y0, y1] of [[-0.041, 0.014, 0.0478], [0.05, 0.019, 0.0495]]) g.prism([[-0.0148, y0], [0.0148, y0], [0.0148, y1], [-0.0148, y1]], z - 0.0018, z + 0.0018, { bevel: 0.0004, holes: [circle(0.01345, 0.034)], rim: 0 });
      }
      g.at({ y: 0.034 }, () => { g.pipe(-0.062, -0.036, 0.0175, 0.014); g.pipe(0.046, 0.072, 0.0195, 0.0163); lens(g, -0.056, 0.0142, -1); lens(g, 0.064, 0.0165, 1); g.use('body', { pattern: 'ribs', size: 0.0024, grain: 'z' }).pipe(-0.054, -0.046, 0.0184, 0.015); });
      g.at({ y: 0.0545, z: -0.006 }, () => knob(g, 0.0075, 0.008)); g.right(() => g.at({ x: 0.0145, y: 0.036, z: -0.006, rz: -90 }, () => knob(g, 0.0075, 0.008)));
      g.use('dot').box(0, 0.0512, 0.034, 0.0032, 0.0022, 0.034, 0.0006);
    });
    anchor('sight_eye', [0, 0.034 * s, -0.11]); anchor('scope_lens', [0, 0.034 * s, 0.064 * s]); mount(lensFront(0.034 * s, 0.072 * s, 0.0195 * s, 0.0163 * s)); mount({ id: 'top', label: 'On top', kind: 'sight_top', pos: [0, 0.0532 * s, 0.031 * s] });
  },
});
attachment({
  id: 'vintage_scope', label: 'Early telescopic sight', group: 'Optics', fits: ['side_plate', 'drilled', 'rail'], facing: 'up', eras: ['wartime', 'coldwar', 'frontier'], length: () => 0.09,
  params: [slider('length', 'Length', 0.2, 0.46, 0.26, 'mm'), slider('tube', 'Tube diameter', 0.018, 0.03, 0.0265, 'mm')],
  slots: { body: { label: 'Body', mat: mat('blued') }, rings: { label: 'Mount', mat: mat('blued', '#2a2d31') }, glass },
  build({ g, p, host, anchor }) {
    const h = host.h ?? 0.036, L = p.length; scopeBody(g, h, L, p.tube * 1.32, p.tube, { turret: 0.7, vintage: true });
    for (const z of [-0.055, 0.045]) { g.use('rings'); g.at({ y: h }, () => g.pipe(z - 0.006, z + 0.006, p.tube / 2 + 0.0028, p.tube / 2 - 0.0004)); g.plate([[z - 0.0065, -0.004], [z + 0.0065, -0.004], [z + 0.0055, h - p.tube / 2], [z - 0.0055, h - p.tube / 2]], 0.0145, { bevel: 0.0012, holes: g.low ? [] : [[[z - 0.003, 0.004, 0.0028], [z + 0.003, 0.004, 0.0028], [z + 0.003, h - p.tube / 2 - 0.006, 0.0028], [z - 0.003, h - p.tube / 2 - 0.006, 0.0028]]] }); }
    g.plate([[-0.066, -0.006, 0.002], [0.056, -0.006, 0.002], [0.056, 0.002, 0.002], [-0.066, 0.002, 0.002]], 0.018, { bevel: 0.001 });
    anchor('sight_eye', [0, h, -L * 0.5 - 0.08]); anchor('scope_lens', [0, h, L / 2]);
  },
});
attachment({
  id: 'flip_sight', label: 'Folding iron sight', group: 'Optics', fits: ['rail'], facing: 'up', eras: ['modern', 'coldwar'], length: () => 0.03,
  params: [choice('which', 'Which', ['Rear', 'Front']), choice('state', 'Position', ['Up', 'Folded'])], slots: { body },
  build({ g, p, anchor }) {
    railClamp(g, 0, 0.026, 0.006); g.use('body').box(0, 0.0065, 0.002, 0.017, 0.005, 0.024, 0.0008);
    g.at({ y: 0.008, z: -0.006, rx: p.state ? -90 : 0 }, () => {
      g.both(() => g.box(0.0072, 0.004, 0, 0.0026, 0.011, 0.007, 0.0006)); if (p.which === 1) { g.box(0, 0.012, 0, 0.008, 0.016, 0.0042, 0.0008); g.at({ y: 0.0245 }, () => g.pipe(-0.004, 0.004, 0.0095, 0.0078)); g.rod(0.018, 0.0285, 0.0011, 0.0009, { axis: 'y' }); }
      else { g.box(0, 0.0125, 0, 0.0105, 0.017, 0.0036, 0.0008); g.at({ y: 0.0262 }, () => g.pipe(-0.002, 0.002, 0.0062, 0.0022)); }
    });
    anchor(p.which ? 'sight_front' : 'sight_eye', [0, 0.034, -0.006]);
  },
});
attachment({
  id: 'carry_handle', label: 'Carry-handle sight', group: 'Optics', fits: ['rail'], facing: 'up', eras: ['modern', 'coldwar'], length: () => 0.17, params: [], slots: { body },
  build({ g, anchor }) {
    railClamp(g, -0.052, 0.04, 0.005); railClamp(g, 0.052, 0.04, 0.005);
    g.use('body').plate([[-0.083, 0.002, 0.002], [0.082, 0.002, 0.002], [0.079, 0.02, 0.006], [0.058, 0.0375, 0.01], [-0.058, 0.0405, 0.004], [-0.083, 0.0405, 0.004]], 0.0165, { bevel: 0.0022, holes: [[[-0.05, 0.0085, 0.008], [0.062, 0.0085, 0.006], [0.049, 0.0275, 0.008], [-0.05, 0.0285, 0.008]]] });
    g.both(() => g.plate([[-0.083, 0.036, 0.002], [-0.052, 0.036, 0.002], [-0.056, 0.0535, 0.005], [-0.079, 0.0535, 0.005]], 0.0033, { bevel: 0.0008 })); g.both(() => g.at({ x: 0.0078 }, () => g.plate([[-0.083, 0.036, 0.002], [-0.052, 0.036, 0.002], [-0.056, 0.0535, 0.005], [-0.079, 0.0535, 0.005]], 0.0024, { bevel: 0.0006 })));
    g.at({ y: 0.0465, z: -0.069 }, () => g.pipe(-0.0015, 0.0015, 0.0055, 0.0014)); g.at({ x: 0.0085, y: 0.0435, z: -0.069, rz: -90 }, () => knob(g, 0.0062, 0.008)); g.right(() => g.at({ x: 0.0085, y: 0.0455, z: -0.069, rz: -90 }, () => knob(g, 0.0072, 0.0065)));
    anchor('sight_eye', [0, 0.0465, -0.12]);
  },
});
attachment({
  id: 'magnifier', label: 'Flip-aside magnifier', group: 'Optics', fits: ['sight_back'], params: [choice('state', 'Position', ['In line', 'Flipped aside']), slider('size', 'Size', 0.9, 1.15, 1, 'x')], slots: { body, glass },
  build({ g, p, host, part, anchor }) {
    const h = host.h, r = 0.0158 * p.size, L = 0.036, x = 0.0205, y = 0.0095; railClamp(g, 0, 0.032, 0.006); g.use('body').box(0.004, 0.0075, 0, 0.03, 0.006, 0.028, 0.0012);
    for (const z of [-0.011, 0.011]) g.box(x, y, z, 0.009, 0.0095, 0.006, 0.0012); g.at({ x, y }, () => g.rod(-0.0165, 0.0165, 0.0022));
    // the tube swings about the hinge on the left; its node sits on the hinge
    part('magnifier', [x, y, 0], q => q.at({ rz: p.state ? -90 : 0 }, () => {
      q.use('body').box(0, 0.0005, 0, 0.0085, 0.0095, 0.0152, 0.0012); q.prism([[0.0042, -0.0035], [0.0042, h - y - 0.002, 0.004], [-x + r * 0.5, h - y + 0.002], [-x + 0.004, h - y - r * 0.8], [-0.0052, h - y - r - 0.003, 0.004], [-0.0042, -0.0035]], -0.0072, 0.0072, { bevel: 0.0012 });
      q.at({ x: -x, y: h - y }, () => { const e = r - 0.0026;
        q.use('body').lathe([[e, -L], [r + 0.0014, -L], [r + 0.0024, -L + 0.0015], [r + 0.0024, -L + 0.013], [r, -L + 0.015], [r, -0.0125], [r + 0.0026, -0.0115], [r + 0.0026, 0.0115], [r, 0.0125], [r, L - 0.014], [r + 0.0022, L - 0.012], [r + 0.0022, L - 0.001], [r + 0.0014, L], [e, L]], { ring: true });
        q.use('body', { pattern: 'ribs', size: 0.0022, grain: 'z' }).pipe(-L + 0.002, -L + 0.012, r + 0.003, r); lens(q, L - 0.005, e + 0.0003, 1); lens(q, -L + 0.004, e + 0.0003, -1); });
    }), [turns('fold', p.state ? [0, 0, 1] : [0, 0, -1], Math.PI / 2)]);
    if (!p.state) anchor('sight_eye', [0, h, -L - 0.05]);
  },
});
attachment({
  id: 'thermal_scope', label: 'Thermal scope', group: 'Optics', fits: ['rail'], facing: 'up', eras: ['modern'], length: () => 0.12, params: [slider('length', 'Length', 0.13, 0.2, 0.155, 'mm'), slider('objective', 'Front lens', 0.03, 0.05, 0.04, 'mm'), choice('state', 'Screen', ['Off', 'On'], 1)],
  slots: { body: { label: 'Body', mat: mat('polymer', '#2b2d2c') }, rubber: { label: 'Eye cup', mat: mat('rubber') }, front: { label: 'Front lens', mat: mat('lens', '#5c3522') }, screen: { label: 'Screen', mat: mat('glow', '#ff8a2b') }, glass },
  build({ g, p, anchor }) {
    const L = p.length / 2, R = p.objective / 2 + 0.003, h = Math.max(0.036, R + 0.009), w = 0.0225; railClamp(g, -0.028, 0.028, 0.008); railClamp(g, 0.028, 0.028, 0.008); g.use('body').plate([[-0.044, 0.004], [0.044, 0.004], [0.05, h - 0.015], [-0.05, h - 0.015]], 0.021, { bevel: 0.0014 });
    // chamfered housing, wider in front
    g.at({ y: h }, () => { const sec = (a: number, c: number): P2[] => [[-a + c, -a * 0.92], [a - c, -a * 0.92], [a, -a * 0.92 + c], [a, a * 0.92 - c], [a - c, a * 0.92], [-a + c, a * 0.92], [-a, a * 0.92 - c], [-a, -a * 0.92 + c]];
      g.prism(sec(w, 0.007), -L + 0.034, L - 0.038, { bevel: 0.0022 }); g.prism(sec(Math.max(w + 0.0022, R * 0.98), 0.008), L - 0.052, L - 0.026, { bevel: 0.0022 }); g.pipe(L - 0.03, L, R, R - 0.0032, { depth: 0.012 }); for (let i = 0; i < 3; i++) g.pipe(L - 0.0215 + i * 0.006, L - 0.0185 + i * 0.006, R + 0.0012, R - 0.001);
      g.use('front').lathe([[0, L - 0.0125], [R - 0.003, L - 0.0125], [R - 0.003, L - 0.0085], [R * 0.5, L - 0.0065], [0, L - 0.006]]);
      g.use('body').rod(-L + 0.02, -L + 0.036, 0.0185, 0.0195); g.use('rubber', { pattern: 'ribs', size: 0.0032, grain: 'z' }).lathe([[0.0138, -L], [0.0175, -L + 0.0005], [0.0188, -L + 0.004], [0.0165, -L + 0.012], [0.0172, -L + 0.023], [0.0138, -L + 0.023]], { ring: true }); g.use(p.state ? 'screen' : 'glass').rod(-L + 0.0165, -L + 0.021, 0.0139, 0.0139, { bevel: 0 });
      g.use('rubber'); for (let i = 0; i < 3; i++) g.at({ y: w * 0.92 - 0.0004, z: -0.012 + i * 0.015 }, () => g.rod(0, 0.0022, 0.0046, 0.0042, { axis: 'y' })); g.use('body').at({ x: w - 0.001, z: 0.004, rz: -90 }, () => { g.rod(0, 0.007, 0.0128, 0.0122, { axis: 'y' }); g.box(0, 0.0078, 0, 0.019, 0.003, 0.0035, 0.0006); }); g.both(() => g.at({ x: w }, () => g.plate([[-L + 0.046, -0.006, 0.002], [L - 0.062, -0.006, 0.002], [L - 0.068, 0.006, 0.002], [-L + 0.046, 0.006, 0.002]], 0.0022, { bevel: 0.0007 }))); });
    anchor('sight_eye', [0, h, -L - 0.03]); anchor('scope_lens', [0, h, L]);
  },
});
attachment({
  id: 'night_scope', label: 'Night-vision scope', group: 'Optics', fits: ['rail'], facing: 'up', eras: ['modern', 'coldwar'], length: () => 0.14, params: [slider('length', 'Length', 0.18, 0.3, 0.22, 'mm'), choice('lamp', 'Infrared lamp', ['No', 'Yes'], 1), choice('state', 'Screen', ['Off', 'On'], 1)],
  slots: { body: { label: 'Body', mat: mat('parkerized', '#33362f') }, rubber: { label: 'Eye cup', mat: mat('rubber') }, glass, screen: { label: 'Screen', mat: mat('glow', '#5dff7a') }, lamp: { label: 'Lamp glass', mat: mat('lens', '#3a1014') } },
  build({ g, p, anchor }) {
    const L = p.length / 2, R = 0.0315, h = 0.044; for (const z of [-0.045, 0.045]) railClamp(g, z, 0.03, 0.009); g.use('body').plate([[-0.062, 0.005], [0.062, 0.005], [0.054, h - 0.018, 0.004], [-0.054, h - 0.018, 0.004]], 0.019, { bevel: 0.0016, holes: [[[-0.026, 0.011, 0.003], [0.026, 0.011, 0.003], [0.02, h - 0.027, 0.003], [-0.02, h - 0.027, 0.003]]] });
    g.at({ y: h }, () => {
      g.use('body', { grain: 'z' }).lathe([[0, -L + 0.028], [0.018, -L + 0.026], [0.0195, -L + 0.03], [0.0195, -L * 0.52], [0.0255, -L * 0.4], [0.0268, -L * 0.38], [0.0268, -L * 0.32], [0.0255, -L * 0.3], [0.0255, L * 0.28], [0.0235, L * 0.32], [0.0235, L * 0.42], [R - 0.001, L * 0.56], [R, L * 0.6], [R, L - 0.001], [R - 0.001, L], [R - 0.0034, L], [R - 0.0038, L - 0.014], [0, L - 0.014]]); g.use('body', { pattern: 'ribs', size: 0.003, grain: 'z' }).pipe(L * 0.64, L * 0.8, R + 0.0014, R - 0.001);
      lens(g, L - 0.0105, R - 0.0036, 1); g.use('rubber', { pattern: 'ribs', size: 0.0034, grain: 'z' }).lathe([[0.0145, -L], [0.0188, -L + 0.0006], [0.0205, -L + 0.005], [0.0176, -L + 0.013], [0.0186, -L + 0.032], [0.0145, -L + 0.032]], { ring: true }); g.use(p.state ? 'screen' : 'glass').rod(-L + 0.021, -L + 0.0285, 0.0146, 0.0146, { bevel: 0 });
      g.at({ y: 0.024, z: -L * 0.12 }, () => knob(g, 0.0095, 0.0105)); g.at({ x: 0.0245, z: -L * 0.12, rz: -90 }, () => { knob(g, 0.0125, 0.011); });
      if (p.lamp) { const y = 0.0255 + 0.0205; g.use('body').box(0, 0.029, L * 0.12, 0.011, 0.012, 0.03, 0.0015); g.at({ y }, () => { g.use('body').lathe([[0, -0.052 + L * 0.12], [0.0118, -0.052 + L * 0.12], [0.013, -0.05 + L * 0.12], [0.013, L * 0.3], [0.0185, L * 0.3 + 0.02], [0.0185, L * 0.3 + 0.042], [0.0165, L * 0.3 + 0.042], [0.016, L * 0.3 + 0.036], [0, L * 0.3 + 0.036]]); g.use('lamp').rod(L * 0.3 + 0.0355, L * 0.3 + 0.0385, 0.0162, 0.0162, { bevel: 0 }); }); anchor('light', [0, y, L * 0.3 + 0.042]); }
    });
    anchor('sight_eye', [0, h, -L - 0.03]); anchor('scope_lens', [0, h, L]);
  },
});
attachment({
  id: 'side_sight', label: 'Angled backup sight', group: 'Optics', fits: ['sight_side', 'rail'], facing: 'up', eras: ['modern', 'coldwar'], length: () => 0.03, params: [choice('side', 'Side', ['Right', 'Left']), slider('size', 'Size', 0.65, 1, 0.8, 'x')], slots: { body, glass, dot },
  build({ g, p, host, anchor }) {
    // leans out by 45 degrees, so that tilting the weapon brings it in front of the eye
    const tube = host.r, s = p.size, a = p.side ? -45 : 45, top = tube ? tube + 0.0135 : 0.027, k = Math.SQRT1_2 * (p.side ? 1 : -1); if (tube) g.use('body').pipe(-0.0055, 0.0055, tube + 0.0036, tube - 0.0004); else railClamp(g, 0, 0.026, 0.008);
    g.at({ rz: a }, () => { g.use('body').plate([[-0.0055, tube ? tube : 0.002], [0.0055, tube ? tube : 0.002], [0.014, top + 0.0005], [-0.014, top + 0.0005]], 0.0115, { bevel: 0.001 }); g.box(0, top, 0, 0.0225 * s, 0.003, 0.044 * s, 0.0008); g.at({ y: top + 0.001, s }, () => reflexBody(g)); });
    const e = top + 0.001 + 0.018 * s; anchor('side_eye', [k * e, Math.SQRT1_2 * e, -0.2], [0, 0, a]);
  },
});
