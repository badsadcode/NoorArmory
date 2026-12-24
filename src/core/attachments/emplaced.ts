/** What belongs to stationary guns: shields, ammunition, tools, cover. Things on the ground have their origin on the ground. */
import { mat } from '../materials';
import { type P2, spline, v3 } from '../mesh';
import { attachment, choice, slider } from '../registry';
import { shell } from '../emplacement';

attachment({
  id: 'gun_shield', label: 'Gun shield', group: 'Emplacements', fits: ['shield'], params: [choice('shape', 'Shape', ['Clipped corners', 'Square', 'Winged']), slider('width', 'Width', 0.4, 1.1, 0.62, 'mm'), slider('height', 'Height', 0.3, 0.95, 0.55, 'mm'), slider('lean', 'Leans back', 0, 25, 10, '°')], slots: { plate: { label: 'Plate', mat: mat('paint', '#565b45') }, metal: { label: 'Brackets', mat: mat('iron') } },
  build({ g, p, host }) { // two plates with a gap for the gun, joined below, on two arms
    const gap = host.gap, W = Math.max(p.width / 2 + gap * 0.5, gap + 0.1), up = host.up + p.height * 0.62, lo = -Math.min(host.low, p.height * 0.4), k = p.shape === 1 ? 0.012 : Math.min(0.14, (W - gap) * 0.6), z = 0.16, wing = p.shape === 2;
    g.use('plate').at({ z, rx: -p.lean }, () => {
      const half: P2[] = [[-gap, up], [-gap, 0.01], [gap, 0.01], [gap, up], [W - k, up], [W, up - k], [W, lo + k * 0.5], [W - k * 0.5, lo], [-W + k * 0.5, lo], [-W, lo + k * 0.5], [-W, up - k], [-W + k, up]]; g.prism(half, -0.005, 0.005, { bevel: 0.0012 });
      if (wing) g.both(() => g.at({ x: W - 0.004, ry: 38 }, () => g.prism([[0, lo + k * 0.5], [0.2, lo + k * 0.9], [0.2, up - k * 1.5], [0, up - k]], -0.005, 0.005, { bevel: 0.0012 })));
      g.both(() => { g.box(gap + 0.012, (up + 0.02) / 2, -0.012, 0.022, up - 0.06, 0.02, 0.002); if (!g.low) for (let i = 0; i < 4; i++) g.at({ x: W - 0.035, y: lo + 0.09 + (up - lo - 0.28) * i / 3, z: 0.004 }, () => g.rod(0, 0.006, 0.01, 0.008, { seg: 6 })); });
    });
    g.use('metal').both(() => g.box(gap * 0.7, 0, z / 2 - 0.004, 0.024, 0.026, z + 0.012, 0.003)); g.box(0, 0, 0.004, gap * 1.4 + 0.03, 0.026, 0.014, 0.003);
  },
});
attachment({
  id: 'belt_can', label: 'Ammunition box and belt', group: 'Emplacements', fits: ['belt'], params: [slider('size', 'Size', 0.8, 1.3, 1, 'x'), choice('lid', 'Lid', ['Open', 'Closed'])], slots: { box: { label: 'Box', mat: mat('paint', '#4a5038') }, metal: { label: 'Bracket', mat: mat('iron') }, brass: { label: 'Cases', mat: mat('brass') }, head: { label: 'Bullets', mat: mat('bronze', '#a5623a') } },
  build({ g, p }) { // x points away from the gun
    const s = p.size, w = 0.095 * s, h = 0.17 * s, d = 0.18, x0 = 0.075, y1 = -0.045; g.use('box'); g.box(x0 + w / 2, y1 - h / 2, 0, w, h, d, 0.004); g.box(x0 + w / 2, y1 - h / 2, 0, w + 0.006, 0.012, d + 0.006, 0.002); if (p.lid) g.box(x0 + w / 2 + 0.012, y1 + 0.003, 0, w - 0.02, 0.012, d + 0.006, 0.003); else g.at({ x: x0 + w + 0.004, y: y1 }, () => g.box(0.003, -h * 0.28, 0, 0.007, h * 0.56, d + 0.006, 0.002));
    g.use('metal'); g.box(0.045, -0.088, 0, 0.09, 0.012, 0.1, 0.002); g.box(0.004, -0.056, 0, 0.01, 0.07, 0.1, 0.002); g.at({ x: x0 + w, y: y1 - h * 0.72 }, () => g.sweep(spline([v3(0, 0, -0.04), v3(0.018, 0, -0.03), v3(0.018, 0, 0.03), v3(0, 0, 0.04)], g.low ? 4 : 10), 0.0035));
    const n = g.low ? 5 : 8, q = spline([v3(-0.002, 0.004, 0), v3(0.035, 0.012, 0), v3(0.075, 0.002, 0), v3(x0 + w * 0.42, y1 + 0.012, 0), v3(x0 + w * 0.42, y1 - 0.03, 0)], n); g.use('metal').sweep(q, { w: 0.004, h: 0.05 }, { normal: v3(0, 0, 1) }); for (const c of q) { g.at({ x: c.x, y: c.y, z: -0.066 }, () => shell(g, 0.0088, 0.128, { neck: 0.7, head: 'head' })); g.use('metal').at({ x: c.x, y: c.y, z: -0.03 }, () => g.rod(-0.012, 0.012, 0.0115, 0.0115, { seg: g.low ? 6 : 10 })); }
  },
});
attachment({
  id: 'cannon_rammer', label: 'Rammer and sponge', group: 'Emplacements', fits: ['tools'], params: [slider('length', 'Length', 0.8, 1.2, 1, 'x')], slots: { wood: { label: 'Pole', mat: mat('ash') }, wool: { label: 'Sponge', mat: mat('linen', '#b9ab8c') }, metal: { label: 'Hooks', mat: mat('iron') } },
  build({ g, p, host }) {
    const L = Math.max(0.7, host.len * p.length), r = Math.max(0.018, host.r * 0.86), x = r + 0.012; for (const z of [-L * 0.28, L * 0.28]) { g.use('metal'); g.sweep(spline([v3(-0.006, 0.03, z), v3(0.006, -0.02, z), v3(x, -0.03, z), v3(x + 0.024, -0.012, z), v3(x + 0.024, 0.014, z)], g.low ? 5 : 12), 0.006); g.box(-0.002, 0.012, z, 0.014, 0.06, 0.03, 0.002); }
    g.at({ x, y: -0.008 }, () => { g.use('wood', { grain: 'z' }).rod(-L / 2 + 0.05, L / 2 - 0.05, 0.0165); g.lathe([[0, -L / 2], [r * 0.86, -L / 2], [r, -L / 2 + 0.012], [r, -L / 2 + 0.07], [0.02, -L / 2 + 0.1], [0, -L / 2 + 0.1]]); g.use('wool', { pattern: 'weave', size: 0.01 }).lathe([[0, L / 2 - 0.19], [r * 0.9, L / 2 - 0.18], [r * 1.02, L / 2 - 0.1], [r * 0.92, L / 2 - 0.02], [0, L / 2]]); });
  },
});
attachment({
  id: 'bucket', label: 'Water bucket', group: 'Emplacements', fits: ['tools'], params: [slider('size', 'Size', 0.8, 1.3, 1, 'x')], slots: { wood: { label: 'Staves', mat: mat('oldwood') }, metal: { label: 'Hoops', mat: mat('iron') }, water: { label: 'Water', mat: mat('dark', '#1d2a2c') } },
  build({ g, p }) {
    const s = p.size, R = 0.095 * s, H = 0.17 * s, y = -0.1, x = R + 0.03, seg = g.low ? 10 : 22; g.use('metal'); g.sweep(spline([v3(-0.006, 0.02, 0), v3(0.02, -0.004, 0), v3(x, -0.008, 0), v3(x + 0.016, 0.014, 0)], g.low ? 5 : 12), 0.007); g.box(-0.002, 0.012, 0, 0.014, 0.05, 0.03, 0.002);
    g.at({ x, y }, () => { g.use('wood', { pattern: 'ribs', size: 0.03, grain: 'y' }).lathe([[0, -H], [R * 0.84, -H], [R, 0], [R - 0.012, 0], [R - 0.014, -0.03], [0, -0.03]], { axis: 'y', seg }); g.use('water').at({ y: -0.03 }, () => g.rod(0, 0.003, R - 0.0135, R - 0.0135, { axis: 'y', seg })); g.use('metal'); for (const t of [0.12, 0.82]) { const r = R * (1 - 0.16 * t); g.at({ y: -H * t }, () => g.pipe(-0.011, 0.011, r + 0.003, r - 0.006, { axis: 'y', seg })); } g.sweep(spline([v3(0, -0.012, -R), v3(0, 0.05, -R * 0.8), v3(0, 0.094, 0), v3(0, 0.05, R * 0.8), v3(0, -0.012, R)], g.low ? 8 : 18), 0.004); });
  },
});
attachment({
  id: 'shot_pile', label: 'Pile of cannonballs', group: 'Emplacements', fits: ['stack'], eras: ['medieval', 'gunpowder', 'frontier', 'fiction'], when: h => h.r >= 0.017 && h.r < 0.16, params: [slider('layers', 'Layers', 2, 4, 3, undefined, 1)], slots: { ball: { label: 'Balls', mat: mat('iron', '#33312f') }, wood: { label: 'Frame', mat: mat('oldwood') } },
  build({ g, p, host }) {
    const r = host.r * 0.96, n = p.layers, y0 = 0.03; g.use('wood', { grain: 'x' }).box(0, y0 / 2, 0, r * 2 * n + 0.04, y0, r * 2 * n + 0.04, 0.004); for (const s of [1, -1]) { g.box(0, y0 * 0.9, s * (r * n + 0.022), r * 2 * n + 0.06, y0 * 1.8, 0.028, 0.004); g.box(s * (r * n + 0.022), y0 * 0.9, 0, 0.028, y0 * 1.8, r * 2 * n + 0.02, 0.004); }
    g.use('ball'); for (let l = 0; l < n; l++) { const m = n - l; for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) g.sphere((i - (m - 1) / 2) * r * 2, y0 + r * 0.998 + l * r * Math.SQRT2, (j - (m - 1) / 2) * r * 2, r); }
  },
});
attachment({
  id: 'powder_keg', label: 'Powder keg', group: 'Emplacements', fits: ['stack'], when: h => h.len < 0.85, eras: ['gunpowder', 'frontier', 'fiction'], params: [slider('size', 'Size', 0.7, 1.4, 1, 'x'), choice('lid', 'Lid', ['Closed', 'Open'])], slots: { wood: { label: 'Staves', mat: mat('oldwood', '#6b5238') }, metal: { label: 'Hoops', mat: mat('brass', '#8f6d38') }, powder: { label: 'Powder', mat: mat('dark') } },
  build({ g, p }) {
    const s = p.size, H = 0.46 * s, R = 0.17 * s, seg = g.low ? 12 : 26, at = (t: number) => R * (0.82 + 0.18 * Math.sin(Math.PI * t)), prof: [number, number][] = [[0, 0.012], [at(0) - 0.014, 0.012], [at(0) - 0.012, 0]]; for (let i = 0; i <= 8; i++) prof.push([at(i / 8), H * i / 8]); prof.push([at(1) - 0.012, H], [at(1) - 0.014, H - (p.lid ? 0.05 : 0.014)], [0, H - (p.lid ? 0.05 : 0.014)]); g.use('wood', { pattern: 'ribs', size: 0.04, grain: 'y' }).lathe(prof, { axis: 'y', seg });
    g.use('metal'); for (const t of [0.06, 0.24, 0.76, 0.94]) g.at({ y: H * t }, () => g.pipe(-0.013, 0.013, at(t) + 0.0045, at(t) - 0.008, { axis: 'y', seg })); if (p.lid) g.use('powder').at({ y: H - 0.05 }, () => g.lathe([[0, 0.022], [at(1) * 0.5, 0.012], [at(1) - 0.016, 0], [0, -0.004]], { axis: 'y', seg })); else g.use('metal').at({ y: H - 0.014 }, () => g.rod(-0.002, 0.012, 0.022, 0.02, { axis: 'y', seg: 10 }));
  },
});
attachment({
  id: 'shell_crate', label: 'Crate of shells', group: 'Emplacements', fits: ['stack'], when: h => h.len < 0.85, eras: ['frontier', 'wartime', 'coldwar', 'modern', 'future', 'scifi', 'fiction'], params: [slider('count', 'In a row', 3, 6, 4, undefined, 1), choice('lid', 'Lid', ['Leaning on it', 'None'])], slots: { wood: { label: 'Crate', mat: mat('paint', '#5a5e41') }, metal: { label: 'Fittings', mat: mat('iron') }, brass: { label: 'Cases', mat: mat('brass') }, head: { label: 'Shells', mat: mat('paint', '#6d2f28') } },
  build({ g, p, host }) { // small rounds go in as a full box, big shells lie side by side
    const r = Math.max(host.r, 0.02), len = Math.max(0.3, Math.min(host.len, 1.0)), n = Math.min(p.count, Math.max(3, Math.floor(0.95 / (r * 2.3)))), W = Math.max(0.3, n * r * 2.3 + 0.02), H = Math.max(0.16, r * 3.2), d = len + 0.06, t = 0.018; g.use('wood', { grain: 'z' }); g.box(0, 0.032, 0, W, 0.02, d, 0.002); for (const s of [1, -1]) { g.box(s * (W / 2 + t / 2), H / 2 + 0.02, 0, t, H, d + t * 2, 0.002); g.use('wood', { grain: 'x' }).box(0, H / 2 + 0.02, s * (d / 2 + t / 2), W + 0.002, H, t, 0.002); g.box(0, 0.012, s * d * 0.32, W + t * 2, 0.024, 0.05, 0.002); g.use('metal'); g.box(0, H * 0.72, s * (d / 2 + t + 0.004), W * 0.34, 0.012, 0.018, 0.002); g.use('wood', { grain: 'z' }); }
    const many = host.len < 0.2, y = H - r * 0.55; if (many) { const q = Math.max(0.0102, host.r), m = g.low ? 6 : Math.floor(W / (q * 2.6)); g.use('wood').box(0, y - q, 0, W + 0.004, 0.012, d + 0.004, 0.001); for (let i = 0; i < m; i++) for (const s of g.low ? [0] : [-1, 1]) g.at({ x: (i - (m - 1) / 2) * W / m, y: y + q * 0.9, z: s * d * 0.24 - 0.069 }, () => shell(g, q, 0.138, { neck: 0.7, head: 'head' })); }
    else { g.box(0, y - r - 0.006, 0, W + 0.004, 0.014, d + 0.004, 0.001); for (let i = 0; i < n; i++) g.at({ x: (i - (n - 1) / 2) * (W / n), y, z: -len / 2 }, () => shell(g, r, len, { head: 'head' })); }
    if (!p.lid) g.use('wood', { grain: 'z' }).at({ x: W / 2 + t + 0.075, y: H * 0.52 + 0.012, rz: 16 }, () => { g.box(0, 0, 0, 0.018, H * 1.06, d, 0.002); });
  },
});
attachment({
  id: 'bolt_barrel', label: 'Barrel of bolts', group: 'Emplacements', fits: ['stack'], when: h => h.len >= 0.85, params: [slider('count', 'Bolts', 3, 9, 6, undefined, 1)], slots: { wood: { label: 'Barrel', mat: mat('oldwood') }, metal: { label: 'Hoops', mat: mat('iron') }, shaft: { label: 'Shafts', mat: mat('ash') }, fletching: { label: 'Fletching', mat: mat('leather', '#8a3d2a') } },
  build({ g, p, host, rng }) { // for ballistas; the bolts stand on their heads
    const H = 0.5, R = 0.2, seg = g.low ? 12 : 26; g.use('wood', { pattern: 'ribs', size: 0.04, grain: 'y' }).lathe([[0, 0], [R * 0.86, 0], [R * 0.97, H * 0.3], [R, H * 0.5], [R * 0.97, H * 0.7], [R * 0.88, H], [R * 0.88 - 0.016, H], [R * 0.9, H * 0.6], [R * 0.82, 0.05], [0, 0.05]], { axis: 'y', seg }); g.use('metal'); for (const [t, q] of [[0.08, 0.89], [0.3, 0.97], [0.7, 0.97], [0.93, 0.9]]) g.at({ y: H * t }, () => g.pipe(-0.013, 0.013, R * q + 0.007, R * q - 0.008, { axis: 'y', seg }));
    for (let i = 0; i < p.count; i++) g.at({ x: 0, y: 0.045, z: 0, ry: i * 360 / p.count, rx: 5.5 + rng.range(-1, 1.5) }, () => g.at({ z: 0.07 }, () => { const L = host.len; g.use('shaft', { grain: 'y' }).rod(0, L, host.r, host.r * 0.85, { axis: 'y', seg: g.low ? 5 : 10 }); g.use('fletching'); for (let f = 0; f < 3; f++) g.at({ ry: f * 120 }, () => g.plate([[0.006, L - 0.2], [0.05, L - 0.06], [0.042, L - 0.03], [0.006, L - 0.03]], 0.005, { bevel: 0 })); }));
  },
});
attachment({
  id: 'sandbags', label: 'Sandbag wall', group: 'Emplacements', fits: ['front'], eras: ['frontier', 'wartime', 'coldwar', 'modern', 'future', 'scifi', 'fiction'], params: [slider('rows', 'Rows', 1, 5, 3, undefined, 1), slider('arc', 'How far round', 50, 200, 120, '°')], slots: { cloth: { label: 'Bags', mat: mat('linen', '#8d7c58') } },
  build({ g, p, host, rng }) { // a curve round the gun, whose middle is host.r behind the mount
    const R = host.r, L = 0.42, H = 0.125, step = L * 0.93 / R, arc = p.arc * Math.PI / 180, n = Math.max(2, Math.round(arc / step)); g.use('cloth', { pattern: 'weave', size: 0.006 }); for (let row = 0; row < p.rows; row++) { const m = n - (row % 2); for (let i = 0; i < m; i++) { const a = (i - (m - 1) / 2) * step, w = L * rng.range(0.97, 1.03), tilt = rng.range(-2.5, 2.5); g.at({ x: Math.sin(a) * R, z: Math.cos(a) * R - R, y: H * (0.5 + row * 0.9), ry: a * 180 / Math.PI + 90 + tilt }, () => g.loft([{ t: -w / 2, w: 0.15, h: H * 0.35, e: 3 }, { t: -w * 0.42, w: 0.22, h: H * 0.86, e: 2.8 }, { t: -w * 0.2, w: 0.25, h: H, e: 2.9 }, { t: w * 0.2, w: 0.25, h: H, e: 2.9 }, { t: w * 0.42, w: 0.22, h: H * 0.86, e: 2.8 }, { t: w / 2, w: 0.15, h: H * 0.35, e: 3 }], { linear: true, seg: g.low ? 6 : 10 })); } }
  },
});
attachment({
  id: 'gabions', label: 'Gabions', group: 'Emplacements', fits: ['front'], eras: ['ancient', 'medieval', 'gunpowder', 'frontier', 'fiction'], params: [slider('count', 'Baskets', 2, 5, 4, undefined, 1), slider('height', 'Height', 0.6, 1.1, 0.8, 'mm'), choice('gap', 'In the middle', ['Gap for the barrel', 'Closed'])], slots: { wicker: { label: 'Wicker', mat: mat('ash', '#7d6038') }, stake: { label: 'Stakes', mat: mat('oldwood') }, earth: { label: 'Earth', mat: mat('leather', '#4a3a29') } },
  build({ g, p, host }) { // baskets filled with earth, the sandbags of their day
    const R = host.r, r = 0.3, H = p.height, n = p.count, seg = g.low ? 10 : 20, step = 2 * r * 1.02 / R, open = p.gap ? 0 : 0.42 / R; for (let i = 0; i < n; i++) { const q = i - (n - 1) / 2, side = n % 2 && !p.gap ? (q <= 0 ? -1 : 1) : Math.sign(q), a = q * step + side * open / 2;
      g.at({ x: Math.sin(a) * R, z: Math.cos(a) * R - R, ry: i * 47 }, () => { const rows = g.low ? 3 : 9, prof: [number, number][] = [[0, 0], [r * 0.93, 0]]; for (let k = 0; k < rows; k++) { const y0 = H * k / rows, h = H / rows; prof.push([r * 0.95, y0 + h * 0.15], [r, y0 + h * 0.5], [r * 0.95, y0 + h * 0.85]); } prof.push([r * 0.93, H], [r * 0.86, H], [r * 0.86, H - 0.04], [0, H - 0.04]); g.use('wicker', { pattern: 'weave', size: 0.03 }).lathe(prof, { axis: 'y', seg }); g.use('earth').at({ y: H - 0.045 }, () => g.lathe([[0, 0], [r * 0.87, 0], [r * 0.6, 0.06], [r * 0.25, 0.085], [0, 0.09]], { axis: 'y', seg })); g.use('stake'); for (let k = 0; k < (g.low ? 4 : 8); k++) g.at({ ry: k * 360 / (g.low ? 4 : 8) }, () => g.at({ z: r * 0.985 }, () => g.rod(0, H + 0.05, 0.014, 0.009, { axis: 'y', seg: 5 }))); }); }
  },
});
