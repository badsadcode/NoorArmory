/** More sights, and what goes onto sights: a small one on the roof of a big one, caps, shades and a honeycomb on the front lens. Same frame as optics.ts. */
import { mat } from '../materials';
import { v3, type P2 } from '../mesh';
import { turns } from '../motion';
import { attachment, choice, slider } from '../registry';
import { behind, body, circle, knob, lens, lensFront, railClamp, reflexBody, scopeBody } from './optics';

const glass = { label: 'Glass', mat: mat('lens') }, dot = { label: 'Reticle', mat: mat('glow', '#ff2a1c') }, mountSlot = { label: 'Mount', mat: mat('anodised', '#26282a') };

attachment({
  id: 'scope_lpvo', label: 'Low-power scope', group: 'Optics', fits: ['rail'], facing: 'up', eras: ['modern'], length: () => 0.08, params: [slider('length', 'Length', 0.22, 0.31, 0.26, 'mm'), slider('height', 'Height', 0.034, 0.05, 0.04, 'mm'), slider('lever', 'Zoom lever', 0, 0.03, 0.016, 'mm')], slots: { body, rings: mountSlot, glass },
  build({ g, p, mount, anchor }) {
    const L = p.length, h = p.height, t = 0.03, r = t / 2, lead = 0.035; // the mount reaches forward, so that the scope sits further from the eye
    railClamp(g, -0.022, 0.024, 0.009, 'rings'); railClamp(g, 0.022, 0.024, 0.009, 'rings'); g.use('rings').plate([[-0.036, 0.005], [0.036, 0.005], [0.04, 0.012, 0.003], [lead + 0.052, h - 0.019, 0.004], [lead + 0.052, h - 0.0125], [-0.03, h - 0.0125], [-0.036, 0.014, 0.004]], 0.0185, { bevel: 0.0016, holes: [[[-0.024, 0.0125, 0.003], [0.028, 0.0125, 0.003], [0.047, h - 0.0205, 0.003], [-0.018, h - 0.0205, 0.003]]] });
    g.at({ z: lead }, () => {
      scopeBody(g, h, L, 0.024, t, { turret: 1.2 });
      for (const z of [-0.052, 0.04]) g.at({ y: h }, () => { g.use('rings').pipe(z - 0.0105, z + 0.0105, r + 0.0036, r - 0.0004); g.both(() => { for (const e of [-0.0055, 0.0055]) g.box(r + 0.0034, 0, z + e, 0.0075, 0.012, 0.0075, 0.001); }); });
      if (p.lever > 0.002) g.at({ y: h, z: -L * 0.275, rz: 60 }, () => g.use('body', { pattern: 'ribs', size: 0.002, grain: 'z' }).plate([[-0.0045, r * 1.3], [0.0045, r * 1.3], [0.0035, r * 1.4 + p.lever, 0.002], [-0.0035, r * 1.4 + p.lever, 0.002]], 0.0052, { bevel: 0.0008 }));
    });
    anchor('sight_eye', [0, h, lead - L / 2 - 0.085]); anchor('scope_lens', [0, h, lead + L / 2 - 0.012]); mount(lensFront(h, lead + L / 2, 0.015, 0.012)); mount({ id: 'side', label: 'Beside the tube', kind: 'sight_side', pos: [0, h, lead + L * 0.33], host: { r: 0.0156 } });
  },
});
attachment({
  id: 'scope_long', label: 'Long-range scope', group: 'Optics', fits: ['rail'], facing: 'up', eras: ['modern'], length: () => 0.12, params: [slider('length', 'Length', 0.32, 0.44, 0.37, 'mm'), slider('objective', 'Front lens', 0.045, 0.06, 0.054, 'mm'), slider('height', 'Height', 0.036, 0.052, 0.042, 'mm'), choice('wheel', 'Side wheel', ['Small', 'Large'], 1)], slots: { body, rings: mountSlot, glass, mark: { label: 'Bubble level', mat: mat('glow', '#c8f03c') } },
  build({ g, p, mount, anchor }) {
    const L = p.length, h = Math.max(p.height, p.objective / 2 + 0.009), t = 0.034, r = t / 2, zt = -L * 0.03, zf = L * 0.12, top = 0.033; scopeBody(g, h, L, p.objective, t, { turret: 1.35, wheel: p.wheel === 1 });
    for (const z of [-L * 0.16, zf]) { railClamp(g, z, 0.026, 0.01, 'rings'); g.use('rings').plate([[z - 0.0115, 0.007], [z + 0.0115, 0.007], [z + 0.0115, h - 0.015], [z - 0.0115, h - 0.015]], 0.02, { bevel: 0.0014 }); g.at({ y: h }, () => { g.pipe(z - 0.0125, z + 0.0125, r + 0.004, r - 0.0004); g.both(() => { for (const e of [-0.006, 0.006]) g.box(r + 0.004, 0, z + e, 0.008, 0.0125, 0.0085, 0.001); }); }); }
    g.at({ y: h }, () => {
      g.use('rings').plate([[zf - 0.0105, r + 0.001], [zf + 0.0105, r + 0.001], [zf + 0.0125, top, 0.001], [zf - 0.0125, top, 0.001]], 0.016, { bevel: 0.001 }); // seat for a small sight
      if (p.wheel) g.at({ x: r * 1.1 + 0.0085, z: zt, rz: -90 }, () => { g.use('body', { pattern: 'ribs', size: 0.0032, grain: 'y' }).pipe(0, 0.0065, 0.0245, 0.019, { axis: 'y', bevel: 0.001 }); g.use('body').rod(-0.0095, 0.0052, 0.0195, 0.0195, { axis: 'y', bevel: 0.0006 }); });
      const zb = -L * 0.105; g.use('rings').pipe(zb - 0.004, zb + 0.004, r + 0.0032, r - 0.0004); g.box(0, r + 0.0052, zb, 0.019, 0.006, 0.0075, 0.001); g.use('mark').at({ y: r + 0.0062, ry: 90 }, () => g.rod(-0.0068, 0.0068, 0.0024, 0.0024, { bevel: 0.0005 }));
    });
    anchor('sight_eye', [0, h, -L / 2 - 0.085]); anchor('scope_lens', [0, h, L / 2 - 0.012]); mount(lensFront(h, L / 2, p.objective / 2 + 0.003, p.objective / 2)); mount({ id: 'top', label: 'On the front ring', kind: 'sight_top', pos: [0, h + top - 0.0004, zf] });
  },
});
attachment({
  id: 'red_dot_closed', label: 'Closed micro sight', group: 'Optics', fits: ['rail', 'slide_cut'], facing: 'up', eras: ['modern'], length: () => 0.04, params: [slider('size', 'Size', 0.85, 1.25, 1, 'x'), slider('height', 'Riser', 0, 0.026, 0.006, 'mm')], slots: { body, glass, dot },
  build({ g, p, host, mount, anchor }) {
    const s = p.size, slide = host.slide === 1, y = slide ? 0 : 0.0055 + p.height, c = 0.0158, L = 0.0205; if (!slide) { railClamp(g, 0, 0.034, 0.0055 + p.height); }
    g.at({ y, s }, () => {
      const frame = (k: number): P2[] => [[-0.0142 * k, 0], [0.0142 * k, 0], [0.0146 * k, 0.012, 0.004], [0.013 * k, 0.0272 * k, 0.005], [-0.013 * k, 0.0272 * k, 0.005], [-0.0146 * k, 0.012, 0.004]], hole: P2[] = [[-0.0106, 0.0062, 0.003], [0.0106, 0.0062, 0.003], [0.0106, 0.0242, 0.004], [-0.0106, 0.0242, 0.004]];
      g.use('body').prism(frame(1), -L, L, { bevel: 0.0016, holes: [hole] }); g.prism([[-0.0131, 0.0002], [0.0131, 0.0002], [0.0131, 0.006], [-0.0131, 0.006]], -L - 0.0035, L + 0.0035, { bevel: 0.001 });
      for (const z of [-L + 0.003, L - 0.003]) g.use(g.glass ? 'clear' : 'glass').prism([[-0.0109, 0.0059], [0.0109, 0.0059], [0.0109, 0.0245], [-0.0109, 0.0245]], z - 0.0006, z + 0.0006, { bevel: 0 });
      g.use('body').both(() => { for (const z of [-0.0065, 0.0045]) g.at({ x: 0.0138, y: 0.0135, z, rz: -90 }, () => g.rod(0, 0.0022, 0.0036, 0.0032, { axis: 'y' })); }); g.use('dot').box(0, 0.0066, -L * 0.45, 0.0024, 0.0012, 0.0024, 0);
    });
    const h = y + c * s; anchor('sight_eye', [0, h, -0.2]); anchor('sight_dot', [0, h, L * s]); if (!slide) behind(host, 0.024 * s, h).forEach(mount);
  },
});
attachment({
  id: 'top_sight', label: 'Sight on top', group: 'Optics', fits: ['sight_top'], params: [slider('size', 'Size', 0.65, 1, 0.82, 'x'), choice('shape', 'Shape', ['Open', 'Tube'])], slots: { body, glass, dot },
  build({ g, p, anchor }) {
    const s = p.size; g.use('body').box(0, 0.0012, 0, 0.0225 * s, 0.0034, 0.042 * s, 0.0008);
    if (!p.shape) { g.at({ y: 0.0024, s }, () => reflexBody(g)); anchor('top_eye', [0, 0.0024 + 0.018 * s, -0.2]); return; }
    const r = 0.0128 * s, y = 0.0045 + r, L = 0.019 * s; g.at({ y }, () => { g.use('body').lathe([[r - 0.002, -L], [r + 0.0008, -L], [r + 0.0012, -L + 0.0008], [r + 0.0012, -L + 0.006], [r, -L + 0.007], [r, L - 0.007], [r + 0.0012, L - 0.006], [r + 0.0012, L - 0.0008], [r + 0.0008, L], [r - 0.002, L]], { ring: true }); lens(g, L - 0.004, r - 0.0018, 1); lens(g, -L + 0.004, r - 0.0018, -1); g.at({ y: r - 0.001 }, () => knob(g, 0.0046, 0.0062)); }); g.use('body').box(0, 0.0045, 0, 0.013 * s, 0.005, 0.02 * s, 0.0008); anchor('top_eye', [0, y, -0.16]);
  },
});
attachment({
  id: 'rangefinder', label: 'Laser rangefinder', group: 'Optics', fits: ['rail'], facing: 'up', eras: ['modern'], length: () => 0.075, params: [slider('length', 'Length', 0.075, 0.12, 0.092, 'mm'), choice('state', 'Screen', ['Off', 'On'], 1)], slots: { body: { label: 'Body', mat: mat('polymer', '#3b3c34') }, glass, screen: { label: 'Screen', mat: mat('glow', '#ff5a2b') } },
  build({ g, p, anchor }) {
    const L = p.length / 2, w = 0.0275; railClamp(g, -0.02, 0.026, 0.008); railClamp(g, 0.02, 0.026, 0.008); g.use('body').prism([[-w, 0.0065, 0.004], [w, 0.0065, 0.004], [w, 0.03, 0.007], [w * 0.55, 0.0355, 0.004], [-w * 0.55, 0.0355, 0.004], [-w, 0.03, 0.007]], -L, L, { bevel: 0.0025 });
    for (const [x, r] of [[0.0125, 0.0112], [-0.0125, 0.0112]]) g.at({ x, y: 0.0205 }, () => { g.use('body').pipe(L - 0.001, L + 0.007, r, r - 0.0022); g.use('glass').lathe([[0, L - 0.0006], [r - 0.002, L - 0.0006], [r - 0.002, L + 0.0018], [0, L + 0.003]]); });
    g.use('body').box(0, 0.021, -L - 0.0012, 0.04, 0.021, 0.004, 0.001); g.use(p.state ? 'screen' : 'glass').box(0, 0.0215, -L - 0.0031, 0.031, 0.0125, 0.0008, 0); g.use('body', { pattern: 'ribs', size: 0.0024, grain: 'z' }); for (const z of [-0.45, 0, 0.45]) g.box(0, 0.0358, z * L, 0.013, 0.0032, L * 0.3, 0.0008); anchor('laser', [0.0125, 0.0205, L + 0.007]);
  },
});

// ---------------------------------------------------------------- on the front edge of a tube: +Z forward, origin in the middle of the opening
attachment({
  id: 'lens_cap', label: 'Flip-up lens cap', group: 'Optics', fits: ['lens_front'], params: [choice('state', 'Cap', ['Open', 'Closed']), slider('swing', 'Opens to', 80, 170, 100, '°')], slots: { body: { label: 'Cap', mat: mat('rubber', '#1b1b1c') } },
  build({ g, p, host, part }) {
    const r = host.r, y = r + 0.0036, R = r + 0.0022; g.use('body').pipe(-0.011, 0.0018, R, r - 0.0002, { bevel: 0.0006 }); g.box(0, r + 0.0026, 0, 0.0105, 0.0042, 0.006, 0.0008);
    part('cap', [0, y, 0.0022], q => q.at({ rx: p.state ? 0 : -p.swing }, () => { q.use('body').at({ y: -y }, () => { q.rod(0, 0.0032, R, R * 0.97, { bevel: 0.0008 }); q.rod(0.003, 0.0042, R * 0.62, R * 0.6); q.box(0, -R - 0.0012, 0.0014, 0.007, 0.005, 0.0026, 0.0006); }); q.at({ ry: 90 }, () => q.rod(-0.005, 0.005, 0.0021)); }), [turns('flip', p.state ? [-1, 0, 0] : [1, 0, 0], p.swing * Math.PI / 180)]);
  },
});
attachment({
  id: 'sunshade', label: 'Sunshade', group: 'Optics', fits: ['lens_front'], when: h => !h.shade, params: [slider('length', 'Length', 0.025, 0.11, 0.06, 'mm'), choice('cut', 'Front', ['Straight', 'Slanted'])], slots: { body },
  build({ g, p, host, mount }) {
    const L = p.length, r = host.r, inner = host.open + 0.0004; g.use('body', { pattern: 'ribs', size: 0.002, grain: 'z' }).pipe(-0.006, 0.006, r + 0.0014, r - 0.0002, { bevel: 0.0005 }); g.use('body', { grain: 'z' });
    if (!p.cut) { g.pipe(-0.0005, L, r, inner, { bevel: 0.0008 }); mount({ ...lensFront(0, L, r, inner), host: { r, open: inner, shade: 1 } }); return; }
    const n = g.low ? 14 : 36, k = Math.min(L * 0.5, r * 1.1), ring = (z: (s: number) => number, q: number) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [Math.cos(a) * q, Math.sin(a) * q, z(Math.sin(a))] as const; });
    // longer at the top than at the bottom, like a peaked cap
    const back = -0.0005, front = (s: number) => L - k * (1 - s) / 2, P = [ring(() => back, inner), ring(() => back, r), ring(front, r), ring(front, inner)]; g.skin(Array.from({ length: n }, (_, i) => P.map(l => l[i])).map(l => l.map(([x, y, z]) => v3(x, y, z))), { loop: true });
  },
});
attachment({
  id: 'lens_mesh', label: 'Honeycomb filter', group: 'Optics', fits: ['lens_front'], params: [slider('depth', 'Depth', 0.004, 0.016, 0.009, 'mm')], slots: { body },
  build({ g, p, host }) {
    const r = host.r, q = host.open + 0.0008, n = g.low ? 1 : 2, cell = q * 2 / (n * 2 + 1.35), holes: P2[][] = []; g.use('body', { pattern: 'ribs', size: 0.002, grain: 'z' }).pipe(-0.006, p.depth, r + 0.0014, q - 0.0006, { bevel: 0.0006 });
    for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (Math.abs(a + b) <= n) { const x = (a + b / 2) * cell, y = b * cell * 0.866; holes.push(Array.from({ length: 6 }, (_, i) => { const t = (i + 0.5) / 6 * Math.PI * 2; return [x + Math.cos(t) * cell * 0.52, y + Math.sin(t) * cell * 0.52] as P2; })); }
    g.use('body').prism(circle(q, 0, g.low ? 12 : 24), 0.0006, p.depth - 0.0012, { bevel: 0, holes });
  },
});
