/** Shoulder stocks. Origin at the back of the receiver on the bore line; they extend along -Z. host: r = radius of a tube that fits, h = height of the receiver's back. */
import { mat } from '../materials';
import { spline, v3, type Builder } from '../mesh';
import { attachment, choice, slider } from '../registry';
import { buttMounts } from '../sleeve';

const poly = { label: 'Body', mat: mat('polymer') }, pad = { label: 'Butt pad', mat: mat('rubber') }, metal = { label: 'Metal parts', mat: mat('anodised', '#26282a') };
export const tube = (g: Builder, L: number, r: number) => { g.use('metal').rod(-L, 0.001, r, r, { bevel: 0.0012 }); g.pipe(-0.0085, -0.002, r + 0.0038, r - 0.002); for (let i = 0; i < 6 && !g.low; i++) g.at({ rz: i * 60 }, () => g.box(r + 0.0032, 0, -0.0052, 0.0026, 0.004, 0.006, 0.0004)); g.box(0, -r - 0.0015, -L / 2 - 0.01, 0.008, 0.006, L - 0.03, 0.001); };
/** rubber plate at the shoulder, z = its front face */
export const buttpad = (g: Builder, z: number, y0: number, y1: number, w = 0.036, thick = 0.012, slot = 'pad') => { g.use(slot, { pattern: 'ribs', size: 0.0052, grain: 'y' }).plate([[z - thick, y0 + 0.004, 0.006], [z + 0.0005, y0, 0.002], [z + 0.0005, y1, 0.002], [z - thick * 0.8, y1 - 0.001, 0.005], [z - thick * 0.62, (y0 + y1) / 2]], w, { bevel: 0.003, round: true }); };

attachment({
  id: 'stock_collapsible', label: 'Collapsible stock', group: 'Stocks', fits: ['stock'], eras: ['modern', 'coldwar'], params: [slider('extend', 'Pulled out', 0, 0.075, 0.04, 'mm'), choice('shape', 'Shape', ['Open', 'Solid'])], slots: { body: poly, pad, metal },
  build({ g, p, host }) {
    const r = host.r, L = 0.182, z = -0.108 - p.extend, b = z - 0.085; tube(g, L, r);
    // sleeve around the tube, then the triangular frame down to the shoulder
    g.use('body').loft([{ t: b + 0.006, o: 0, w: 0.038, h: 0.041, e: 3 }, { t: z + 0.028, o: 0, w: 0.036, h: 0.039, e: 2.8 }], { linear: true, round: 0.0015 });
    g.plate([[b, -0.098, 0.004], [b + 0.022, -0.1, 0.01], [z + 0.018, -0.032, 0.02], [z + 0.026, -0.012, 0.004], [z + 0.022, 0.003], [b, 0.0165, 0.003]], 0.031, { bevel: 0.0038, round: true, holes: p.shape ? [] : [[[b + 0.012, -0.079, 0.005], [b + 0.021, -0.082, 0.005], [z - 0.004, -0.0335, 0.008], [z - 0.009, -0.0225, 0.004], [b + 0.012, -0.0225, 0.004]]] });
    g.both(() => g.at({ x: 0.0155 }, () => g.plate([[b + 0.004, -0.018, 0.003], [z + 0.012, -0.018, 0.003], [z + 0.006, -0.006, 0.003], [b + 0.004, -0.004, 0.003]], 0.005, { bevel: 0.0014 }))); g.box(0, -0.0245, z + 0.018, 0.014, 0.008, 0.032, 0.002);
    g.both(() => g.pin(0.0155, -0.026, b + 0.0085, 0.0052, 0.0006, false)); buttpad(g, b, -0.1, 0.0175, 0.0335);
  },
});
attachment({
  id: 'stock_fixed', label: 'Fixed synthetic stock', group: 'Stocks', fits: ['stock'], eras: ['modern', 'coldwar'], params: [slider('length', 'Length', 0.2, 0.29, 0.245, 'mm')], slots: { body: poly, pad },
  build({ g, p, host, mount }) {
    const L = -p.length, h = host.h; const keys = [{ t: L, o: -0.044, w: 0.038, h: 0.126, e: 3.2 }, { t: L + 0.05, o: -0.036, w: 0.037, h: 0.108, e: 3 }, { t: L * 0.45, o: -0.013, w: 0.035, h: 0.063, e: 2.8 }, { t: -0.02, o: -0.002, w: 0.034, h: Math.min(0.042, h), e: 2.6 }, { t: 0.001, o: 0, w: 0.034, h: Math.min(0.04, h), e: 2.6 }]; g.use('body').loft(keys, { steps: 5 }); buttMounts(keys, { shells: host.shells ?? 0 }).forEach(mount);
    buttpad(g, L, -0.106, 0.018, 0.0375, 0.009); g.both(() => g.pin(0.0172, -0.04, L + 0.03, 0.004, 0.0006));
  },
});
attachment({
  id: 'stock_precision', label: 'Adjustable marksman stock', group: 'Stocks', fits: ['stock'], eras: ['modern'], params: [slider('length', 'Length', 0.2, 0.28, 0.235, 'mm'), slider('cheek', 'Cheek rest height', 0, 0.03, 0.012, 'mm')], slots: { body: poly, pad, metal },
  build({ g, p, host }) {
    const L = -p.length; tube(g, p.length - 0.03, host.r);
    g.use('body').plate([[L, -0.102, 0.004], [L + 0.05, -0.104, 0.008], [L + 0.098, -0.05, 0.02], [-0.03, -0.024, 0.01], [-0.028, 0.004, 0.004], [L, 0.016, 0.004]], 0.0315, { bevel: 0.004, round: true, holes: [[[L + 0.02, -0.066, 0.006], [L + 0.044, -0.07, 0.006], [L + 0.082, -0.0345, 0.01], [L + 0.076, -0.0225, 0.004], [L + 0.02, -0.0225, 0.004]]] });
    g.use('body').loft([{ t: L + 0.02, o: 0.012 + p.cheek, w: 0.036, h: 0.018, e: 2.6 }, { t: L + 0.075, o: 0.013 + p.cheek, w: 0.038, h: 0.02, e: 2.5 }, { t: -0.05, o: 0.012 + p.cheek, w: 0.035, h: 0.018, e: 2.6 }], { round: 0.004 }); g.use('metal'); for (const z of [L + 0.055, L + 0.115]) g.rod(0, 0.012 + p.cheek, 0.0035, 0.0035, { axis: 'y' });
    g.right(() => g.at({ x: 0.0155, y: -0.006, z: L + 0.085, rz: -90 }, () => g.use('metal', { pattern: 'ribs', size: 0.002, grain: 'y' }).rod(0, 0.009, 0.0085, 0.0085, { axis: 'y' })));
    g.use('metal'); for (const y of [-0.075, -0.01]) g.at({ y }, () => g.rod(L - 0.012, L + 0.01, 0.0042)); g.box(0, -0.043, L - 0.0145, 0.03, 0.112, 0.006, 0.001); buttpad(g, L - 0.017, -0.102, 0.016, 0.036, 0.016);
  },
});
attachment({
  id: 'stock_folding', label: 'Side-folding stock', group: 'Stocks', fits: ['stock'], eras: ['modern', 'coldwar'], params: [choice('state', 'Position', ['Open', 'Folded']), slider('length', 'Length', 0.18, 0.26, 0.225, 'mm')], slots: { body: { label: 'Frame', mat: mat('parkerized', '#2a2c2b') }, pad },
  build({ g, p, host }) {
    const h = host.h, L = p.length; g.use('body').box(0, -h * 0.32, -0.007, 0.03, h * 0.62, 0.016, 0.002); g.at({ x: 0.0165, y: -h * 0.32, z: -0.012 }, () => g.rod(-h * 0.33, h * 0.33, 0.0062, 0.0062, { axis: 'y' }));
    g.at({ x: p.state ? 0.0165 : 0, y: -h * 0.32, z: -0.014, ry: p.state ? 176 : 0 }, () => {
      g.use('body').plate([[0.001, h * 0.24, 0.003], [-L, h * 0.3, 0.004], [-L - 0.004, h * 0.3 - 0.112, 0.004], [-L + 0.016, h * 0.3 - 0.114, 0.006], [-L * 0.42, -h * 0.28, 0.02], [0.001, -h * 0.24, 0.003]], 0.013, { bevel: 0.0024, holes: [[[-0.024, h * 0.1, 0.004], [-L + 0.016, h * 0.14, 0.005], [-L + 0.014, h * 0.3 - 0.095, 0.005], [-L * 0.45, -h * 0.1, 0.02], [-0.024, -h * 0.08, 0.004]]] });
      g.at({ y: h * 0.3 }, () => buttpad(g, -L - 0.001, -0.115, 0.002, 0.03, 0.01));
    });
  },
});
attachment({
  id: 'stock_wire', label: 'Wire stock', group: 'Stocks', fits: ['stock'], eras: ['wartime', 'coldwar'], params: [slider('length', 'Length', 0.16, 0.25, 0.21, 'mm')], slots: { body: { label: 'Wire', mat: mat('parkerized', '#30322f') } },
  build({ g, p, host }) {
    const L = p.length, x = 0.0175, y0 = -host.h * 0.25; g.use('body'); g.both(() => { g.sweep(spline([v3(x, y0, 0.03), v3(x, y0 - 0.002, -L * 0.5), v3(x, y0 - 0.006, -L + 0.02), v3(x * 0.98, y0 - 0.014, -L), v3(x * 0.95, y0 - 0.05, -L - 0.004), v3(x * 0.95, y0 - 0.085, -L - 0.001), v3(x * 0.6, y0 - 0.097, -L), v3(0, y0 - 0.099, -L)], g.low ? 9 : 30), 0.0042); g.pin(x + 0.0025, y0, -0.004, 0.0068, 0.002); }); g.box(0, y0 - 0.034, -L - 0.003, x * 2, 0.012, 0.004, 0.0008); g.at({ y: y0, rz: 90 }, () => g.at({ y: -x }, () => g.rod(0, x * 2, 0.0044, 0.0044, { axis: 'y' })));
  },
});
attachment({
  id: 'stock_wood', label: 'Wooden stock', group: 'Stocks', fits: ['stock'], eras: ['wartime', 'coldwar', 'modern'], params: [slider('length', 'Length', 0.2, 0.3, 0.25, 'mm'), slider('drop', 'Drop', 0.01, 0.07, 0.038, 'mm')], slots: { body: { label: 'Wood', mat: mat('beech', '#7d4826') }, metal: { label: 'Butt plate', mat: mat('parkerized') } },
  build({ g, p, host, mount }) {
    const L = -p.length, h = Math.min(host.h, 0.05), d = p.drop; const keys = [{ t: L, o: -d - 0.012, w: 0.036, h: 0.116, e: 2.9 }, { t: L + 0.07, o: -d * 0.8 - 0.006, w: 0.037, h: 0.098, e: 2.8 }, { t: L * 0.45, o: -d * 0.4 - 0.007, w: 0.035, h: 0.066, e: 2.6 }, { t: -0.035, o: -h * 0.24, w: 0.032, h: h * 0.88, e: 2.6 }, { t: 0.002, o: -h * 0.22, w: 0.031, h: h * 0.92, e: 3.4 }]; g.use('body', { grain: 'z' }).loft(keys, { steps: 5 }); buttMounts(keys, { shells: host.shells ?? 0 }).forEach(mount);
    g.use('metal').at({ y: -d - 0.012 }, () => g.loft([{ t: L - 0.006, w: 0.034, h: 0.113, e: 2.9 }, { t: L + 0.0005, w: 0.0365, h: 0.1165, e: 2.9 }], { linear: true })); g.both(() => g.at({ x: 0.0178, y: -d - 0.024, z: L + 0.05 }, () => g.box(0, 0, 0, 0.003, 0.008, 0.03, 0.0008)));
  },
});
