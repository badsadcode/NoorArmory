/** Near-future heavy guns: breaching shotgun, squad gun, missile launcher and fusion cannon. */
import { rail, RAIL_H } from '../gunkit';
import { mat } from '../materials';
import type { P2 } from '../mesh';
import { choice, slider, weapon } from '../registry';
import { armour, counter, lightLine, octo, roof, shell, slits, techGrip, techStock } from '../techkit';
import { lit, LONG, LOOKS, techSlots } from './future';

weapon({
  ...LONG, id: 'shotgun_breacher', label: 'Breaching shotgun', tags: 'modern sci-fi future scatter gun close combat door riot',
  params: [slider('length', 'Barrel length', 0.16, 0.32, 0.23, 'mm'), slider('width', 'Thickness', 0.05, 0.068, 0.058, 'mm'), slider('charges', 'Spare charges', 0, 5, 4, undefined, 1), choice('stock', 'Stock', ['Wedge', 'Skeleton', 'None'])],
  slots: techSlots(),
  styles: {
    breacher: { label: 'Twin-slot breacher', era: 'future', mats: LOOKS.militia, loadout: { cell: lit('cell_slab', 'militia', { length: 0.08, window: 1 }), optic: lit('sight_frame', 'militia') } },
    riot: { label: 'Corporate riot gun', era: 'future', params: { length: 0.29, stock: 1, charges: 5 }, mats: LOOKS.navy, loadout: { cell: lit('cell_slab', 'navy', { length: 0.075, window: 1 }), optic: lit('sight_smart', 'navy', { length: 0.1 }) } },
    sawn: { label: 'Neon street scattergun', era: 'future', params: { length: 0.16, stock: 2, charges: 3, width: 0.064 }, mats: LOOKS.street, loadout: { cell: lit('cell_slab', 'street', { length: 0.09, window: 1 }) } },
  },
  build({ g, p, part, mount, anchor }) {
    const y0 = 0.036, y1 = 0.116, zb = -0.1, zr = 0.15, m = zr + p.length, w = p.width, x = w / 2, y = 0.088, s = 0.078;
    g.use('frame').plate([[zb, y1 - 0.054], [zb + 0.026, y0], [0.14, y0], [zr + 0.02, y0 + 0.016], [zr + 0.02, y1 - 0.004], [zb, y1 - 0.004]], w - 0.017, { bevel: 0.004 });
    shell(g, { x, t: 0.009, seam: [[zb + 0.005, s - 0.012], [0.0, s - 0.012], [0.02, s + 0.004], [zr - 0.004, s + 0.004]], bottom: [[zb + 0.008, y1 - 0.061], [zb + 0.026, y0 + 0.003], [0.137, y0 + 0.003], [zr - 0.004, y0 + 0.012]], top: [[zb + 0.005, y1 - 0.018], [zb + 0.024, y1 - 0.007], [zr + 0.014, y1 - 0.007]], light: [0, 1] });
    // spare charges in a rack on the left, lit ends up
    const n = Math.round(p.charges); if (n) { const a = 0.036, step = 0.0185; g.at({ x: x - 0.0035, y: y0 + 0.031, rz: -9 }, () => { g.use('frame').plate([[a - 0.014, -0.012], [a + step * n - 0.006, -0.012], [a + step * n - 0.002, 0.004], [a - 0.01, 0.004]], 0.013, { bevel: 0.002 }); for (let i = 0; i < n; i++) g.at({ x: 0.0055, z: a + i * step }, () => { g.use('accent').rod(-0.019, 0.017, 0.0066, 0.0066, { axis: 'y', seg: 8, bevel: 0.0012 }); g.use('glow').rod(0.0165, 0.0185, 0.0044, 0.0044, { axis: 'y', seg: 8, bevel: 0 }); }); }); }
    // barrel block: a slab with two wide slots, one above the other
    const H = 0.058, c = y - 0.003, holes = [1, -1].map(k => octo(w * 0.6, 0.0155, 0.004, c + k * 0.0125)); g.use('frame').prism(octo(w - 0.012, H, 0.009, c), zr - 0.01, m - 0.05, { bevel: 0.003 }); g.use('metal').prism(octo(w - 0.004, H + 0.004, 0.012, c), m - 0.056, m, { bevel: 0.003, holes }); g.use('dark').box(0, c, m - 0.03, w * 0.7, 0.046, 0.003, 0); g.use('glow').box(0, c + 0.0125, m - 0.0275, w * 0.52, 0.002, 0.003, 0); g.box(0, c - 0.0125, m - 0.0275, w * 0.52, 0.002, 0.003, 0);
    shell(g, { x: x + 0.001, t: 0.009, seam: [[zr + 0.006, s + 0.004], [m - 0.09, s + 0.004], [m - 0.074, s + 0.012], [m - 0.05, s + 0.012]], bottom: [[zr + 0.006, y0 + 0.022], [m - 0.072, y0 + 0.022], [m - 0.056, y0 + 0.034]], top: [[zr + 0.024, y1 - 0.004], [m - 0.066, y1 - 0.004], [m - 0.05, y1 - 0.012]], light: [0, 2], holesTop: slits(zr + 0.03, m - 0.09, Math.max(2, Math.round(p.length / 0.045)), s + 0.0185, 0.01, 0.8) });
    armour(g, x + 0.0008, [[m - 0.04, c - 0.02], [m - 0.028, c - 0.02], [m - 0.01, c + 0.018], [m - 0.022, c + 0.018]], { t: 0.006, slot: 'accent', bevel: 0.0008 });
    g.use('grip', { pattern: 'ribs', size: 0.008, grain: 'z' }).plate([[zr + 0.002, y0 + 0.028], [zr + 0.008, y0 + 0.004], [m - 0.1, y0 + 0.004], [m - 0.084, y0 + 0.012], [m - 0.074, y0 + 0.028]], w * 0.74, { bevel: 0.006 });
    roof(g, zb + 0.026, m - 0.06, y1 - 0.009, y1 + 0.002, w * 0.6, w * 0.38); const t = y1 + 0.0014 + RAIL_H; rail(g, -0.04, zr + 0.02, t, 'metal'); mount({ id: 'optic', label: 'Top rail', kind: 'rail', pos: [0, t, 0], range: [-0.038, zr + 0.018] }); counter(g, { y: y1 - 0.003, z: zb + 0.032, tilt: 26 }, 8, 0.022, 0.014);
    techGrip(g, part, { y: y0 }); const zc = 0.114; g.use('frame').plate([[zc - 0.026, y0 + 0.004], [zc + 0.024, y0 + 0.004], [zc + 0.022, y0 - 0.008], [zc - 0.024, y0 - 0.011]], w * 0.72, { bevel: 0.003 }); mount({ id: 'cell', label: 'Magazine', kind: 'cell', pos: [0, y0 - 0.0085, zc], host: { w: w * 0.55, d: 0.038 } });
    if (p.stock < 2) techStock(g, zb, y1 - 0.004, 0.2, p.stock, 0.034); else g.use('shell2').plate([[zb - 0.01, y1 - 0.05], [zb + 0.003, y1 - 0.056], [zb + 0.003, y1 - 0.006], [zb - 0.01, y1 - 0.014]], w * 0.66, { bevel: 0.003 });
    anchor('muzzle_point', [0, c, m]); anchor('hand_l_grip', [0, y0 + 0.004, (zr + m - 0.09) / 2]); anchor('sight_eye', [0, t + 0.035, -0.13]);
  },
});

weapon({
  ...LONG, carry: ['back_socket'], id: 'gun_squad', label: 'Squad support gun', tags: 'modern sci-fi future machine gun lmg heavy gunner suppressive',
  params: [slider('barrel', 'Barrel length', 0.24, 0.46, 0.34, 'mm'), slider('width', 'Thickness', 0.056, 0.076, 0.064, 'mm'), choice('barrels', 'Barrels', ['One heavy', 'Twin', 'Three']), choice('handle', 'Carrying handle', ['Yes', 'No'])],
  slots: techSlots(),
  styles: {
    support: { label: 'Squad support gun', era: 'future', mats: LOOKS.desert, loadout: { cell: lit('cell_slab', 'desert', { length: 0.12, rake: 0, window: 1 }), under: { type: 'bipod', slide: 1 }, optic: lit('sight_smart', 'desert', { length: 0.12 }) } },
    twin: { label: 'Twin heavy pulse gun', era: 'future', params: { barrels: 1, width: 0.074, handle: 1 }, mats: LOOKS.navy, loadout: { cell: lit('cell_slab', 'navy', { length: 0.13, rake: 0 }), under: lit('grip_blade', 'navy', { length: 0.085 }), optic: lit('sight_smart', 'navy') } },
    warlord: { label: "Warlord's three-barrel gun", era: 'future', params: { barrels: 2, width: 0.076, barrel: 0.28 }, mats: LOOKS.elite, loadout: { cell: lit('cell_slab', 'elite', { length: 0.15, rake: 0.05 }), under: lit('grip_blade', 'elite', { length: 0.085 }) } },
  },
  build({ g, p, part, mount, anchor }) {
    const y0 = 0.036, y1 = 0.124, zb = -0.13, zr = 0.24, m = zr + p.barrel, w = p.width, x = w / 2, y = 0.088, s = 0.082;
    g.use('frame').plate([[zb, y1 - 0.056], [zb + 0.036, y0], [0.18, y0], [0.2, y0 + 0.012], [zr, y0 + 0.018], [zr, y1 - 0.012], [zr - 0.014, y1 - 0.004], [zb, y1 - 0.004]], w - 0.018, { bevel: 0.004 });
    shell(g, { x, t: 0.0095, lean: 12, seam: [[zb + 0.005, s - 0.006], [0.02, s - 0.006], [0.042, s + 0.01], [0.13, s + 0.01], [0.15, s - 0.006], [zr - 0.004, s - 0.006]], bottom: [[zb + 0.01, y1 - 0.054], [zb + 0.04, y0 + 0.003], [0.176, y0 + 0.003], [0.198, y0 + 0.015], [zr - 0.012, y0 + 0.021]], top: [[zb + 0.005, y1 - 0.022], [zb + 0.024, y1 - 0.007], [zr - 0.018, y1 - 0.007], [zr - 0.004, y1 - 0.02]], light: [1, 4], upper: 'shell', lower: 'shell' });
    armour(g, x + 0.0022, [[0.048, y0 + 0.012], [0.124, y0 + 0.012], [0.138, s - 0.006], [0.128, s + 0.002], [0.046, s + 0.002], [0.034, s - 0.008]], { t: 0.006, slot: 'shell2', lean: -12, pivot: s, holes: slits(0.054, 0.124, 3, s - 0.02, 0.018, 0.4, 0.5) }); armour(g, x + 0.0022, [[zb + 0.036, y0 + 0.02], [zb + 0.05, y0 + 0.02], [zb + 0.074, s - 0.013], [zb + 0.06, s - 0.013]], { t: 0.005, slot: 'accent', lean: -12, pivot: s, bevel: 0.0008 });
    // barrels inside a slotted jacket
    const B = p.barrels, at: [number, number][] = B === 0 ? [[0, 0]] : B === 1 ? [[0.0155, 0], [-0.0155, 0]] : [[0.0155, -0.009], [-0.0155, -0.009], [0, 0.0155]], r = B ? 0.0215 : 0.027, W = B ? Math.max(w * 0.92, 0.062) : w * 0.78, H = B === 2 ? 0.062 : 0.05, j = m - 0.075;
    g.use('frame').prism(octo(W - 0.014, H - 0.012, 0.009, y), zr - 0.01, j + 0.004, { bevel: 0.002 }); g.use('shell2').prism(octo(W, H, 0.012, y), zr - 0.004, zr + 0.03, { bevel: 0.003 }); g.prism(octo(W, H, 0.012, y), j - 0.018, j + 0.008, { bevel: 0.003 });
    armour(g, W / 2, [[zr + 0.024, y - H * 0.28], [j - 0.014, y - H * 0.28], [j - 0.014, y + H * 0.28], [zr + 0.024, y + H * 0.28]], { t: 0.006, holes: slits(zr + 0.036, j - 0.026, Math.max(3, Math.round(p.barrel / 0.05)), y, H * 0.3, 1.1, 0.6) }); lightLine(g, W / 2 - 0.0056, [[zr + 0.034, y], [j - 0.02, y]], 0.0045); g.use('shell').box(0, y + H / 2 - 0.003, (zr + j) / 2, W * 0.42, 0.008, j - zr - 0.01, 0.002); g.box(0, y - H / 2 + 0.003, (zr + j) / 2, W * 0.42, 0.008, j - zr - 0.01, 0.002);
    for (const [bx, by] of at) g.at({ x: bx, y: y + by }, () => { g.use('metal').prism(octo(r, r, r * 0.27), j - 0.01, m - 0.028, { bevel: 0.0012 }); g.use('shell2').prism(octo(r * 1.2, r * 1.2, r * 0.32), m - 0.032, m, { bevel: 0.0016, holes: [octo(r * 0.52, r * 0.52, r * 0.13)] }); g.use('dark').box(0, 0, m - 0.018, r * 0.6, r * 0.6, 0.002, 0); });
    if (B) g.use('metal').prism(octo(B === 2 ? 0.03 : 0.044, 0.01, 0.002, y), m - 0.05, m - 0.036, { bevel: 0.001 });
    roof(g, zb + 0.026, zr - 0.02, y1 - 0.009, y1 + 0.002, w * 0.6, w * 0.36); const up = p.handle === 0 ? 0.043 : 0, t = y1 + 0.0014 + RAIL_H + up; if (up) g.use('frame').plate([[-0.05, y1 - 0.004], [-0.026, y1 - 0.004], [0.0, y1 + up - 0.012], [0.128, y1 + up - 0.012], [0.166, y1 - 0.004], [0.192, y1 - 0.004], [0.146, y1 + up + 0.002], [-0.022, y1 + up + 0.002]], 0.022, { bevel: 0.003 });
    const a = up ? -0.018 : -0.05, b = up ? 0.142 : zr - 0.03; rail(g, a, b, t, 'metal'); mount({ id: 'optic', label: 'Top rail', kind: 'rail', pos: [0, t, 0], range: [a + 0.002, b - 0.002] }); counter(g, { y: y1 - 0.003, z: zb + 0.034, tilt: 26 }, 99, 0.026, 0.016);
    techGrip(g, part, { y: y0 }); const zc = 0.138; g.use('frame').plate([[zc - 0.046, y0 + 0.004], [zc + 0.044, y0 + 0.004], [zc + 0.04, y0 - 0.01], [zc - 0.042, y0 - 0.01]], w * 0.84, { bevel: 0.003 }); mount({ id: 'cell', label: 'Ammunition box', kind: 'cell', pos: [0, y0 - 0.0085, zc], host: { w: w * 0.72, d: 0.072 } });
    techStock(g, zb, y1 - 0.004, 0.2, 0, 0.036); const u = y - H / 2 - 0.0005; g.use('metal').box(0, u - 0.0015, zr + 0.075, 0.022, 0.009, 0.12, 0.0015); mount({ id: 'under', label: 'Under the barrel', kind: 'slot', pos: [0, u - 0.0062, 0], rot: [0, 0, 180], range: [zr + 0.018, zr + 0.132] });
    mount({ id: 'sling', label: 'Sling loops', kind: 'sling', pos: [x - 0.002, s - 0.014, zr - 0.03], host: { dx: 0, dy: 0, dz: zb + 0.05 - zr + 0.03 } }); anchor('muzzle_point', [0, y, m]); anchor('hand_l_grip', [0, u - 0.012, zr + 0.06]); anchor('sight_eye', [0, t + 0.035, -0.13]);
  },
});

weapon({
  ...LONG, carry: ['back_socket'], id: 'launcher_missile', label: 'Smart missile launcher', tags: 'modern sci-fi future rocket guided homing anti-tank heavy shoulder',
  params: [slider('length', 'Length', 0.46, 0.8, 0.6, 'mm'), slider('size', 'Size', 0.088, 0.12, 0.104, 'mm'), choice('tubes', 'Tubes', ['Four', 'One heavy']), choice('loaded', 'Missiles', ['Loaded', 'Empty'])],
  slots: techSlots(),
  styles: {
    quad: { label: 'Quad missile launcher', era: 'future', mats: LOOKS.militia, loadout: { optic: lit('sight_smart', 'militia') } },
    single: { label: 'Heavy anti-armour launcher', era: 'future', params: { tubes: 1, length: 0.74 }, mats: LOOKS.navy, loadout: { optic: lit('sight_smart', 'navy', { length: 0.18 }) } },
    micro: { label: "Raider's micro-missile pack", era: 'future', params: { length: 0.48, size: 0.092 }, mats: LOOKS.toxin, loadout: { optic: lit('sight_frame', 'toxin', { size: 1.25 }) } },
  },
  build({ g, p, part, mount, anchor }) {
    const S = p.size, y0 = 0.05, c = y0 + S / 2, y1 = y0 + S, z0 = -0.42 * p.length, z1 = z0 + p.length, x = S / 2 + 0.004, one = p.tubes === 1, h = S * 0.235, r = one ? S * 0.33 : S * 0.155, tubes: [number, number][] = one ? [[0, 0]] : [[h, h], [-h, h], [h, -h], [-h, -h]];
    g.use('frame').prism(octo(S - 0.012, S - 0.008, S * 0.2, c), z0 + 0.02, z1 - 0.05, { bevel: 0.003 });
    // front block with the tubes, and one just like it at the back
    const holes = tubes.map(([a, b]) => octo(r * 2, r * 2, r * 0.6).map(([u, v]) => [u + a, v + b + c] as P2)); g.use('shell').prism(octo(S + 0.008, S + 0.008, S * 0.24, c), z1 - 0.07, z1, { bevel: 0.005, holes }); g.use('dark').prism(octo(S * 0.9, S * 0.9, S * 0.25, c), z1 - 0.055 - 0.002, z1 - 0.055 + 0.002, { bevel: 0 });
    for (const [a, b] of tubes) g.at({ x: a, y: c + b }, () => { if (p.loaded === 0) { g.use('metal').lathe([[0, z1 - 0.056], [r * 0.8, z1 - 0.056], [r * 0.8, z1 - 0.034], [r * 0.62, z1 - 0.022], [0, z1 - 0.022]], { seg: 8 }); g.use('accent').lathe([[0, z1 - 0.023], [r * 0.6, z1 - 0.023], [r * 0.34, z1 - 0.006], [0, z1 - 0.002]], { seg: 8 }); } else g.use('glow').box(0, 0, z1 - 0.0525, r * 0.7, r * 0.12, 0.003, 0); });
    g.use('shell2').prism(octo(S + 0.004, S + 0.004, S * 0.23, c), z0, z0 + 0.05, { bevel: 0.005, holes }); g.use('dark').prism(octo(S * 0.9, S * 0.9, S * 0.25, c), z0 + 0.03 - 0.002, z0 + 0.03 + 0.002, { bevel: 0 });
    // sides
    const a = z0 + 0.054, b = z1 - 0.074, q = S * 0.27; shell(g, { x, t: 0.009, lean: 0, gap: 0.006, seam: [[a, c - 0.008], [-0.03, c - 0.008], [-0.01, c + 0.008], [b, c + 0.008]], bottom: [[a, c - q], [b - 0.02, c - q], [b, c - q + 0.016]], top: [[a, c + q - 0.012], [a + 0.016, c + q], [b, c + q]], light: [2, 3], holesTop: slits(b - 0.1, b - 0.014, 4, c + (0.011 + q) / 2, (q - 0.011) * 0.5, 0.9), holesBottom: slits(a + 0.014, a + 0.08, 3, c - (0.011 + q) / 2, (q - 0.011) * 0.5, 0.9) });
    armour(g, x + 0.002, [[0.02, c - q + 0.006], [0.036, c - q + 0.006], [0.052, c + 0.001], [0.036, c + 0.001]], { t: 0.005, slot: 'accent', bevel: 0.0008 }); for (const k of [1, -1]) g.use('shell').plate([[a, c + k * (S / 2 - 0.006)], [b, c + k * (S / 2 - 0.006)], [b - 0.014, c + k * (S / 2 + 0.003)], [a + 0.014, c + k * (S / 2 + 0.003)]], S * 0.5, { bevel: 0.003 });
    // underneath: trigger group, shoulder pad and front grip
    g.use('frame').plate([[-0.056, 0.036], [0.11, 0.036], [0.128, y0 + 0.006], [-0.074, y0 + 0.006]], 0.038, { bevel: 0.004 }); techGrip(g, part, { y: 0.0365 }); g.use('grip', { pattern: 'ribs', size: 0.008, grain: 'z' }).plate([[z0 + 0.06, y0 + 0.004], [z0 + 0.07, y0 - 0.014], [-0.1, y0 - 0.014], [-0.088, y0 + 0.004]], S * 0.56, { bevel: 0.006 });
    const F = Math.min(0.21, z1 - 0.085); g.use('shell2').plate([[F - 0.034, y0 + 0.004], [F + 0.032, y0 + 0.004], [F + 0.02, y0 - 0.014], [F + 0.002, y0 - 0.088], [F - 0.022, y0 - 0.086], [F - 0.018, y0 - 0.02]], 0.032, { bevel: 0.007 }); g.use('grip', { pattern: 'stipple', size: 0.0016 }).both(() => g.at({ x: 0.0152 }, () => g.plate([[F - 0.012, y0 - 0.02], [F + 0.012, y0 - 0.02], [F - 0.002, y0 - 0.078], [F - 0.017, y0 - 0.076]], 0.004, { bevel: 0.001 })));
    // targeting screen on an arm on the left, turned to the shooter
    g.use('frame').box(x + 0.012, c + S * 0.3, 0.03, 0.036, 0.012, 0.03, 0.002); counter(g, { x: x + 0.032, y: c + S * 0.18, z: 0.018, tilt: 4 }, one ? 1 : 4, 0.044, 0.036);
    const t = y1 + 0.003 + RAIL_H; rail(g, -0.07, 0.11, t, 'metal'); mount({ id: 'optic', label: 'Top rail', kind: 'rail', pos: [0, t, 0], range: [-0.068, 0.108] }); mount({ id: 'sling', label: 'Sling loops', kind: 'sling', pos: [x, c - 0.02, b - 0.03], host: { dx: 0, dy: 0, dz: a - b + 0.06 } });
    anchor('muzzle_point', [0, c, z1]); anchor('hand_l_grip', [0, y0 - 0.05, F - 0.004]); anchor('sight_eye', [0, t + 0.035, -0.13]);
  },
});

weapon({
  ...LONG, carry: ['back_socket'], id: 'cannon_fusion', label: 'Fusion cannon', tags: 'modern sci-fi future plasma heavy boss gravity singularity arc',
  params: [slider('body', 'Body length', 0.32, 0.46, 0.38, 'mm'), slider('size', 'Size', 0.085, 0.125, 0.104, 'mm'), slider('jaws', 'Jaws', 2, 5, 3, undefined, 1), slider('open', 'Opening', 0, 1, 0.45, 'x'), slider('jaw', 'Jaw length', 0.1, 0.24, 0.17, 'mm')],
  slots: { ...techSlots(), core: { label: 'Core', mat: mat('glow', '#ff7a1f') } },
  styles: {
    fusion: { label: 'Fusion cannon', era: 'future', mats: { ...LOOKS.elite, core: LOOKS.elite.glow }, loadout: { optic: lit('sight_frame', 'elite', { size: 1.2 }) } },
    gravity: { label: 'Gravity projector', era: 'future', params: { jaws: 4, open: 0.8, jaw: 0.14 }, mats: { ...LOOKS.corporate, glow: mat('glow', '#8a6bff'), core: mat('glow', '#8a6bff') }, loadout: { optic: { type: 'sight_smart', mats: { glow: mat('glow', '#8a6bff') } } } },
    lance: { label: 'Siege plasma lance', era: 'future', params: { jaws: 2, open: 0.1, jaw: 0.24, body: 0.42, size: 0.095 }, mats: { ...LOOKS.navy, core: LOOKS.navy.glow }, loadout: { optic: lit('sight_smart', 'navy', { length: 0.16 }) } },
  },
  build({ g, p, part, mount, anchor }) {
    const S = p.size, y0 = 0.044, c = y0 + S / 2, y1 = y0 + S, z0 = -0.17, z1 = z0 + p.body, m = z1 + p.jaw, x = S / 2 + 0.003, n = Math.round(p.jaws), w0 = 0.075, w1 = Math.min(0.165, z1 - 0.045);
    // rear housing, window with the core behind bars, front housing
    g.use('frame').prism(octo(S - 0.006, S - 0.002, S * 0.24, c), z0 + 0.012, w0, { bevel: 0.004 }); g.prism(octo(S - 0.006, S - 0.002, S * 0.24, c), w1, z1, { bevel: 0.004 }); g.use('core').prism(octo(S * 0.62, S * 0.62, S * 0.18, c), w0 - 0.004, w1 + 0.004, { bevel: 0 }); g.use('shell2').prism(octo(S * 0.9, S * 0.86, S * 0.22, c), z0, z0 + 0.02, { bevel: 0.006 });
    g.use('metal').both(() => { for (let i = 0; i < 4; i++) { const z = w0 + (w1 - w0) * (i + 0.5) / 4; g.at({ x: S * 0.4, y: c }, () => g.plate([[z - 0.012, -S * 0.4], [z - 0.006, -S * 0.4], [z + 0.012, S * 0.4], [z + 0.006, S * 0.4]], 0.007, { bevel: 0.0012 })); } }); g.box(0, y1 - 0.008, (w0 + w1) / 2, S * 0.6, 0.014, w1 - w0 + 0.03, 0.003); g.box(0, y0 + 0.008, (w0 + w1) / 2, S * 0.6, 0.014, w1 - w0 + 0.03, 0.003);
    shell(g, { x, t: 0.0095, lean: 0, gap: 0.006, seam: [[z0 + 0.024, c - 0.006], [-0.04, c - 0.006], [-0.024, c + 0.008], [w0 - 0.004, c + 0.008]], bottom: [[z0 + 0.034, c - S * 0.27], [w0 - 0.026, c - S * 0.27]], top: [[z0 + 0.024, c + S * 0.14], [z0 + 0.046, c + S * 0.27], [w0 + 0.012, c + S * 0.27]], light: [0, 3] });
    armour(g, x, [[w1 - 0.016, c - S * 0.27], [z1 - 0.018, c - S * 0.27], [z1 - 0.002, c - S * 0.06], [z1 - 0.002, c + S * 0.18], [z1 - 0.014, c + S * 0.27], [w1 + 0.02, c + S * 0.27]], { t: 0.0095, slot: 'shell' }); armour(g, x + 0.002, [[w1 + 0.006, c - S * 0.2], [w1 + 0.018, c - S * 0.2], [w1 + 0.034, c + S * 0.2], [w1 + 0.022, c + S * 0.2]], { t: 0.005, slot: 'accent', bevel: 0.0008 });
    for (const k of [1, -1]) g.use('shell2').plate([[z0 + 0.03, c + k * (S / 2 - 0.008)], [z1 - 0.012, c + k * (S / 2 - 0.008)], [z1 - 0.03, c + k * (S / 2 + 0.003)], [z0 + 0.05, c + k * (S / 2 + 0.003)]], S * 0.42, { bevel: 0.003 });
    // jaws around the emitter; each one is a bent plate with a lit inner edge
    g.use('metal').prism(octo(S * 0.5, S * 0.5, S * 0.14, c), z1 - 0.004, z1 + p.jaw * 0.24, { bevel: 0.003 }); g.use('core').prism(octo(S * 0.32, S * 0.32, S * 0.09, c), z1 + p.jaw * 0.2, z1 + p.jaw * 0.3, { bevel: 0.002 });
    const R = S * 0.29, o = p.open * S * 0.3, J = p.jaw; for (let i = 0; i < n; i++) g.at({ y: c, rz: 360 / n * i }, () => { g.use('shell').plate([[z1 - 0.012, R - 0.012], [z1 + J * 0.3, R + o * 0.5], [z1 + J * 0.68, R + o * 0.6 - 0.004], [m, R * 0.42 + o * 0.7], [m + 0.003, R * 0.42 + o * 0.7 + 0.008], [z1 + J * 0.72, R + o + 0.012], [z1 + J * 0.3, R + o + 0.018], [z1 - 0.012, R + 0.014]], 0.03, { bevel: 0.0055 }); g.use('glow').plate([[z1 + J * 0.3, R + o * 0.5 - 0.0022], [z1 + J * 0.68, R + o * 0.6 - 0.0062], [m - 0.012, R * 0.42 + o * 0.7 + 0.001], [m - 0.012, R * 0.42 + o * 0.7 + 0.006], [z1 + J * 0.68, R + o * 0.6 + 0.002], [z1 + J * 0.3, R + o * 0.5 + 0.004]], 0.008, { bevel: 0 }); g.use('frame').plate([[z1 + J * 0.08, R + 0.006], [z1 + J * 0.34, R + o * 0.8 + 0.012], [z1 + J * 0.6, R + o + 0.01], [z1 + J * 0.56, R + o + 0.0185], [z1 + J * 0.32, R + o + 0.0215], [z1 + J * 0.05, R + 0.017]], 0.014, { bevel: 0.002 }); });
    g.use('frame').plate([[-0.056, 0.036], [0.11, 0.036], [0.128, y0 + 0.008], [-0.074, y0 + 0.008]], 0.038, { bevel: 0.004 }); techGrip(g, part, { y: 0.0365 }); const F = Math.min(0.21, z1 - 0.036);
    g.use('shell2').plate([[F - 0.034, y0 + 0.006], [F + 0.032, y0 + 0.006], [F + 0.02, y0 - 0.014], [F + 0.002, y0 - 0.088], [F - 0.022, y0 - 0.086], [F - 0.018, y0 - 0.02]], 0.032, { bevel: 0.007 }); g.use('grip', { pattern: 'stipple', size: 0.0016 }).both(() => g.at({ x: 0.0152 }, () => g.plate([[F - 0.012, y0 - 0.02], [F + 0.012, y0 - 0.02], [F - 0.002, y0 - 0.078], [F - 0.017, y0 - 0.076]], 0.004, { bevel: 0.001 })));
    const t = y1 + 0.003 + RAIL_H; rail(g, -0.09, 0.06, t, 'metal'); mount({ id: 'optic', label: 'Top rail', kind: 'rail', pos: [0, t, 0], range: [-0.088, 0.058] }); counter(g, { y: y1 - 0.002, z: z0 + 0.044, tilt: 22 }, 75, 0.028, 0.018); mount({ id: 'sling', label: 'Sling loops', kind: 'sling', pos: [x, c - 0.02, z1 - 0.03], host: { dx: 0, dy: 0, dz: z0 - z1 + 0.08 } });
    anchor('muzzle_point', [0, c, m]); anchor('hand_l_grip', [0, y0 - 0.05, F - 0.004]); anchor('sight_eye', [0, t + 0.035, -0.13]);
  },
});
