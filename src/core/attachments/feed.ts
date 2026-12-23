/** Magazines. Origin at the mouth of the well; they hang along -Y. host: w, d = inner size of the well, lean = tilt in degrees, curve = usual curvature. */
import { mat } from '../materials';
import type { Builder, P2 } from '../mesh';
import { ATTACHMENTS, attachment, choice, slider } from '../registry';
import type { MountDef } from '../types';

const poly = { label: 'Body', mat: mat('polymer', '#26282a') }, steel = { label: 'Body', mat: mat('parkerized', '#2c2e2d') };
/** where a boot or a pull loop goes: under the floor plate, whose corner is `end` */
const foot = (host: Record<string, number>, end: { y: number; z: number; a: number }): MountDef => { const a = (host.lean ?? 0) / deg, y = end.y - Math.cos(end.a) * 0.009, z = end.z + Math.sin(end.a) * 0.009; return { id: 'foot', label: 'Bottom of the magazine', kind: 'mag_foot', pos: [0, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)], rot: [(host.lean ?? 0) - end.a * deg, 0, 0], host: { w: host.w, d: host.d } }; };
/** outline of a bent box: starts level, bends forwards by `bend` radians over its length */
function bent(d: number, top: number, L: number, bend: number, low: boolean, grow = 0) {
  const n = bend ? (low ? 4 : 10) : 1, front: P2[] = [], back: P2[] = []; let y = 0, z = 0;
  // a part that starts below the mouth (top < 0) leaves out the points above it, or its outline would fold back on itself
  const add = (l: P2[], q: P2) => { if (q[1] < top - 0.0015) l.push(q); };
  const put = (a: number) => { add(front, [z + Math.cos(a) * (d / 2 + grow), y + Math.sin(a) * (d / 2 + grow)]); add(back, [z - Math.cos(a) * (d / 2 + grow), y - Math.sin(a) * (d / 2 + grow)]); };
  front.push([d / 2 + grow, top]); back.push([-d / 2 - grow, top]); put(0);
  for (let i = 1; i <= n; i++) { const a = bend * (i / n), h = bend * ((i - 0.5) / n), s = L / n; y -= Math.cos(h) * s; z += Math.sin(h) * s; put(a); }
  return { outline: [...front, ...back.reverse()] as P2[], end: { y, z, a: bend } };
}
const deg = 180 / Math.PI;
attachment({
  id: 'box_mag', label: 'Box magazine', group: 'Magazines', fits: ['mag'], params: [slider('rounds', 'Length in rounds', 5, 45, 30, undefined, 1), slider('curve', 'Curve', 0, 1.6, 1, 'x'), choice('style', 'Style', ['Ribbed', 'Smooth', 'Windowed'])], slots: { body: poly, base: { label: 'Floor plate', mat: mat('polymer', '#1d1f20') }, window: { label: 'Window', mat: mat('lens', '#5c5140') } },
  build({ g, p, host, mount }) {
    const { w, d } = host, L = 0.022 + p.rounds * (d > 0.05 ? 0.0038 : 0.0046), bend = (host.curve ?? 0.4) * p.curve * L / 0.14 * 0.5;
    mount(foot(host, bent(d, 0.022, L, bend, g.low).end));
    g.at({ rx: host.lean ?? 0 }, () => {
      const { outline, end } = bent(d, 0.022, L, bend, g.low); g.use('body').plate(outline, w, { bevel: 0.0022 });
      if (p.style !== 1) { // raised panels with ribs between them
        const m = bent(d - 0.016, -0.014, L - 0.012, bend * 0.92, g.low); g.use('body', { pattern: 'ribs', size: 0.0068, grain: 'y' }).plate(m.outline, w + 0.0022, { bevel: 0.001 });
      } else { g.use('body'); for (const s of [-0.22, 0.22]) { const m = bent(d * 0.12, -0.01, L - 0.008, bend, g.low); g.at({ z: s * d }, () => g.plate(m.outline, w + 0.0016, { bevel: 0.0006 })); } }
      if (p.style === 2) { const m = bent(d * 0.16, -0.022, L - 0.022, bend * 0.9, g.low); g.at({ z: -d * 0.16 }, () => g.use('window').plate(m.outline, w + 0.0027, { bevel: 0.0003 })); }
      g.at({ y: end.y, z: end.z, rx: -end.a * deg }, () => { g.use('base').plate([[-d / 2 - 0.0035, -0.009, 0.002], [d / 2 + 0.004, -0.009, 0.003], [d / 2 + 0.0035, 0.0035, 0.002], [-d / 2 - 0.003, 0.0035, 0.002]], w + 0.0048, { bevel: 0.0016 }); });
    });
  },
});
attachment({
  id: 'steel_mag', label: 'Curved steel magazine', group: 'Magazines', fits: ['mag'], eras: ['coldwar', 'modern', 'wartime'], params: [slider('rounds', 'Length in rounds', 10, 45, 30, undefined, 1), slider('curve', 'Curve', 0, 1.6, 1, 'x')], slots: { body: steel },
  build({ g, p, host }) {
    const { w, d } = host, L = 0.03 + p.rounds * 0.0047, bend = (host.curve ?? 1) * p.curve * L / 0.17 * 0.8;
    g.at({ rx: host.lean ?? 0 }, () => {
      const { outline, end } = bent(d, 0.022, L, bend, g.low); g.use('body').plate(outline, w, { bevel: 0.0012 });
      for (const s of [-0.3, -0.05, 0.2]) { const m = bent(d * 0.12, -0.02, L - 0.028, bend, g.low); g.at({ z: s * d }, () => g.plate(m.outline, w + 0.003, { bevel: 0.0014 })); }
      const spine = bent(0.004, -0.008, L - 0.004, bend, g.low); g.at({ z: -d / 2 - 0.0012 }, () => g.plate(spine.outline, w * 0.42, { bevel: 0.0008 }));
      g.at({ y: end.y, z: end.z, rx: -end.a * deg }, () => g.plate([[-d / 2 - 0.003, -0.003], [d / 2 + 0.003, -0.003], [d / 2 + 0.003, 0.002], [-d / 2 - 0.003, 0.002]], w + 0.0036, { bevel: 0.0008 }));
    });
  },
});
attachment({
  id: 'taped_mags', label: 'Two magazines taped together', group: 'Magazines', fits: ['mag'], eras: ['wartime', 'coldwar', 'modern'], when: h => h.d < 0.09, params: [slider('rounds', 'Length in rounds', 20, 40, 30, undefined, 1), slider('curve', 'Curve', 0, 1.6, 1, 'x'), choice('way', 'Second one', ['Upside down', 'Same way up']), choice('style', 'Style', ['Ribbed', 'Smooth'], 1)],
  slots: { body: poly, base: { label: 'Floor plate', mat: mat('polymer', '#1d1f20') }, tape: { label: 'Tape', mat: mat('webbing', '#6d6a5c') }, round: { label: 'Top round', mat: mat('brass') } },
  build(c) {
    const { g, p, host } = c, { w, d } = host, box = ATTACHMENTS.box_mag.build, bare = { ...host, lean: 0 }, L = 0.022 + p.rounds * (d > 0.05 ? 0.0038 : 0.0046), bend = (host.curve ?? 0.4) * p.curve * L / 0.14 * 0.5, half = bent(d, 0.022, L / 2, bend / 2, true).end, X = w + 0.0042, flip = p.way === 0;
    box({ ...c, mount: () => {} }); // the one in the gun
    g.at({ rx: host.lean ?? 0 }, () => {
      // the other one: turned about the middle of the first, or simply hung beside it, low enough to clear the well
      const other = () => { box({ ...c, host: bare, mount: () => {} }); g.use('round').at({ y: 0.0225 }, () => g.rod(-d * 0.42, d * 0.36, w * 0.2, w * 0.2)); };
      if (flip) g.at({ x: X, y: half.y, z: half.z }, () => g.at({ y: -0.012, rx: 180 }, () => g.at({ y: -half.y, z: -half.z }, other))); else g.at({ x: X, y: -0.03 }, other);
      for (const f of flip ? [0.42, 0.66] : [0.45, 0.75]) { const e = bent(d, 0.022, L * f, bend * f, true).end; g.at({ x: X / 2, y: e.y, z: e.z, rx: -e.a * deg }, () => { g.use('tape', { pattern: 'weave', size: 0.0022, grain: 'y' }).box(0, 0, 0, w + X + 0.0062, 0.021, d + 0.0052, 0.002); g.box(0.004, 0.006, 0, w + X + 0.0068, 0.012, d + 0.006, 0.0018); }); }
    });
  },
});
const drum = (g: Builder, y: number, R: number, D: number) => {
  g.at({ y }, () => { g.use('body').lathe([[0, -D / 2], [R * 0.94, -D / 2], [R, -D / 2 + 0.003], [R, D / 2 - 0.003], [R * 0.94, D / 2], [0, D / 2]], { axis: 'x' });
    for (const s of [-1, 1]) { const f = (r0: number, r1: number, h: number) => g.lathe(([[r0, 0], [r1, 0], [r1 - 0.0008, h], [r0 + 0.0008, h]] as [number, number][]).map(([r, t]) => [r, s * (D / 2 - 0.0006 + t)]), { axis: 'x', ring: true }); f(R * 0.8, R * 0.9, 0.0018); f(R * 0.2, R * 0.32, 0.003); for (let i = 0; i < (g.low ? 0 : 8); i++) g.at({ rx: i * 45 }, () => g.box(s * D / 2, R * 0.56, 0, 0.003, R * 0.42, 0.006, 0.0008)); } });
};
attachment({
  id: 'drum_mag', label: 'Drum magazine', group: 'Magazines', fits: ['mag'], params: [slider('radius', 'Radius', 0.045, 0.08, 0.06, 'mm'), slider('depth', 'Thickness', 0.04, 0.075, 0.052, 'mm')], slots: { body: steel },
  build({ g, p, host }) { const { w, d } = host, y = -0.022 - p.radius; g.at({ rx: (host.lean ?? 0) * 0.5 }, () => { g.use('body').plate([[-d / 2, y + p.radius * 0.6], [d / 2, y + p.radius * 0.6], [d / 2, 0.022], [-d / 2, 0.022]], w, { bevel: 0.0016 }); g.box(0, -0.017, 0, w * 1.25, 0.018, d * 1.05, 0.002); drum(g, y, p.radius, p.depth); }); },
});
attachment({
  id: 'pistol_mag', label: 'Pistol magazine', group: 'Magazines', fits: ['mag_pistol'], params: [slider('extend', 'Extension', 0, 0.12, 0, 'mm'), choice('base', 'Floor plate', ['Flat', 'Bumper', 'Finger rest'])], slots: { body: steel, base: { label: 'Floor plate', mat: mat('polymer', '#1d1f20') } },
  build({ g, p, host }) {
    const { w, d } = host, e = p.extend, b = [0.006, 0.013, 0.009][p.base];
    g.at({ rx: host.lean ?? 0 }, () => { g.use('body').plate([[-d / 2, -e - 0.001], [d / 2, -e - 0.001], [d / 2, 0.05], [-d / 2, 0.05]], w, { bevel: 0.0012 }); g.use('base').plate([[-d / 2 - 0.004, -e - b, 0.0025], [d / 2 + (p.base === 2 ? 0.013 : 0.005), -e - b, 0.0035], [d / 2 + (p.base === 2 ? 0.012 : 0.004), -e - 0.0005, 0.002], [-d / 2 - 0.004, -e - 0.0005, 0.002]], w + 0.0062, { bevel: 0.0022 }); });
  },
});
attachment({
  id: 'pistol_drum', label: 'Pistol drum', group: 'Magazines', fits: ['mag_pistol'], eras: ['modern', 'wartime'], params: [slider('radius', 'Radius', 0.035, 0.055, 0.044, 'mm')], slots: { body: steel },
  build({ g, p, host }) { const { w, d } = host, y = -0.022 - p.radius; g.at({ rx: host.lean ?? 0 }, () => { g.use('body').plate([[-d / 2, y + p.radius * 0.6], [d / 2, y + p.radius * 0.6], [d / 2, 0.05], [-d / 2, 0.05]], w, { bevel: 0.0012 }); g.box(0, -0.012, 0, w * 1.3, 0.018, d * 1.12, 0.002); drum(g, y, p.radius, 0.044); }); },
});
