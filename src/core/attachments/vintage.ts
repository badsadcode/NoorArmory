/**
 * What people put on weapons before there were accessory rails: long brass scopes, peep sights on the wrist, lamps and
 * legs clamped to the barrel, covers and caps, shoulder stocks for pistols. The mounts are in oldkit.ts.
 */
import { blade } from '../blade';
import { mat } from '../materials';
import { spline, v3, type Builder } from '../mesh';
import { turns } from '../motion';
import { attachment, choice, slider } from '../registry';
import { buttMounts, sectionAt, sideAt } from '../sleeve';
import { glass, knob, lens } from './optics';

type Host = Record<string, number>;
const brass = { label: 'Metal', mat: mat('brass') }, blued = { label: 'Metal', mat: mat('blued') }, wood = { label: 'Wood', mat: mat('walnut') };
/** closed band round a section w wide and h high */
const band = (g: Builder, h: Host, z0: number, z1: number, grow: number) => g.loft([z0, z1].map(t => ({ t, w: h.w + grow * 2, h: h.h + grow * 2, e: h.e })), { linear: true, round: Math.min(0.0008, grow * 0.4) });

// ---------------------------------------------------------------- sights
attachment({
  id: 'tube_scope', label: 'Full-length tube scope', group: 'Optics', fits: ['barrel_top'],
  params: [slider('length', 'Length', 0.35, 0.85, 0.7, 'mm'), slider('tube', 'Tube diameter', 0.015, 0.024, 0.019, 'mm'), slider('height', 'Height', 0.026, 0.042, 0.03, 'mm')], slots: { body: brass, rings: { label: 'Mounts', mat: mat('blued') }, glass },
  build({ g, p, host, anchor }) {
    const r = p.tube / 2, ri = r - 0.0014, h = p.height, z0 = -(host.back ?? 0.2), z1 = Math.min(z0 + p.length, (host.len ?? 0.4) + 0.045), front = z1 - 0.045, drop = (host.drop ?? 0) * front / (host.len ?? 0.4);
    g.at({ y: h }, () => {
      const q = r * 1.16; g.use('body', { grain: 'z' }).lathe([[ri, z0], [q, z0], [q, z0 + 0.024], [r, z0 + 0.027], [r, z1 - 0.034], [q, z1 - 0.031], [q, z1], [ri, z1], ...((g.glass ? [] : [[ri, z1 - 0.008], [0, z1 - 0.008], [0, z0 + 0.006], [ri, z0 + 0.006]]) as [number, number][])], { ring: true });
      lens(g, z1 - 0.006, ri + 0.0002, 1); lens(g, z0 + 0.0045, ri + 0.0002, -1);
    });
    for (const [z, low] of [[0, 0], [front, drop]]) { // a foot in the barrel, a post, a ring; the rear one carries the two adjusting screws
      g.use('rings').box(0, -low + 0.001, z, 0.0135, 0.006, 0.026, 0.001); g.plate([[z - 0.007, -low], [z + 0.007, -low], [z + 0.0055, h - r], [z - 0.0055, h - r]], 0.0085, { bevel: 0.0008 }); g.at({ y: h }, () => g.pipe(z - 0.0065, z + 0.0065, r + 0.0032, r - 0.0003));
      if (!low && z === 0) { g.at({ y: h + r + 0.002, z }, () => knob(g, 0.0042, 0.011, 'rings')); g.right(() => g.at({ x: r + 0.002, y: h, z, rz: -90 }, () => knob(g, 0.0042, 0.011, 'rings'))); }
    }
    anchor('sight_eye', [0, h, z0 - 0.06]); anchor('scope_lens', [0, h, z1]);
  },
});
attachment({
  id: 'tang_sight', label: 'Folding peep sight', group: 'Optics', fits: ['tang'], params: [slider('height', 'Height', 0.055, 0.115, 0.08, 'mm'), slider('set', 'Set to', 0, 1, 0.55), choice('state', 'Position', ['Up', 'Folded'])], slots: { metal: blued, disc: { label: 'Eyepiece', mat: mat('blued', '#17191c') } },
  build({ g, p, host, part, anchor }) {
    const H = p.height, e = 0.03 + (H - 0.044) * p.set, lean = host.lean ?? 0; g.use('metal').plate([[-0.03, -0.004], [0.028, -0.004], [0.028, 0.0018, 0.001], [-0.03, 0.0018, 0.001]], 0.0125, { bevel: 0.0006 }); g.both(() => g.box(0.0048, 0.004, 0, 0.0026, 0.0085, 0.012, 0.0008)); g.at({ y: 0.0055, ry: 90 }, () => g.rod(-0.0072, 0.0072, 0.0018)); for (const z of [-0.022, 0.021]) g.rod(0.001, 0.0027, 0.003, 0.003, { axis: 'y' });
    part('staff', [0, 0.0055, 0], b => b.at({ rx: p.state ? -84 : lean }, () => { // stands upright although the wrist slopes
      b.use('metal').box(0, 0.004, 0, 0.0064, 0.011, 0.0052, 0.0008); b.both(() => b.box(0.0052, H / 2 + 0.003, 0, 0.0022, H - 0.006, 0.0034, 0.0005)); b.box(0, 0.0085, 0, 0.0126, 0.004, 0.0036, 0.0005); b.box(0, H, 0, 0.0126, 0.004, 0.0036, 0.0008); b.rod(H, H + 0.0055, 0.0032, 0.0032, { axis: 'y' }); b.rod(0.009, e - 0.003, 0.0009, 0.0009, { axis: 'y' }); if (H - e > 0.006) b.rod(e + 0.003, H, 0.0009, 0.0009, { axis: 'y' }); // the screw stops at the slide: nothing may stand behind the hole
      b.both(() => b.box(0.0055, e, 0, 0.0032, 0.0075, 0.0046, 0.0006)); b.use('disc').at({ y: e, z: -0.0035 }, () => b.lathe([[0.0036, -0.0022], [0.0085, -0.0022], [0.0092, -0.0014], [0.0092, 0.0006], [0.0062, 0.0024], [0.0036, 0.0024]], { ring: true }));
    }), p.state ? [] : [turns('fold', [-1, 0, 0], 1.45)]);
    if (!p.state) { const a = lean * Math.PI / 180; anchor('sight_eye', [0, 0.0055 + e * Math.cos(a), e * Math.sin(a) - 0.05]); }
  },
});
attachment({
  id: 'aperture_sight', label: 'Receiver peep sight', group: 'Optics', fits: ['side_plate', 'drilled'], eras: ['frontier', 'wartime', 'coldwar'], when: h => h.peep === 1 || h.len >= 0.1, /* not where it would land on the rifle's own rear sight */ params: [slider('height', 'Height', 0.014, 0.034, 0.022, 'mm'), slider('ring', 'Ring size', 0.8, 1.6, 1, 'x')], slots: { metal: blued },
  build({ g, p, host, anchor }) {
    const z = host.len ? -host.len / 2 + 0.014 : -0.052, H = p.height, R = 0.0078 * p.ring; g.use('metal').box(0, 0, z, 0.021, 0.0075, 0.025, 0.0014); g.at({ x: 0.0172 }, () => g.plate([[z - 0.0125, 0.0037, 0.002], [z + 0.0125, 0.0037, 0.003], [z + 0.016, -0.007, 0.002], [-0.01, -0.009, 0.002], [-0.01, -0.017, 0.003], [z - 0.0125, -0.017, 0.003]].map(q => q as [number, number, number]), 0.0044, { bevel: 0.0008 })); g.box(0.0125, 0.0008, z, 0.009, 0.0055, 0.0235, 0.0008); g.plate([[z - 0.009, 0.002], [z + 0.008, 0.002], [z + 0.002, H - R * 0.7, 0.002], [z - 0.0045, H - R * 0.7]], 0.0085, { bevel: 0.0008 }); g.at({ y: H, z: z - 0.001 }, () => g.pipe(-0.0028, 0.0028, R, R * 0.42)); g.right(() => g.at({ x: 0.0095, y: 0.002, z, rz: -90 }, () => knob(g, 0.0052, 0.0095, 'metal'))); g.at({ y: 0.003, z: z + 0.0075 }, () => knob(g, 0.0036, 0.007, 'metal'));
    anchor('sight_eye', [0, H, z - 0.06]);
  },
});

// ---------------------------------------------------------------- on the stock
attachment({
  id: 'stock_inlay', label: 'Metal inlay', group: 'Wraps & charms', fits: ['inlay'], params: [choice('shape', 'Shape', ['Patch box', 'Oval plate', 'Diamond', 'Star']), slider('size', 'Size', 0.7, 1.15, 1, 'x')], slots: { metal: brass },
  build({ g, p, host }) {
    const s = p.size, L = host.len, back = -L * 0.2, U = (z: number) => z / L + 0.5, n = g.low ? 10 : 24;
    /** a thin plate that lies on the wood: half(t) = half its height along the way */
    const patch = (z0: number, z1: number, half: (t: number) => number, thick: number) => g.skin(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, z = z0 + (z1 - z0) * t, y0 = sectionAt(host, U(z)).o, H = Math.max(0.0003, half(t)), ys = [-1, -0.5, 0, 0.5, 1].map(k => y0 + k * H), at = (y: number, out: number) => v3(sideAt(host, U(z), y) + out, y, z); return [...ys.map(y => at(y, thick)), ...ys.reverse().map(y => at(y, -0.0012))]; }));
    g.right(() => { g.use('metal');
      if (p.shape === 0) { const a = -L * 0.44 * Math.min(1, s), b = a + 0.07 * s, H = 0.0145 * s; patch(a, b, () => H, 0.0011); patch(a + 0.004, b - 0.004, () => H * 0.74, 0.0021); patch(b, b + 0.034 * s, t => H * (t < 0.3 ? 1 - t * 2.2 : 0.34 + 0.42 * Math.sin((t - 0.3) / 0.7 * Math.PI) - 0.34 * ((t - 0.3) / 0.7) ** 3), 0.0011); const y = sectionAt(host, U(b)).o; g.at({ x: sideAt(host, U(b), y) + 0.0012, y, z: b }, () => g.rod(-H * 0.95, H * 0.95, 0.0016, 0.0016, { axis: 'y' })); }
      if (p.shape === 1) patch(back - 0.021 * s, back + 0.021 * s, t => 0.0135 * s * Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2)), 0.0012);
      if (p.shape === 2) patch(back - 0.024 * s, back + 0.024 * s, t => 0.0135 * s * (1 - Math.abs(t * 2 - 1)), 0.0012);
      if (p.shape === 3) { const y = sectionAt(host, U(back)).o; g.at({ x: sideAt(host, U(back), y) - 0.0006, y, z: back }, () => g.plate(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2 + Math.PI / 2, R = (i % 2 ? 0.0066 : 0.0158) * s; return [Math.cos(a) * R, Math.sin(a) * R] as [number, number]; }), 0.004, { bevel: 0.0008 })); }
    });
  },
});

// ---------------------------------------------------------------- plain muzzles. Origin: end of the barrel, on its axis
attachment({
  id: 'tompion', label: 'Muzzle plug', group: 'Muzzle', fits: ['muzzle_clamp', 'cannon_muzzle'], params: [choice('shape', 'Shape', ['Turned knob', 'Flat cap']), slider('cord', 'Cord', 0, 0.12, 0.06, 'mm')], slots: { plug: { label: 'Plug', mat: mat('brass') }, cord: { label: 'Cord', mat: mat('cord', '#7a2a22') } },
  build({ g, p, host }) {
    const r = host.r, b = host.bore; g.use('plug').lathe(p.shape ? [[0, -0.016], [b * 0.97, -0.016], [b * 0.97, 0], [r * 1.06, 0], [r * 1.06, 0.005], [r * 0.96, 0.0062], [0, 0.0062]] : [[0, -0.016], [b * 0.97, -0.016], [b * 0.97, 0], [r * 1.04, 0], [r * 1.04, 0.003], [r * 0.5, 0.0052], [r * 0.42, 0.0085], [r * 0.72, 0.0125], [r * 0.74, 0.0155], [r * 0.4, 0.0195], [0, 0.0202]]);
    if (p.cord > 0.01) { const z = p.shape ? 0.0035 : 0.0082, q = p.shape ? r * 1.06 : r * 0.44, L = p.cord; g.use('cord').at({ z }, () => g.torus(q + 0.0008, 0.0012)); g.sweep(spline([v3(0, -q, z), v3(0.002, -q - L * 0.4, z + 0.003), v3(-0.001, -q - L, z)], g.low ? 4 : 10), 0.0012, { seg: 6 }); g.at({ y: -q - L, z }, () => g.lathe([[0, 0.003], [0.0028, 0.001], [0.0022, -0.0025], [0.0042, -0.02], [0, -0.0205]], { axis: 'y', seg: g.low ? 6 : 10 })); }
  },
});
attachment({
  id: 'grenade_cup', label: 'Rifle-grenade cup', group: 'Muzzle', fits: ['muzzle_clamp'], eras: ['wartime', 'coldwar'], params: [slider('width', 'Cup width', 0.036, 0.064, 0.05, 'mm'), slider('length', 'Cup length', 0.05, 0.11, 0.078, 'mm')], slots: { body: { label: 'Body', mat: mat('parkerized') } },
  build({ g, p, host, anchor }) {
    const r = host.r, R = p.width / 2, L = p.length; g.use('body'); g.pipe(-0.056, -0.043, r + 0.0042, r * 0.94, { bevel: 0.0008 }); g.both(() => g.box(r + 0.0032, -0.001, -0.024, 0.0036, 0.009, 0.06, 0.0008)); // two arms, so the front sight stays free
    g.lathe([[r * 0.8, -0.002], [r + 0.006, -0.002], [r + 0.0075, 0.004], [R, 0.022], [R, L - 0.001], [R - 0.0008, L], [R - 0.003, L], [R - 0.0034, 0.0235], [r * 0.8, 0.0185]], { ring: true }); g.pipe(L - 0.009, L - 0.003, R + 0.0014, R - 0.002); g.right(() => { g.at({ x: r + 0.0045, z: -0.0495, rz: -90 }, () => knob(g, 0.0052, 0.012)); });
    anchor('muzzle_point', [0, 0, L]);
  },
});
attachment({
  id: 'flash_funnel', label: 'Clamp-on flash funnel', group: 'Muzzle', fits: ['muzzle_clamp'], eras: ['wartime', 'coldwar', 'frontier'], params: [slider('length', 'Length', 0.04, 0.11, 0.07, 'mm'), slider('flare', 'Width in front', 0.024, 0.05, 0.036, 'mm')], slots: { body: { label: 'Body', mat: mat('parkerized') } },
  build({ g, p, host, anchor }) { const r = host.r, L = p.length, R = Math.max(p.flare / 2, r + 0.004); g.use('body', { grain: 'z' }).lathe([[r * 0.94, -0.005], [r + 0.0026, -0.005], [r + 0.0026, 0.008], [R, L - 0.001], [R - 0.0005, L], [R - 0.0014, L], [r + 0.001, 0.009], [r * 0.94, 0.002]], { ring: true }); g.pipe(L - 0.005, L - 0.0015, R + 0.0009, R - 0.0012); g.box(0, -r - 0.0045, 0.0005, 0.0075, 0.0065, 0.009, 0.0008); g.at({ y: -r - 0.005, ry: 90 }, () => g.rod(-0.006, 0.006, 0.002)); anchor('muzzle_point', [0, 0, L]); },
});

// ---------------------------------------------------------------- clamped round the barrel. Origin: middle of what the clamp goes round
attachment({
  id: 'lantern_clamp', label: 'Hanging lantern', group: 'Lights & lasers', fits: ['barrel_clamp'], length: () => 0.03, params: [slider('size', 'Size', 0.75, 1.25, 1, 'x'), choice('state', 'Flame', ['Out', 'Lit'], 1)],
  slots: { metal: { label: 'Metal', mat: mat('brass', '#8f6c36') }, glass: { label: 'Glass', mat: mat('lens', '#8b8a78') }, light: { label: 'Light colour', mat: mat('glow', '#ffb04a') } },
  build({ g, p, host, part, anchor }) {
    const y = -host.h / 2 - 0.007, s = p.size; g.use('metal'); band(g, host, -0.006, 0.006, 0.0018); g.box(0, y + 0.004, 0, 0.007, 0.009, 0.008, 0.001); g.at({ y: y - 0.004, ry: 90 }, () => g.torus(0.0048, 0.0014));
    part('lantern', [0, y - 0.0065, 0], b => b.at({ s }, () => {
      const round = (l: [number, number][]) => b.lathe(l, { axis: 'y' }); b.use('metal'); b.sweep(spline([v3(0.023, -0.034, 0), v3(0.021, -0.014, 0), v3(0.008, -0.002, 0), v3(0, 0, 0), v3(-0.008, -0.002, 0), v3(-0.021, -0.014, 0), v3(-0.023, -0.034, 0)], b.low ? 8 : 22), 0.0013, { seg: 6 });
      round([[0, -0.0145], [0.009, -0.0155], [0.0115, -0.021], [0.0095, -0.0235], [0.0225, -0.034], [0.024, -0.0365], [0.0215, -0.038], [0, -0.038]]); round([[0, -0.079], [0.021, -0.079], [0.0245, -0.082], [0.0255, -0.099], [0.0235, -0.102], [0, -0.102]]); b.both(() => b.box(0.0232, -0.034, 0, 0.004, 0.005, 0.005, 0.0008));
      for (let i = 0; i < 4; i++) b.at({ ry: 45 + i * 90 }, () => b.at({ x: 0.0212 }, () => b.rod(-0.081, -0.035, 0.0011, 0.0011, { axis: 'y', seg: 6 }))); b.at({ y: -0.0585 }, () => b.torus(0.0212, 0.0009, { axis: 'y' }));
      const globe: [number, number][] = [[0, -0.0375], [0.0125, -0.0375], [0.0178, -0.05], [0.0186, -0.06], [0.0165, -0.072], [0.013, -0.0795], [0, -0.0795]]; b.use(b.glass ? 'clear' : p.state ? 'light' : 'glass'); round(globe);
      if (b.glass) { b.use('metal').rod(-0.08, -0.071, 0.004, 0.003, { axis: 'y' }); if (p.state) { b.use('light'); round([[0, -0.0715], [0.0032, -0.068], [0.0042, -0.063], [0.0026, -0.055], [0, -0.047]]); } }
    }), [turns('swing', [1, 0, 0], 0.5)]);
    anchor('light', [0, y - 0.0065 - 0.06 * s, 0]);
  },
});
attachment({
  id: 'torch_clamp', label: 'Clamped torch', group: 'Lights & lasers', fits: ['barrel_clamp'], eras: ['wartime', 'coldwar', 'modern', 'frontier'], length: () => 0.05, params: [slider('length', 'Length', 0.11, 0.21, 0.16, 'mm'), slider('head', 'Head size', 0.034, 0.056, 0.044, 'mm'), choice('side', 'Side', ['Left', 'Right']), choice('state', 'Light', ['Off', 'On'], 1)],
  slots: { body: { label: 'Torch', mat: mat('satin', '#8c8f90') }, clamp: { label: 'Clamps', mat: mat('blued') }, lens: { label: 'Lens', mat: mat('lens', '#9aa3ad') }, light: { label: 'Light colour', mat: mat('glow', '#ffe9bd') } },
  build({ g, p, host, anchor }) {
    const r = 0.0142, R = p.head / 2, L = p.length, x = host.w / 2 + r + 0.0062, y = -0.004, z1 = L * 0.55, z0 = z1 - L, side = p.side ? -1 : 1;
    g.use('clamp'); for (const z of [-0.018, 0.018]) band(g, host, z - 0.0048, z + 0.0048, 0.0018);
    const torch = () => { for (const z of [-0.018, 0.018]) { g.use('clamp').box(host.w / 2 + 0.0035, y, z, 0.0095, 0.013, 0.0096, 0.0008); g.at({ x, y }, () => g.pipe(z - 0.0048, z + 0.0048, r + 0.0019, r - 0.0004)); }
      g.at({ x, y }, () => { g.use('body').lathe([[0, z0], [r * 0.9, z0], [r * 1.04, z0 + 0.002], [r * 1.04, z0 + 0.016], [r, z0 + 0.0175], [r, z1 - 0.04], [r * 1.1, z1 - 0.036], [R, z1 - 0.015], [R, z1 - 0.001], [R - 0.0008, z1], [R - 0.0025, z1], [R - 0.0029, z1 - 0.004], [0, z1 - 0.004]]); g.use('body', { pattern: 'ribs', size: 0.003, grain: 'z' }).pipe(z0 + 0.0195, Math.min(-0.026, z0 + 0.05), r + 0.0006, r - 0.002); g.use(p.state ? 'light' : 'lens').lathe([[0, z1 - 0.0046], [R - 0.0029, z1 - 0.0046], [R - 0.0029, z1 - 0.0026], [0, z1 - 0.0012]]); g.use('clamp').box(0, r, 0.0005, 0.007, 0.005, 0.016, 0.0012); }); };
    side < 0 ? g.right(torch) : torch(); anchor('light', [side * x, y, z1]);
  },
});
attachment({
  id: 'bipod_clamp', label: 'Clamp-on wire bipod', group: 'Under barrel', fits: ['barrel_clamp'], eras: ['wartime', 'coldwar', 'modern', 'frontier'], length: () => 0.03, params: [slider('length', 'Leg length', 0.16, 0.34, 0.25, 'mm'), slider('spread', 'Spread', 12, 40, 24, '°'), choice('state', 'Position', ['Open', 'Folded'])], slots: { body: { label: 'Legs and clamp', mat: mat('parkerized', '#2e302c') } },
  build({ g, p, host }) {
    const y = -host.h / 2 - 0.009, L = p.length; g.use('body'); band(g, host, -0.0075, 0.0075, 0.0022); g.box(0, y + 0.004, 0, 0.022, 0.012, 0.015, 0.0015); g.right(() => g.at({ x: host.w / 2 + 0.001, rz: -90 }, () => knob(g, 0.0055, 0.011)));
    g.both(() => g.at({ x: 0.0105, y, rz: p.state ? 0 : p.spread, rx: p.state ? -88 : 0 }, () => { g.at({ ry: 90 }, () => g.rod(-0.005, 0.005, 0.0055)); g.rod(-L * 0.5, 0, 0.0043, 0.0043, { axis: 'y' }); g.rod(-L * 0.53, -L * 0.47, 0.0056, 0.0056, { axis: 'y' }); g.rod(-L, -L * 0.5, 0.0031, 0.0031, { axis: 'y' }); g.sweep(spline([v3(0, -L + 0.004, -0.001), v3(0, -L - 0.002, 0.004), v3(0, -L - 0.002, 0.018), v3(0, -L + 0.004, 0.026)], g.low ? 4 : 9), 0.0031, { seg: 7 }); }));
  },
});

// ---------------------------------------------------------------- bayonets. The mount faces down: +Y away from the barrel, whose axis lies at y = -0.012
attachment({
  id: 'bayonet_socket', label: 'Socket bayonet', group: 'Muzzle', fits: ['bayonet'], eras: ['gunpowder', 'frontier'], params: [slider('length', 'Blade', 0.2, 0.5, 0.4, 'mm')], slots: { blade: { label: 'Bayonet', mat: mat('satin') } },
  build({ g, p, host, anchor }) {
    const r = host.r, y = r + 0.007; g.use('blade'); g.at({ y: -0.012 }, () => { g.pipe(-0.03, 0.026, r + 0.0032, r * 0.97); g.pipe(-0.031, -0.025, r + 0.0056, r); g.pipe(0.012, 0.018, r + 0.0052, r); });
    g.limb(spline([v3(0, -0.012 + r, 0.014), v3(0, -0.009 + r + 0.005, 0.022), v3(0, y, 0.034), v3(0, y, 0.05)], g.low ? 5 : 14), t => ({ w: 0.0105 - 0.002 * t, h: 0.0085, e: 2.4 }), { normal: v3(0, 1, 0) });
    g.at({ y, z: 0.046 }, () => g.use('blade', { grain: 'z' }).lathe([[0, 0], [0.0062, 0.001], [0.0098, 0.014], [0.0092, p.length * 0.3], [0.0055, p.length * 0.92], [0, p.length]], { seg: 3, phase: Math.PI })); anchor('blade_tip', [0, y, 0.046 + p.length]);
  },
});
attachment({
  id: 'bayonet_sword', label: 'Sword bayonet', group: 'Muzzle', fits: ['bayonet'], eras: ['gunpowder', 'frontier', 'wartime'], params: [slider('length', 'Blade', 0.3, 0.6, 0.45, 'mm'), slider('curve', 'Curve', 0, 1, 0.7)], slots: { blade: { label: 'Blade', mat: mat('satin') }, grip: { label: 'Handle', mat: mat('brass') }, metal: { label: 'Crossguard', mat: mat('satin', '#7f8386') } },
  build({ g, p, host, anchor }) {
    const y = 0.017, r = host.r, z0 = 0.02, L = p.length; g.use('metal').at({ y: -0.012 }, () => g.pipe(z0 - 0.0045, z0 + 0.0045, r + 0.0042, r * 0.98)); g.box(0, y * 0.4, z0, 0.0095, y * 0.9, 0.0085, 0.001); g.limb(spline([v3(0, y - 0.012, z0), v3(0, y + 0.014, z0), v3(0, y + 0.03, z0 + 0.004), v3(0, y + 0.037, z0 + 0.016)], g.low ? 5 : 14), t => ({ w: 0.0105, h: 0.0085 - 0.003 * t, e: 3 }), { normal: v3(0, 0, 1) }); g.sphere(0, y + 0.037, z0 + 0.0165, 0.0052);
    g.use('grip', { pattern: 'ribs', size: 0.007, grain: 'z' }).loft([{ t: z0 - 0.095, o: y, w: 0.0175, h: 0.024, e: 3 }, { t: z0 - 0.05, o: y + 0.001, w: 0.0185, h: 0.0255, e: 2.8 }, { t: z0 - 0.002, o: y, w: 0.0175, h: 0.024, e: 3 }], { round: 0.001 }); g.use('grip').loft([{ t: z0 - 0.118, o: y + 0.009, w: 0.016, h: 0.026, e: 2.8 }, { t: z0 - 0.106, o: y + 0.005, w: 0.0185, h: 0.032, e: 2.8 }, { t: z0 - 0.094, o: y, w: 0.018, h: 0.025, e: 3 }], { round: 0.003 });
    const bend = (t: number) => -0.02 * p.curve * Math.sin(t * Math.PI * 1.75) * (L / 0.45); g.at({ y, z: z0 + 0.003, rx: 90 }, () => { g.use('blade'); blade(g, { y: 0, length: L, width: 0.027, thick: 0.0062, section: 'singleFuller', fullerTo: 0.8, profile: t => (t < 0.8 ? 1 - 0.12 * Math.sin(t / 0.8 * Math.PI) : Math.max(0, 1 - ((t - 0.8) / 0.2) ** 1.8)), curve: bend, distal: 0.7 }); });
    anchor('blade_tip', [0, y, z0 + L]);
  },
});

// ---------------------------------------------------------------- foot of a pistol grip
attachment({
  id: 'lanyard', label: 'Lanyard', group: 'Slings', fits: ['grip_foot'], params: [choice('kind', 'Kind', ['Braided cord', 'Leather strap']), slider('length', 'Length', 0.1, 0.34, 0.2, 'mm')], slots: { cord: { label: 'Lanyard', mat: mat('cord', '#6e6143') }, metal: { label: 'Ring and hook', mat: mat('blued') } },
  build({ g, p, host, part }) {
    const z = -host.d / 2, y = 0.006, L = p.length; g.use('metal').box(0, y, z - 0.0005, 0.0085, 0.009, 0.006, 0.001); g.at({ y: y - 0.0045, z: z - 0.005, ry: 90 }, () => g.torus(0.0068, 0.0015));
    part('lanyard', [0, y - 0.011, z - 0.005], b => {
      b.use('metal').sweep(Array.from({ length: b.low ? 7 : 14 }, (_, i) => { const q = i / (b.low ? 7 : 14) * Math.PI * 2; return v3(Math.cos(q) * 0.004, Math.sin(q) * 0.007 - 0.0045, 0); }), 0.0012, { loop: true, seg: 6 }); b.rod(-0.026, -0.01, 0.0036, 0.0028, { axis: 'y' });
      const path = spline([v3(0.0008, -0.024, 0), v3(0.006, -0.05, 0.002), v3(L * 0.13, -0.05 - L * 0.45, 0.008), v3(L * 0.1, -0.045 - L * 0.9, 0.004), v3(0, -0.05 - L, 0), v3(-L * 0.1, -0.045 - L * 0.88, -0.004), v3(-L * 0.12, -0.05 - L * 0.42, -0.006), v3(-0.006, -0.05, -0.002), v3(-0.0008, -0.024, 0)], b.low ? 16 : 48);
      if (p.kind) b.use('cord').limb(path, () => ({ w: 0.009, h: 0.0021, e: 6 }), { normal: v3(0, 0, 1).cross(v3(1, 0, 0)), seg: 8 }); else b.use('cord', { pattern: 'spiral', size: 0.004, grain: 'y' }).sweep(path, 0.0021, { seg: b.low ? 5 : 8 });
      b.use('cord', { pattern: 'spiral', size: 0.003, grain: 'y' }).loft([{ t: -0.056, w: p.kind ? 0.017 : 0.0125, h: 0.0095 }, { t: -0.042, w: p.kind ? 0.017 : 0.0125, h: 0.0095 }], { axis: 'y', linear: true, round: 0.001 });
    }, [turns('swing', [1, 0, 0], 0.6)]);
  },
});
/** sleeve and hook that hold a shoulder stock to the back of a grip */
const yoke = (g: Builder, h: Host) => { const z = -h.d / 2; g.use('metal'); g.box(0, 0.006, z - 0.0027, Math.min(0.026, h.w * 0.92), 0.04, 0.0136, 0.0018); g.right(() => g.at({ x: 0.011, y: 0.012, z: z - 0.004, rz: -90 }, () => knob(g, 0.0052, 0.008, 'metal'))); return z; };
attachment({
  id: 'stock_pistol', label: 'Wooden shoulder stock', group: 'Stocks', fits: ['grip_foot'], when: h => h.d > 0.035, eras: ['gunpowder', 'frontier', 'wartime', 'coldwar'], params: [slider('length', 'Length', 0.2, 0.32, 0.27, 'mm'), slider('rise', 'Rise', -0.01, 0.05, 0.028, 'mm')], slots: { stock: wood, metal: { label: 'Fittings', mat: mat('blued') } },
  build({ g, p, host, mount }) {
    const z = yoke(g, host), b = z - p.length, k = p.rise, keys = [{ t: b, o: k - 0.004, w: 0.034, h: 0.108, e: 2.8 }, { t: b + 0.07, o: k, w: 0.034, h: 0.086, e: 2.7 }, { t: b + p.length * 0.55, o: k * 0.75 + 0.002, w: 0.031, h: 0.054, e: 2.5 }, { t: z - 0.04, o: k * 0.3 + 0.004, w: 0.027, h: 0.038, e: 2.6 }, { t: z - 0.006, o: 0.006, w: 0.0245, h: 0.038, e: 3 }];
    g.use('stock', { grain: 'z' }).loft(keys, { steps: 5 }); buttMounts(keys).forEach(mount); g.use('metal').at({ y: k - 0.004 }, () => g.loft([{ t: b - 0.005, w: 0.032, h: 0.105, e: 2.8 }, { t: b + 0.0005, w: 0.0345, h: 0.1085, e: 2.8 }], { linear: true }));
  },
});
attachment({
  id: 'stock_pistol_wire', label: 'Wire shoulder stock', group: 'Stocks', fits: ['grip_foot'], when: h => h.d > 0.035, eras: ['frontier', 'wartime', 'coldwar'], params: [slider('length', 'Length', 0.2, 0.32, 0.26, 'mm')], slots: { metal: { label: 'Wire', mat: mat('blued') } },
  build({ g, p, host }) { const z = yoke(g, host), L = p.length; g.use('metal').sweep(spline([v3(0, 0.02, z - 0.004), v3(0, 0.03, z - 0.05), v3(0, 0.044, z - L * 0.6), v3(0, 0.052, z - L + 0.015), v3(0, 0.04, z - L), v3(0, 0, z - L + 0.004), v3(0, -0.038, z - L), v3(0, -0.044, z - L + 0.018), v3(0, -0.024, z - L * 0.6), v3(0, -0.006, z - 0.05), v3(0, -0.006, z - 0.004)], g.low ? 16 : 50), 0.004); g.limb([v3(0, 0.05, z - L - 0.001), v3(0, 0.004, z - L + 0.001), v3(0, -0.043, z - L - 0.001)], () => ({ w: 0.024, h: 0.005, e: 4 }), { normal: v3(0, 0, 1) }); },
});

// ---------------------------------------------------------------- the rest
attachment({
  id: 'lock_cover', label: 'Leather lock cover', group: 'Fittings', fits: ['lock'], params: [slider('size', 'Fullness', 0.95, 1.15, 1, 'x')], slots: { leather: { label: 'Leather', mat: mat('leather', '#54351f') }, strap: { label: 'Straps', mat: mat('leather', '#2f2018') }, metal: { label: 'Buckles', mat: mat('brass') } },
  build({ g, p, host }) {
    const s = host.s, f = p.size; g.at({ s }, () => { // hides cock, pan and steel; the lock is on the right, at -x
      g.use('leather', { grain: 'z' }).loft([{ t: -host.tail, o: -0.006, x: -0.002, w: 0.036 * f, h: 0.038 * f, e: 2.8 }, { t: -0.03, o: 0.01, x: -0.008, w: 0.062 * f, h: 0.074 * f, e: 2.7 }, { t: 0.0, o: 0.013, x: -0.009, w: 0.066 * f, h: 0.084 * f, e: 2.7 }, { t: 0.035, o: 0.008, x: -0.008, w: 0.064 * f, h: 0.074 * f, e: 2.7 }, { t: 0.066, o: 0, x: -0.003, w: 0.05 * f, h: 0.056 * f, e: 2.8 }], { steps: 4, round: 0.003 });
      for (const [z, w, h, x, o] of [[-0.036, 0.0605, 0.072, -0.0075, 0.009], [0.052, 0.058, 0.066, -0.0055, 0.0045]]) { g.use('strap').loft([{ t: z - 0.006, o, x, w: w * f, h: h * f, e: 2.7 }, { t: z + 0.006, o, x, w: w * f, h: h * f, e: 2.7 }], { linear: true, round: 0.0008 }); g.use('metal').box(x + w * f / 2, o, z, 0.0035, 0.015, 0.0155, 0.001); }
    });
  },
});
attachment({
  id: 'windlass', label: 'Windlass', group: 'Fittings', fits: ['winch'], params: [slider('size', 'Size', 0.8, 1.2, 1, 'x')], slots: { metal: { label: 'Metal', mat: mat('iron') }, wood: { label: 'Handles', mat: mat('ash') }, rope: { label: 'Rope', mat: mat('cord', '#b3a27a') } },
  build({ g, p, host, part }) {
    const s = p.size, y = -host.h / 2 - 0.024 * s, z = -0.004; g.use('metal').loft([{ t: -0.008, w: host.w + 0.006, h: host.h + 0.008, e: 3 }, { t: 0.045, w: host.w + 0.006, h: host.h + 0.009, o: 0.001, e: 3 }], { linear: true, round: 0.0015 }); g.both(() => g.at({ x: 0.0195 }, () => g.plate([[z - 0.015, y - 0.012 * s, 0.008], [z + 0.015, y - 0.012 * s, 0.008], [z + 0.022, -host.h / 2 + 0.012], [z - 0.0035, -host.h / 2 + 0.012]], 0.005, { bevel: 0.0008 })));
    part('crank', [0, y, z], b => b.at({ s }, () => { // one drum, a crank at each end, half a turn apart
      b.at({ ry: 90 }, () => { b.use('metal').rod(-0.047, 0.047, 0.0052); b.use('rope', { pattern: 'spiral', size: 0.0048, grain: 'z' }).rod(-0.0155 / s, 0.0155 / s, 0.0118); });
      for (const e of [1, -1]) { b.use('metal').box(e * 0.045, e * 0.035, 0, 0.006, 0.082, 0.011, 0.0015); b.at({ x: e * 0.045, y: e * 0.071, ry: 90 }, () => { const o = (a: number, c: number): [number, number] => (e > 0 ? [a, c] : [-c, -a]); b.use('metal').rod(...o(0, 0.062), 0.0034); b.use('wood', { grain: 'z' }).rod(...o(0.006, 0.058), 0.0088); }); }
    }));
  },
});
