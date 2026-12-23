/** Near-future guns you carry in one or two hands: layered armour, square barrels, light in the seams. Built from techkit. */
import { rail, RAIL_H } from '../gunkit';
import { mat } from '../materials';
import type { P2 } from '../mesh';
import { choice, slider, weapon } from '../registry';
import type { MatInst } from '../types';
import { armour, counter, lightLine, octo, roof, shell, slits, techGrip, techStock } from '../techkit';

export const LONG = { family: 'Long guns', hold: 'gun', socket: 'hand_r_socket', carry: ['back_socket', 'back_l_socket'] as ('back_socket' | 'back_l_socket')[] } as const;
const SIDE = { family: 'Handguns', hold: 'pistol', socket: 'hand_r_socket', carry: ['hip_r_socket', 'hip_l_socket'] as ('hip_r_socket' | 'hip_l_socket')[] } as const;

/** the seven surfaces every near-future gun has */
export const techSlots = (o: Record<string, MatInst> = {}) => ({
  shell: { label: 'Armour', mat: o.shell ?? mat('ceramic', '#54595e') }, shell2: { label: 'Second armour', mat: o.shell2 ?? mat('polymer', '#2b2e32') }, frame: { label: 'Frame', mat: mat('anodised', '#1a1c1f', 0.18) },
  metal: { label: 'Metal parts', mat: mat('anodised', '#33363a', 0.25) }, grip: { label: 'Grip', mat: mat('rubber', '#151617') }, accent: { label: 'Accent', mat: o.accent ?? mat('ceramic', '#e0621c') }, glow: { label: 'Light', mat: o.glow ?? mat('glow', '#ff7a1f') },
});
/** a colour scheme: armour, second armour, accent, light */
const scheme = (shell: MatInst, shell2: MatInst, accent: string, glow: string) => ({ shell, shell2, accent: mat('ceramic', accent), glow: mat('glow', glow) });
export const LOOKS = {
  corporate: scheme(mat('ceramic', '#c9ccca'), mat('polymer', '#2b2e32'), '#e0621c', '#ff7a1f'),
  covert: scheme(mat('polymer', '#26292d'), mat('carbon', '#1b1c1e'), '#7d1a1a', '#ff2d2d'),
  militia: scheme(mat('ceramic', '#5b6050'), mat('polymer', '#2f322b'), '#d8a51d', '#ffd36b'),
  desert: scheme(mat('ceramic', '#9b8767'), mat('polymer', '#3a352c'), '#2a2d30', '#8fe6ff'),
  street: scheme(mat('ceramic', '#e0b413'), mat('polymer', '#22232a'), '#d3266f', '#ff2f8f'),
  navy: scheme(mat('ceramic', '#3a4957'), mat('polymer', '#22272d'), '#cfd4d6', '#46c8ff'),
  elite: scheme(mat('ceramic', '#1c1e22'), mat('ceramic', '#7a1f22'), '#c49a4a', '#ff4a2a'),
  toxin: scheme(mat('ceramic', '#41464a'), mat('polymer', '#23262a'), '#8dc21f', '#a4ff3d'),
};
/** the same light colour for attachments */
export const lit = (type: string, look: keyof typeof LOOKS, params: Record<string, number> = {}, more: object = {}) => ({ type, params, mats: { glow: LOOKS[look].glow }, ...more });

weapon({
  ...SIDE, id: 'pistol_tactical', label: 'Tactical energy pistol', tags: 'modern sci-fi future cyberpunk smart sidearm agent corporate',
  params: [slider('length', 'Slide length', 0.17, 0.27, 0.205, 'mm'), slider('height', 'Slide height', 0.034, 0.05, 0.04, 'mm'), slider('width', 'Thickness', 0.032, 0.046, 0.036, 'mm'), choice('nose', 'Front', ['Slanted', 'Compensator', 'Forked']), choice('guard', 'Guard', ['Standard', 'Full hand guard'])],
  slots: techSlots(),
  styles: {
    service: { label: 'Corporate service pistol', era: 'future', mats: LOOKS.corporate },
    enforcer: { label: "Enforcer's hand cannon", era: 'future', params: { length: 0.255, height: 0.05, width: 0.044, nose: 1, guard: 1 }, mats: LOOKS.elite, loadout: { optic: lit('sight_frame', 'elite') } },
    street: { label: 'Neon street pistol', era: 'future', params: { nose: 2, length: 0.215, height: 0.043 }, mats: LOOKS.street, loadout: { optic: lit('sight_frame', 'street') } },
    covert: { label: 'Silent agent pistol', era: 'future', params: { length: 0.18 }, mats: LOOKS.covert, loadout: { emitter: lit('emitter_block', 'covert', { length: 0.12 }) } },
  },
  build({ g, p, part, mount, anchor }) {
    const y0 = 0.035, ym = y0 + 0.013, y1 = ym + p.height, z0 = -0.058, z1 = z0 + p.length, y = ym + p.height * 0.52, x = p.width / 2, m = p.nose === 1 ? z1 + 0.034 : z1;
    // frame below, with a dust cover that ends in a slanted nose
    g.use('frame').plate([[-0.05, y0], [z1 - 0.045, y0], [z1 - 0.03, y0 + 0.009], [z1 - 0.012, ym + 0.004], [-0.056, ym + 0.004]], p.width * 0.78, { bevel: 0.003 });
    armour(g, x * 0.96, [[0.03, y0 + 0.002], [z1 - 0.054, y0 + 0.002], [z1 - 0.036, ym - 0.0015], [0.018, ym - 0.0015]], { t: 0.006, slot: 'shell2' });
    // slide: dark core, two leaning plates per side, a flat roof
    const nose: P2[] = p.nose === 0 ? [[z1 - 0.014, ym], [z1, y + 0.002], [z1 - 0.003, y1 - 0.003]] : p.nose === 2 ? [[z1, ym], [z1 + 0.002, y - 0.006], [z1 - 0.03, y - 0.0045], [z1 - 0.03, y + 0.0045], [z1 + 0.002, y + 0.006], [z1 - 0.004, y1 - 0.003]] : [[z1, ym], [z1, y1 - 0.003]];
    g.use('frame').plate([[z0 + 0.004, ym], ...nose, [z0 + 0.012, y1 - 0.003], [z0, y1 - 0.014]], p.width * 0.62, { bevel: 0.0014 });
    const a = z1 - 0.062, s = y - 0.004, f = z1 - (p.nose === 2 ? 0.026 : 0.012);
    shell(g, { x, t: 0.0066, lean: 9, seam: [[z0 + 0.003, s - 0.004], [a - 0.05, s - 0.004], [a - 0.036, s + 0.004], [f, s + 0.004]], bottom: [[z0 + 0.007, ym + 0.001], [f - 0.008, ym + 0.001]], top: [[z0 + 0.012, y1 - 0.004], [f + 0.004, y1 - 0.004]], light: [1, 3], upper: 'shell', lower: 'shell', holesTop: slits(a + 0.004, f - 0.004, 4, s + 0.0125 + (p.height - 0.04) * 0.2, 0.0055) });
    armour(g, x + 0.0006, [[z0 + 0.012, ym + 0.003], [z0 + 0.028, ym + 0.003], [z0 + 0.034, s - 0.009], [z0 + 0.018, s - 0.009]], { t: 0.004, slot: 'accent', lean: -9, pivot: s, bevel: 0.0006 });
    roof(g, z0 + 0.014, z1 - 0.012, y1 - 0.006, y1 + 0.002, p.width * 0.62, p.width * 0.4);
    g.use('grip', { pattern: 'ribs', size: 0.0035, grain: 'y' }).plate([[z0 - 0.003, ym + 0.002], [z0 + 0.008, ym + 0.002], [z0 + 0.014, y1 - 0.005], [z0 + 0.004, y1 - 0.012]], p.width * 0.7, { bevel: 0.0016 });
    if (p.nose === 1) { // compensator block with openings along the top
      const w = p.width, H = p.height + 0.012, c = (y0 + 0.004 + y1) / 2; g.use('shell2').prism(octo(w, H, 0.007, c), z1 - 0.002, m, { bevel: 0.002, holes: [octo(0.013, 0.013, 0.003, y)] }); g.use('metal').prism(octo(0.0136, 0.0136, 0.003, y), z1 - 0.01, m - 0.012); armour(g, w / 2 + 0.0016, [[z1 + 0.004, c - 0.012], [m - 0.01, c - 0.012], [m - 0.004, c + 0.011], [z1 + 0.01, c + 0.011]], { t: 0.004, holes: slits(z1 + 0.0095, m - 0.0095, 2, c, 0.012) }); lightLine(g, w / 2 + 0.0004, [[z1 + 0.012, c], [m - 0.008, c]], 0.012);
    }
    g.use('metal').prism(octo(0.015, 0.014, 0.0035, y), z1 - 0.045, z1 + (p.nose === 1 ? -0.004 : p.nose === 2 ? -0.018 : 0.001), { bevel: 0.0008 }); if (p.nose === 2) g.use('glow').box(0, y, z1 - 0.018, 0.009, 0.0062, 0.004, 0);
    counter(g, { y: y1 - 0.0005, z: z0 + 0.02, tilt: 28 }, 24, 0.016, 0.01); g.use('metal').plate([[z1 - 0.024, y1], [z1 - 0.012, y1], [z1 - 0.014, y1 + 0.0062], [z1 - 0.018, y1 + 0.0062]], 0.0034, { bevel: 0.0005 });
    techGrip(g, part, { y: y0 + 0.001, w: Math.min(0.033, p.width * 0.86), loop: p.guard === 1, front: 0.08, rake: 0.26, len: 0.1 });
    mount({ id: 'optic', label: 'On the slide', kind: 'rail', pos: [0, y1 + 0.0068, 0], range: [z0 + 0.034, z1 - 0.03] }); rail(g, z0 + 0.036, z0 + 0.09, y1 + 0.0068, 'metal');
    mount({ id: 'emitter', label: 'Muzzle', kind: 'emitter', pos: [0, y, m], host: { r: 0.0075 } }); anchor('muzzle_point', [0, y, m]); anchor('hand_l_grip', [0.02, 0, 0.012]); anchor('sight_eye', [0, y1 + 0.02, -0.35]);
  },
});

weapon({
  ...LONG, id: 'smg_tactical', label: 'Compact assault weapon', tags: 'modern sci-fi future cyberpunk smg pdw submachine gun security',
  params: [slider('length', 'Body length', 0.24, 0.36, 0.29, 'mm'), slider('height', 'Body height', 0.056, 0.082, 0.068, 'mm'), choice('stock', 'Stock', ['Skeleton', 'Wedge', 'None']), slider('stockLen', 'Stock length', 0.14, 0.22, 0.17, 'mm')],
  slots: techSlots(),
  styles: {
    security: { label: 'Corporate security SMG', era: 'future', mats: LOOKS.corporate, loadout: { cell: lit('cell_slab', 'corporate', { length: 0.13 }), optic: lit('sight_frame', 'corporate'), emitter: lit('emitter_shroud', 'corporate') } },
    gang: { label: 'Neon street SMG', era: 'future', params: { stock: 2, length: 0.3, height: 0.074 }, mats: LOOKS.street, loadout: { cell: lit('cell_slab', 'street', { length: 0.17 }), emitter: lit('emitter_split', 'street'), optic: lit('sight_frame', 'street') } },
    covert: { label: 'Silent agent SMG', era: 'future', params: { length: 0.31, height: 0.06 }, mats: LOOKS.covert, loadout: { cell: lit('cell_slab', 'covert', { length: 0.12 }), emitter: lit('emitter_block', 'covert'), optic: lit('sight_smart', 'covert', { length: 0.09 }) } },
  },
  build({ g, p, part, mount, anchor }) {
    const y0 = 0.036, y1 = y0 + p.height, z0 = -0.095, z1 = z0 + p.length, y = y0 + p.height * 0.62, s = y - 0.006;
    g.use('frame').plate([[z0, y1 - 0.054], [z0 + 0.03, y0], [z1 - 0.05, y0], [z1 - 0.01, y0 + 0.022], [z1, y - 0.012], [z1, y1 - 0.012], [z1 - 0.016, y1 - 0.003], [z0, y1 - 0.003]], 0.036, { bevel: 0.003 });
    shell(g, { x: 0.0262, seam: [[z0 + 0.005, s], [0.02, s], [0.044, s - 0.018], [z1 - 0.06, s - 0.018], [z1 - 0.042, s - 0.004], [z1 - 0.004, s - 0.004]], bottom: [[z0 + 0.012, y1 - 0.052], [z0 + 0.036, y0 + 0.003], [z1 - 0.053, y0 + 0.003], [z1 - 0.014, Math.min(y0 + 0.024, s - 0.012)]], top: [[z0 + 0.005, y1 - 0.007], [z1 - 0.018, y1 - 0.007], [z1 - 0.004, y1 - 0.014]], light: [1, 4], holesTop: [...slits(z1 - 0.086, z1 - 0.02, 4, (s + y1 - 0.009) / 2, (y1 - 0.009 - s) * 0.5)] });
    armour(g, 0.0285, [[0.046, s - 0.01], [0.1, s - 0.01], [0.112, s + 0.004], [0.034, s + 0.004]], { t: 0.005, slot: 'accent', lean: 11, pivot: s, bevel: 0.0008, holes: [[[0.052, s - 0.0062], [0.094, s - 0.0062], [0.099, s], [0.0455, s]]] });
    // the front drops into a wedge that keeps the other hand behind the muzzle
    g.use('shell2').plate([[z1 - 0.088, y0 + 0.006], [z1 - 0.044, y0 + 0.004], [z1 - 0.012, y0 + 0.024], [z1 - 0.022, y0 - 0.026], [z1 - 0.036, y0 - 0.03], [z1 - 0.05, y0 - 0.004]], 0.03, { bevel: 0.004 });
    roof(g, z0 + 0.006, z1 - 0.018, y1 - 0.008, y1 + 0.003, 0.03, 0.021); const t = y1 + 0.0024 + RAIL_H; rail(g, z0 + 0.034, z1 - 0.04, t, 'metal'); mount({ id: 'optic', label: 'Top rail', kind: 'rail', pos: [0, t, 0], range: [z0 + 0.036, z1 - 0.042] });
    counter(g, { y: y1 - 0.002, z: z0 + 0.012, tilt: 24 }, 42, 0.021, 0.0135);
    g.use('metal').prism(octo(0.027, 0.027, 0.006, y), z1 - 0.012, z1 + 0.016, { bevel: 0.0016, holes: [octo(0.011, 0.011, 0.0026, y)] }); g.use('dark').box(0, y, z1 + 0.004, 0.012, 0.012, 0.002, 0);
    techGrip(g, part, { y: y0, front: 0.082 }); const zc = 0.114; g.use('frame').plate([[zc - 0.026, y0 + 0.004], [zc + 0.026, y0 + 0.004], [zc + 0.022, y0 - 0.014], [zc - 0.024, y0 - 0.014]], 0.034, { bevel: 0.003 }); mount({ id: 'cell', label: 'Magazine', kind: 'cell', pos: [0, y0 - 0.0135, zc], host: { w: 0.025, d: 0.038 } });
    if (p.stock < 2) techStock(g, z0, y1 - 0.004, p.stockLen, p.stock ? 0 : 1); else g.use('shell2').plate([[z0 - 0.009, y1 - 0.05], [z0 + 0.003, y1 - 0.055], [z0 + 0.003, y1 - 0.006], [z0 - 0.009, y1 - 0.012]], 0.034, { bevel: 0.003 });
    mount({ id: 'emitter', label: 'Muzzle', kind: 'emitter', pos: [0, y, z1 + 0.016], host: { r: 0.0115 } }); anchor('muzzle_point', [0, y, z1 + 0.016]); anchor('hand_l_grip', [0, y0 - 0.012, z1 - 0.052]); anchor('sight_eye', [0, t + 0.035, -0.13]);
  },
});

weapon({
  ...LONG, id: 'rifle_advanced', label: 'Advanced assault rifle', tags: 'modern sci-fi future space marine soldier trooper military',
  params: [slider('fore', 'Handguard', 0.14, 0.34, 0.22, 'mm'), slider('height', 'Body height', 0.056, 0.076, 0.064, 'mm'), choice('guard', 'Handguard shape', ['Armoured', 'Open frame']), choice('stock', 'Stock', ['Wedge', 'Skeleton', 'Separate']), slider('stockLen', 'Stock length', 0.17, 0.25, 0.205, 'mm')],
  slots: techSlots(),
  styles: {
    marine: { label: "Orbital marine's rifle", era: 'future', mats: LOOKS.militia, loadout: { cell: lit('cell_slab', 'militia', { length: 0.13 }), optic: lit('sight_smart', 'militia'), emitter: lit('emitter_shroud', 'militia'), under: lit('grip_blade', 'militia') } },
    corporate: { label: 'Corporate assault rifle', era: 'future', params: { fore: 0.19, stock: 1 }, mats: LOOKS.corporate, loadout: { cell: lit('cell_slab', 'corporate', { length: 0.11 }), optic: lit('sight_frame', 'corporate'), emitter: lit('emitter_split', 'corporate') } },
    recon: { label: 'Recon marksman rifle', era: 'future', params: { fore: 0.32, guard: 1, stock: 1, stockLen: 0.23 }, mats: LOOKS.desert, loadout: { cell: lit('cell_slab', 'desert', { length: 0.09 }), optic: lit('sight_smart', 'desert', { length: 0.2 }), emitter: lit('emitter_shroud', 'desert', { length: 0.075 }), under: { type: 'bipod', slide: 1 } } },
    elite: { label: 'Elite guard rifle', era: 'future', params: { fore: 0.24, height: 0.072, guard: 1 }, mats: LOOKS.elite, loadout: { cell: lit('cell_slab', 'elite', { length: 0.14 }), optic: lit('sight_smart', 'elite', { length: 0.11 }), emitter: lit('emitter_split', 'elite'), under: lit('grip_blade', 'elite') } },
  },
  build({ g, p, part, mount, anchor }) {
    const y0 = 0.036, y1 = y0 + p.height, zb = -0.11, zr = 0.17, zf = zr + p.fore, y = y0 + p.height * 0.6, s = y - 0.004, open = p.guard === 1;
    g.use('frame').plate([[zb, y1 - 0.054], [zb + 0.024, y0], [0.142, y0], [0.166, y0 + 0.016], [zr + 0.012, y0 + 0.018], [zr + 0.012, y1 - 0.004], [zb, y1 - 0.004]], 0.036, { bevel: 0.003 });
    // receiver
    shell(g, { x: 0.026, seam: [[zb + 0.005, s - 0.01], [0.05, s - 0.01], [0.07, s + 0.002], [zr - 0.006, s + 0.002]], bottom: [[zb + 0.01, y1 - 0.052], [zb + 0.03, y0 + 0.003], [0.138, y0 + 0.003], [zr - 0.022, y0 + 0.016]], top: [[zb + 0.005, y1 - 0.02], [zb + 0.026, y1 - 0.007], [zr + 0.012, y1 - 0.007]], light: [0, 1], holesTop: [] });
    armour(g, 0.0282, [[0.078, s + 0.006], [0.15, s + 0.006], [0.158, s + 0.0155], [0.09, s + 0.0155]], { t: 0.005, slot: 'frame', lean: 11, pivot: s, bevel: 0.0008 }); armour(g, 0.0284, [[0.078, y0 + 0.007], [0.092, y0 + 0.007], [0.106, s - 0.008], [0.092, s - 0.008]], { t: 0.005, slot: 'accent', lean: -11, pivot: s, bevel: 0.0006 });
    armour(g, 0.0275, [[zb + 0.034, y0 + 0.01], [0.02, y0 + 0.01], [0.03, s - 0.017], [zb + 0.026, s - 0.017]], { t: 0.004, slot: 'frame', lean: -11, pivot: s, bevel: 0.0008 });
    // handguard: plates over a lit barrel block, or two open beams
    if (!open) {
      g.use('frame').plate([[zr - 0.01, y0 + 0.018], [zf - 0.03, y0 + 0.02], [zf, y - 0.014], [zf, y1 - 0.014], [zf - 0.018, y1 - 0.004], [zr - 0.01, y1 - 0.004]], 0.034, { bevel: 0.003 });
      shell(g, { x: 0.0255, seam: [[zr + 0.004, s + 0.002], [zf - 0.06, s + 0.002], [zf - 0.046, s - 0.006], [zf - 0.006, s - 0.006]], bottom: [[zr - 0.012, y0 + 0.018], [zf - 0.038, y0 + 0.02], [zf - 0.012, s - 0.018]], top: [[zr + 0.022, y1 - 0.007], [zf - 0.03, y1 - 0.007], [zf - 0.006, y1 - 0.016]], light: [0, 3], holesTop: slits(zr + 0.03, zf - 0.046, Math.round(p.fore / 0.035), s + 0.0125, 0.0085) });
    } else {
      g.use('metal').prism(octo(0.019, 0.019, 0.005, y), zr, zf + 0.004, { bevel: 0.0012 }); lightLine(g, 0.0102, [[zr + 0.02, y], [zf - 0.012, y]], 0.0035); const n = Math.max(2, Math.round(p.fore / 0.075)), at = (i: number) => zr + 0.012 + (zf - zr - 0.012) * i / n;
      const holes = Array.from({ length: n }, (_, i): P2[] => { const a = at(i) + 0.008, b = at(i + 1) - (i === n - 1 ? 0.02 : 0.009), lo = y - 0.0115, hi = y + 0.0105; return [[a - 0.004, lo], [b - 0.01, lo], [b + 0.002, hi], [a + 0.008, hi]]; });
      g.use('shell').both(() => g.at({ x: 0.0195 }, () => g.plate([[zr + 0.004, y0 + 0.02], [zf - 0.03, y0 + 0.022], [zf + 0.002, y - 0.01], [zf + 0.002, y1 - 0.012], [zf - 0.012, y1 - 0.006], [zr + 0.004, y1 - 0.006]], 0.0075, { bevel: 0.0024, holes, rim: 0.4 }))); g.use('frame').box(0, y1 - 0.008, (zr + zf) / 2 - 0.004, 0.036, 0.008, p.fore - 0.02, 0.002); g.box(0, y0 + 0.0255, (zr + zf) / 2 - 0.015, 0.034, 0.008, p.fore - 0.04, 0.002); g.prism(octo(0.034, 0.03, 0.008, y), zf - 0.02, zf - 0.004, { bevel: 0.0016 });
    }
    roof(g, zb + 0.03, zf - 0.022, y1 - 0.009, y1 + 0.002, 0.03, 0.021); const t = y1 + 0.0014 + RAIL_H; rail(g, -0.05, zf - 0.05, t, 'metal'); mount({ id: 'optic', label: 'Top rail', kind: 'rail', pos: [0, t, 0], range: [-0.048, zf - 0.052] });
    counter(g, { y: y1 - 0.004, z: zb + 0.034, tilt: 26 }, 36, 0.022, 0.014);
    g.use('metal').prism(octo(0.028, 0.028, 0.0065, y), zf - 0.006, zf + 0.024, { bevel: 0.0016, holes: [octo(0.011, 0.011, 0.0026, y)] }); g.use('dark').box(0, y, zf + 0.012, 0.012, 0.012, 0.002, 0);
    techGrip(g, part, { y: y0 }); const zc = 0.116; g.use('frame').plate([[zc - 0.028, y0 + 0.004], [zc + 0.028, y0 + 0.004], [zc + 0.026, y0 - 0.01], [zc - 0.026, y0 - 0.013]], 0.034, { bevel: 0.003 }); mount({ id: 'cell', label: 'Magazine', kind: 'cell', pos: [0, y0 - 0.0105, zc], host: { w: 0.025, d: 0.042 } });
    if (p.stock < 2) techStock(g, zb, y1 - 0.004, p.stockLen, p.stock); else { g.use('metal').box(0, y1 - 0.029, zb - 0.001, 0.034, 0.044, 0.008, 0.0015); mount({ id: 'stock', label: 'Stock', kind: 'stock', pos: [0, y1 - 0.029, zb - 0.0045], host: { r: 0.0145, h: 0.044 } }); }
    const u = y0 + (open ? 0.0215 : 0.02); g.use('metal').box(0, u - 0.0005, zr + p.fore / 2 - 0.02, 0.022, 0.005, p.fore - 0.06, 0.0012); mount({ id: 'under', label: 'Under the handguard', kind: 'slot', pos: [0, u - 0.003, 0], rot: [0, 0, 180], range: [zr + 0.012, zf - 0.052] });
    mount({ id: 'emitter', label: 'Muzzle', kind: 'emitter', pos: [0, y, zf + 0.024], host: { r: 0.0118 } }); mount({ id: 'sling', label: 'Sling loops', kind: 'sling', pos: [0.024, s - 0.012, zr + 0.03], host: { dx: 0, dy: 0, dz: zb + 0.03 - zr - 0.03 } });
    anchor('muzzle_point', [0, y, zf + 0.024]); anchor('hand_l_grip', [0, u - 0.006, Math.min(zf - 0.06, zr + 0.08)]); anchor('sight_eye', [0, t + 0.035, -0.13]);
  },
});

weapon({
  ...LONG, id: 'rifle_sleek', label: 'Bullpup energy rifle', tags: 'modern sci-fi future futuristic compact infantry pulse laser',
  params: [slider('front', 'Front length', 0.14, 0.3, 0.2, 'mm'), slider('back', 'Rear length', 0.25, 0.33, 0.285, 'mm'), choice('nose', 'Front', ['Closed', 'Open jaw']), choice('hand', 'Front grip', ['Built-in', 'Rail'])],
  slots: techSlots(),
  styles: {
    infantry: { label: 'Bullpup pulse rifle', era: 'future', mats: LOOKS.navy, loadout: { cell: lit('cell_slab', 'navy', { length: 0.1 }), optic: lit('sight_smart', 'navy', { length: 0.12 }), emitter: lit('emitter_shroud', 'navy') } },
    raider: { label: "Raider's bullpup", era: 'future', params: { nose: 1, front: 0.17 }, mats: LOOKS.toxin, loadout: { cell: lit('cell_slab', 'toxin', { length: 0.13 }), optic: lit('sight_frame', 'toxin') } },
    prototype: { label: 'Prototype beam rifle', era: 'future', params: { nose: 1, front: 0.28, back: 0.3 }, mats: LOOKS.corporate, loadout: { cell: lit('cell_slab', 'corporate', { length: 0.075 }), optic: lit('sight_smart', 'corporate', { length: 0.15 }) } },
  },
  build({ g, p, part, mount, anchor }) {
    const y0 = 0.036, y1 = 0.104, B = -p.back, F = p.front, y = 0.077, s = 0.07, jaw = p.nose === 1, m = F + 0.02;
    g.use('frame').plate([[B, -0.012], [B + 0.05, -0.014], [B + 0.085, 0.012], [-0.075, y0], [0.115, y0], [F - 0.03, y0 + 0.018], [F, y - 0.014], [F, y + 0.012], [F - 0.03, y1 - 0.004], [B + 0.03, y1 - 0.004], [B, y1 - 0.016]], 0.036, { bevel: 0.004 });
    // rear: the seam falls from the shoulder, runs level over the grip and climbs to the muzzle
    shell(g, { x: 0.0268, t: 0.0086, seam: [[B + 0.006, s - 0.026], [B + 0.09, s - 0.022], [B + 0.124, s], [0.03, s]], bottom: [[B + 0.006, -0.008], [B + 0.046, -0.01], [B + 0.08, 0.015], [-0.078, y0 + 0.003], [0.008, y0 + 0.003]], top: [[B + 0.006, y1 - 0.02], [B + 0.032, y1 - 0.007], [0.052, y1 - 0.007]], light: [1, 3], holesBottom: [[[B + 0.022, 0.006], [B + 0.042, 0.004], [B + 0.062, 0.022], [B + 0.062, 0.03], [B + 0.022, 0.03]]] });
    shell(g, { x: 0.0262, seam: [[0.038, s], [F - 0.064, s], [F - 0.05, s + 0.007], [F - 0.006, s + 0.007]], bottom: [[0.016, y0 + 0.003], [0.113, y0 + 0.003], [F - 0.034, y0 + 0.02], [F - 0.012, y - 0.014]], top: [[0.06, y1 - 0.007], [F - 0.036, y1 - 0.007], [F - 0.006, y + 0.013]], light: [0, 3], upper: 'shell2', lower: 'shell', holesTop: slits(0.07, F - 0.066, 4, s + 0.0125, 0.009, 0.9) });
    armour(g, 0.0292, [[B + 0.104, s - 0.028], [B + 0.13, s - 0.028], [B + 0.148, s - 0.008], [B + 0.128, s - 0.008]], { t: 0.005, slot: 'accent', lean: -11, pivot: s, bevel: 0.0007 }); g.use('metal').both(() => { g.pin(0.0268, s - 0.014, -0.035, 0.0035); g.pin(0.0262, s - 0.014, 0.075, 0.0035); });
    g.use('grip', { pattern: 'ribs', size: 0.007, grain: 'y' }).plate([[B - 0.014, -0.006], [B - 0.008, -0.013], [B + 0.004, -0.013], [B + 0.004, y1 - 0.016], [B - 0.008, y1 - 0.02], [B - 0.014, y1 - 0.028]], 0.04, { bevel: 0.004 }); armour(g, 0.0215, [[B + 0.04, y1 - 0.008], [-0.09, y1 - 0.008], [-0.11, y1 + 0.004], [B + 0.05, y1 + 0.004]], { t: 0.02, slot: 'grip', bevel: 0.003 });
    if (jaw) { for (const k of [1, -1]) g.use('shell').plate([[F - 0.03, y + k * 0.0055], [F + 0.036, y + k * 0.0055], [F + 0.04, y + k * 0.009], [F + 0.01, y + k * 0.02], [F - 0.03, y + k * 0.018]], 0.028, { bevel: 0.003 }); g.use('glow').box(0, y, F - 0.004, 0.012, 0.009, 0.05, 0); g.use('metal').both(() => g.box(0.0105, y, F - 0.002, 0.005, 0.012, 0.03, 0.0008)); }
    else g.use('metal').prism(octo(0.028, 0.026, 0.006, y), F - 0.01, m, { bevel: 0.0016, holes: [octo(0.011, 0.011, 0.0026, y)] }), g.use('dark').box(0, y, F + 0.006, 0.012, 0.012, 0.002, 0);
    const M = jaw ? F + 0.04 : m; if (!jaw) mount({ id: 'emitter', label: 'Muzzle', kind: 'emitter', pos: [0, y, m], host: { r: 0.0115 } });
    roof(g, -0.07, F - 0.038, y1 - 0.009, y1 + 0.002, 0.032, 0.021); const t = y1 + 0.0014 + RAIL_H; rail(g, -0.04, F - 0.05, t, 'metal'); mount({ id: 'optic', label: 'Top rail', kind: 'rail', pos: [0, t, 0], range: [-0.038, F - 0.052] }); counter(g, { y: y1 - 0.001, z: -0.074, tilt: 24 }, 60, 0.021, 0.0135);
    techGrip(g, part, { y: y0, front: 0.088 }); const zc = B + 0.128; g.use('frame').plate([[zc - 0.03, 0.03], [zc - 0.028, 0.006], [zc + 0.026, 0.012], [zc + 0.03, 0.034]], 0.035, { bevel: 0.003 }); mount({ id: 'cell', label: 'Magazine', kind: 'cell', pos: [0, 0.0095, zc], rot: [-7, 0, 0], host: { w: 0.025, d: 0.044 } });
    const h = Math.min(0.14, F - 0.05); if (p.hand === 0) g.use('shell2').plate([[0.084, y0 + 0.004], [F - 0.038, y0 + 0.018], [h + 0.02, y0 - 0.004], [h + 0.006, y0 - 0.034], [h - 0.012, y0 - 0.036], [h - 0.026, y0 - 0.008]], 0.031, { bevel: 0.005 }); else { g.use('metal').box(0, y0 - 0.001, 0.1, 0.022, 0.006, 0.05, 0.0012); mount({ id: 'under', label: 'Under the front', kind: 'slot', pos: [0, y0 - 0.004, 0], rot: [0, 0, 180], range: [0.078, 0.122] }); }
    anchor('muzzle_point', [0, y, M]); anchor('hand_l_grip', [0, y0 - 0.014, h]); anchor('sight_eye', [0, t + 0.035, -0.13]);
  },
});

weapon({
  ...LONG, carry: ['back_socket'], id: 'rifle_magnetic', label: 'Magnetic sniper rifle', tags: 'modern sci-fi future railgun gauss accelerator long range anti-materiel',
  params: [slider('beams', 'Barrel length', 0.36, 0.72, 0.54, 'mm'), slider('gap', 'Gap', 0.008, 0.018, 0.012, 'mm'), slider('clamps', 'Clamps', 2, 6, 4, undefined, 1), slider('fork', 'Fork', 0, 0.12, 0.05, 'mm'), choice('stock', 'Stock', ['Skeleton', 'Wedge']), slider('stockLen', 'Stock length', 0.2, 0.28, 0.24, 'mm')],
  slots: techSlots(),
  styles: {
    sniper: { label: 'Magnetic sniper rifle', era: 'future', mats: LOOKS.covert, loadout: { cell: lit('cell_slab', 'covert', { length: 0.08 }), optic: lit('sight_smart', 'covert', { length: 0.22 }), under: { type: 'bipod', slide: 1 } } },
    lancer: { label: 'Orbital lance rifle', era: 'future', params: { beams: 0.68, clamps: 5, fork: 0.1, gap: 0.015, stock: 1 }, mats: LOOKS.navy, loadout: { cell: lit('cell_slab', 'navy', { length: 0.1 }), optic: lit('sight_smart', 'navy', { length: 0.24 }), under: lit('grip_blade', 'navy') } },
    hunter: { label: "Bounty hunter's rail carbine", era: 'future', params: { beams: 0.38, clamps: 2, fork: 0.03 }, mats: LOOKS.militia, loadout: { cell: lit('cell_slab', 'militia', { length: 0.09 }), optic: lit('sight_smart', 'militia', { length: 0.14 }), under: lit('grip_blade', 'militia') } },
  },
  build({ g, p, part, mount, anchor }) {
    const y0 = 0.036, y1 = 0.106, zb = -0.12, zr = 0.2, y = 0.078, G = p.gap / 2, top = zr + p.beams, low = top - p.fork, s = y, n = Math.round(p.clamps);
    g.use('frame').plate([[zb, y1 - 0.054], [zb + 0.03, y0], [0.15, y0], [0.175, y0 + 0.014], [zr + 0.02, y0 + 0.016], [zr + 0.02, y1 - 0.006], [zb, y1 - 0.004]], 0.037, { bevel: 0.003 });
    shell(g, { x: 0.0268, seam: [[zb + 0.005, s - 0.014], [-0.01, s - 0.014], [0.01, s], [zr + 0.02, s]], bottom: [[zb + 0.01, y1 - 0.052], [zb + 0.036, y0 + 0.003], [0.147, y0 + 0.003], [0.172, y0 + 0.016], [zr + 0.012, y0 + 0.018]], top: [[zb + 0.005, y1 - 0.016], [zb + 0.022, y1 - 0.007], [zr + 0.008, y1 - 0.007]], light: [2, 3], holesTop: slits(0.05, 0.16, 5, s + 0.0125, 0.009) });
    armour(g, 0.029, [[0.03, y0 + 0.007], [0.12, y0 + 0.007], [0.136, s - 0.012], [0.046, s - 0.012]], { t: 0.005, slot: 'frame', lean: -11, pivot: s, bevel: 0.0008 }); armour(g, 0.0292, [[0.15, y0 + 0.018], [0.164, y0 + 0.018], [0.18, s - 0.008], [0.166, s - 0.008]], { t: 0.005, slot: 'accent', lean: -11, pivot: s, bevel: 0.0006 });
    // two beams with light between them; the lower one stops short
    g.use('shell2').plate([[zr, y + G], [top, y + G], [top + 0.006, y + G + 0.004], [top - 0.03, y + G + 0.019], [zr, y + G + 0.022]], 0.027, { bevel: 0.0045 }); g.plate([[zr, y - G], [low, y - G], [low + 0.004, y - G - 0.004], [low - 0.04, y - G - 0.018], [zr, y - G - 0.022]], 0.027, { bevel: 0.0045 });
    g.use('metal').both(() => { g.box(0.006, y + G - 0.0002, (zr + top) / 2, 0.003, 0.0026, p.beams - 0.012, 0); g.box(0.006, y - G + 0.0002, (zr + low) / 2, 0.003, 0.0026, low - zr - 0.012, 0); }); g.use('glow').box(0, y, (zr + low - 0.03) / 2, 0.0036, G * 2 + 0.002, low - 0.03 - zr, 0);
    const L = low - zr - 0.075; for (let i = 0; i < n; i++) { const z = zr + 0.062 + L * i / Math.max(1, n - 1), a = 0.021 - 0.0035 * i / n; armour(g, 0.0176, [[z - a, y - G - 0.017], [z + a - 0.01, y - G - 0.017], [z + a, y - 0.002], [z + a, y + G + 0.016], [z - a + 0.01, y + G + 0.018], [z - a, y + 0.002]], { t: 0.0072, bevel: 0.0026, holes: [[[z - a * 0.42, y - G * 0.8], [z + a * 0.28, y - G * 0.8], [z + a * 0.42, y + G * 0.8], [z - a * 0.28, y + G * 0.8]]] }); }
    roof(g, zb + 0.024, zr + 0.006, y1 - 0.009, y1 + 0.002, 0.032, 0.021); const t = y1 + 0.0014 + RAIL_H; rail(g, -0.06, zr - 0.006, t, 'metal'); mount({ id: 'optic', label: 'Top rail', kind: 'rail', pos: [0, t, 0], range: [-0.058, zr - 0.008] }); counter(g, { y: y1 - 0.003, z: zb + 0.03, tilt: 26 }, 5, 0.022, 0.014);
    techGrip(g, part, { y: y0 }); const zc = 0.114; g.use('frame').plate([[zc - 0.03, y0 + 0.004], [zc + 0.03, y0 + 0.004], [zc + 0.028, y0 - 0.008], [zc - 0.027, y0 - 0.011]], 0.036, { bevel: 0.003 }); mount({ id: 'cell', label: 'Magazine', kind: 'cell', pos: [0, y0 - 0.0085, zc], host: { w: 0.027, d: 0.046 } });
    techStock(g, zb, y1 - 0.004, p.stockLen, p.stock ? 0 : 1, 0.032); const u = y - G - 0.0215; g.use('frame').plate([[zr - 0.01, Math.min(y0 + 0.017, u - 0.002)], [zr + 0.1, u - 0.004], [zr + 0.13, u + 0.004], [zr - 0.01, u + 0.004]], 0.026, { bevel: 0.003 }); g.use('metal').box(0, u - 0.004, zr + 0.07, 0.022, 0.012, 0.09, 0.0015);
    mount({ id: 'under', label: 'Under the barrel', kind: 'slot', pos: [0, u - 0.0102, 0], rot: [0, 0, 180], range: [zr + 0.028, zr + 0.112] }); mount({ id: 'sling', label: 'Sling loops', kind: 'sling', pos: [0.025, s - 0.014, zr - 0.02], host: { dx: 0, dy: 0, dz: zb + 0.04 - zr + 0.02 } });
    anchor('muzzle_point', [0, y, top]); anchor('hand_l_grip', [0, u - 0.012, zr + 0.06]); anchor('sight_eye', [0, t + 0.04, -0.13]);
  },
});
