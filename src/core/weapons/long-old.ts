/** Long guns up to the World Wars: muskets, lever and bolt rifles, double guns, early submachine guns. */
import { mat } from '../materials';
import { buttMounts, wrapMounts } from '../sleeve';
import { spline, v3 } from '../mesh';
import { boltAction, slides } from '../motion';
import { choice, slider, weapon } from '../registry';
import { barrel, boltHandle, frontSight, rearSight, SIDE_ROT, trigger, triggerGuard, woodStock } from '../gunkit';
import { barrelTopMount, clampMount, footMount, plainMuzzle, tangMount } from '../oldkit';
import type { BuildCtx } from '../types';

/** side lock with cock and pan (or percussion hammer and nipple) on the right side, just behind the breech at z */
export function lockwork({ g, part }: BuildCtx, o: { y: number; z: number; x: number; s?: number; percussion?: boolean; lock: string }) {
  const { y, z, x, s = 1 } = o;
  g.right(() => g.at({ x, y: y - 0.017 * s, z, s }, () => {
    g.use(o.lock).plate([[-0.062, -0.002, 0.004], [-0.03, -0.0115, 0.01], [0.03, -0.011, 0.008], [0.052, -0.003, 0.004], [0.05, 0.007, 0.004], [-0.035, 0.0085, 0.006]], 0.0042, { bevel: 0.0009 }); g.pin(0.0024, -0.002, -0.04, 0.003); g.pin(0.0024, -0.003, 0.038, 0.003);
    if (o.percussion) { g.at({ x: -0.002, y: 0.0145, z: 0.006 }, () => g.box(0, 0, 0, 0.011, 0.01, 0.013, 0.002)); g.at({ x: 0.003, y: 0.018, z: 0.0055, rx: -25 }, () => g.rod(0, 0.009, 0.0027, 0.0021, { axis: 'y' })); }
    else {
      g.at({ x: 0.0045, y: 0.0065, z: 0.013 }, () => g.loft([{ t: -0.012, w: 0.006, h: 0.004, e: 2.4 }, { t: 0, w: 0.013, h: 0.0095, o: -0.001, e: 2.4 }, { t: 0.012, w: 0.006, h: 0.004, e: 2.4 }], { round: 0.001 }));
      g.limb(spline([v3(0.0035, -0.001, 0.045), v3(0.0035, -0.0055, 0.03), v3(0.0035, -0.006, 0.018), v3(0.0035, -0.001, 0.04)], g.low ? 5 : 12), () => ({ w: 0.0045, h: 0.0016, e: 4 }), { normal: v3(0, 1, 0), seg: 6 });
    }
  }));
  // the builder of a part is not mirrored, so these are written at -x directly
  part('hammer', [-(x + 0.0045 * s), y - 0.018 * s, z - 0.014 * s], b => { b.at({ s, rx: o.percussion ? 0 : -14 }, () => {
    b.use(o.lock).lathe([[0, -0.0035], [0.0072, -0.0035], [0.0078, 0], [0.0072, 0.0035], [0, 0.0035]], { axis: 'x' });
    if (o.percussion) b.plate([[-0.004, 0.002], [0.004, 0.002], [0.003, 0.018, 0.006], [0.0085, 0.0275, 0.004], [0.0215, 0.0265, 0.002], [0.022, 0.034, 0.002], [0.008, 0.0385, 0.005], [-0.002, 0.036, 0.004], [-0.0135, 0.045, 0.002], [-0.012, 0.037, 0.004], [-0.006, 0.026, 0.006]], 0.006, { bevel: 0.0012 });
    else { b.plate([[-0.0045, 0.002], [0.0045, 0.002], [-0.0005, 0.013, 0.006], [0.0005, 0.024, 0.008], [0.008, 0.031, 0.002], [0.006, 0.036, 0.002], [-0.002, 0.035, 0.003], [-0.007, 0.046, 0.003], [-0.0105, 0.044, 0.002], [-0.008, 0.033, 0.004], [-0.0095, 0.018, 0.01]], 0.0055, { bevel: 0.0012 }); b.box(0, 0.0345, 0.0085, 0.013, 0.003, 0.013, 0.0008); b.at({ z: 0.0075 }, () => b.rod(0.03, 0.046, 0.0022, 0.0018, { axis: 'y' })); b.use('dark').box(0, 0.0315, 0.0145, 0.0095, 0.0036, 0.013, 0.0006); }
  }); });
  if (!o.percussion) part('frizzen', [-(x + 0.0045 * s), y - 0.0085 * s, z + 0.03 * s], b => { b.at({ s }, () => { b.use(o.lock).plate([[-0.022, 0, 0.001], [0.003, -0.002, 0.002], [0.006, 0.003, 0.002], [-0.002, 0.006, 0.003], [-0.0045, 0.028, 0.004], [-0.0075, 0.0285, 0.001], [-0.0095, 0.0045, 0.003], [-0.022, 0.0035, 0.001]], 0.0098, { bevel: 0.0008 }); }); });
}
const woodSlots = { stock: { label: 'Stock', mat: mat('walnut') }, metal: { label: 'Receiver', mat: mat('blued') }, barrel: { label: 'Barrel', mat: mat('blued') } };
const slingAt = (y: number, front: number, back = -0.24, by = -0.035, side = 0) => ({ id: 'sling', label: 'Sling loops', kind: 'sling' as const, pos: [side, y, front] as [number, number, number], host: { dx: -side, dy: by - y, dz: back - front } });
const loop = (c: BuildCtx, y: number, z: number, w = 0.014, slot = 'metal') => { c.g.use(slot).sweep(spline([v3(-w, y, z), v3(-w, y - 0.012, z), v3(0, y - 0.015, z), v3(w, y - 0.012, z), v3(w, y, z)], c.g.low ? 5 : 14), 0.0018); c.g.box(0, y + 0.002, z, w * 1.2, 0.007, 0.008, 0.0012); };

weapon({
  id: 'musket', label: 'Muzzle-loading long gun', family: 'Long guns', hold: 'gun', socket: 'hand_r_socket', carry: ['back_socket', 'back_l_socket'], tags: 'historical soldier pirate flintlock musketeer rifleman hunter',
  params: [slider('barrel', 'Barrel', 0.4, 1.15, 1.0, 'mm'), slider('bore', 'Barrel thickness', 0.85, 1.4, 1, 'x'), choice('shape', 'Barrel shape', ['Round', 'Octagonal', 'Flared']), choice('lock', 'Lock', ['Flintlock', 'Percussion']), slider('fore', 'Forend length', 0.35, 0.94, 0.9, 'x')],
  slots: { ...woodSlots, barrel: { label: 'Barrel', mat: mat('satin', '#8a8d90') }, metal: { label: 'Lock', mat: mat('casehard') }, brass: { label: 'Furniture', mat: mat('brass') } },
  styles: {
    line: { label: 'Line infantry musket', era: 'gunpowder', params: {}, loadout: { bayonet: { type: 'bayonet', params: { shape: 1, length: 0.4 } } } },
    longrifle: { label: 'Frontier long rifle', era: 'gunpowder', params: { shape: 1, barrel: 1.06, bore: 0.95, fore: 0.94 }, mats: { stock: mat('ash', '#8f5a30'), barrel: mat('blued', '#3a3029') } },
    blunderbuss: { label: 'Blunderbuss', era: 'gunpowder', params: { shape: 2, barrel: 0.42, bore: 1.3, fore: 0.6 }, mats: { barrel: mat('brass') }, fixed: ['shape', 'barrel'] },
    sharpshooter: { label: 'Percussion sharpshooter rifle', era: 'frontier', params: { lock: 1, shape: 1, barrel: 0.82, bore: 1.25, fore: 0.5 }, mats: { stock: mat('walnut', '#4d2c1a'), barrel: mat('blued', '#33302c') }, fixed: ['lock', 'shape'], loadout: { barrel_top: 'tube_scope', inlay: 'stock_inlay' } },
    riflemusket: { label: 'Percussion rifle-musket', era: 'frontier', params: { lock: 1, barrel: 0.95 }, mats: { brass: mat('satin') }, fixed: ['lock'], loadout: { sling: { type: 'sling', mats: { strap: mat('leather') } } } },
  },
  build(c) {
    const { g, p, mount, anchor } = c, y = 0.072, L = p.barrel, z0 = 0.02, z1 = z0 + L, k = p.bore, r = 0.0125 * k, f = z0 + L * (p.shape === 2 ? Math.min(0.7, p.fore) : p.fore);
    g.at({ y }, () => { if (p.shape === 2) barrel(g, [[z0, r * 1.15], [z0 + 0.12, r], [z0 + L * 0.7, r], [z0 + L * 0.85, r * 1.25], [z1 - 0.008, r * 2], [z1, r * 2.15]], r * 1.75); else barrel(g, [[z0, r * 1.18], [z0 + 0.1, r * 1.05], [z0 + L * 0.5, r * 0.92], [z1, r * 0.82]], r * 0.62, 'barrel', p.shape ? 8 : undefined); });
    woodStock(g, { front: f, y: 0.055, w: 0.04, fore: 0.031, drop: 0.062, grip: 0.1, plate: 'brass', tang: -0.088 }).forEach(mount); if (p.shape !== 2) wrapMounts(z0 + (f - z0) * 0.385, z0 + (f - z0) * 0.64, () => ({ w: 0.0398, h: 0.0455, o: 0.063, e: 2.7 }), { label: 'Around the fore-end' }).forEach(mount);
    g.use('metal').loft([{ t: -0.05, o: y - 0.012, w: 0.012, h: 0.006, e: 5 }, { t: 0.0, o: y - 0.002, w: 0.017, h: 0.012, e: 5 }, { t: z0 + 0.002, o: y, w: r * 2.2, h: r * 2.2, e: 3 }], { linear: true });
    lockwork(c, { y, z: 0.016, x: 0.0195, percussion: p.lock === 1, lock: 'metal' });
    triggerGuard(g, 0.066, -0.004, 0.035, 0.0285, { slot: 'brass', w: 0.012, h: 0.0024 }); g.use('brass').box(0, 0.034, 0.02, 0.013, 0.0032, 0.14, 0.001); c.part('trigger', [0, 0.036, 0.03], b => trigger(b, 'metal', 0.022));
    const n = p.shape === 2 ? 1 : 3; for (let i = 0; i < n; i++) { const z = z0 + (f - z0) * (n === 1 ? 0.8 : [0.36, 0.67, 0.965][i]); g.use('brass').at({ y: 0.0625 }, () => g.loft([{ t: z - 0.008, w: 0.0405 - i * 0.0018, h: 0.042 - i * 0.0014, e: 2.7 }, { t: z + 0.008, w: 0.0398 - i * 0.0018, h: 0.0412 - i * 0.0014, e: 2.7 }], { linear: true, round: 0.001 })); }
    g.use('barrel').at({ y: y - r - 0.0135 }, () => { g.rod(f - 0.05, z1 - 0.012, 0.0036); g.rod(z1 - 0.022, z1 - 0.01, 0.0058, 0.0062); });
    if (p.shape !== 2) { g.use('metal').box(0, y + r * 0.8, z1 - 0.03, 0.003, 0.007, 0.011, 0.0008); if (p.shape === 1 || p.lock) rearSight(g, 0.17, y + r * 0.95, 0.008); mount({ id: 'bayonet', label: 'Bayonet', kind: 'bayonet', pos: [0, y - 0.012, z1 - 0.055], rot: SIDE_ROT.under, host: { r: r * 0.86 } }); loop(c, 0.036, z0 + (f - z0) * 0.67); loop(c, -0.044, -0.22); mount(slingAt(0.022, z0 + (f - z0) * 0.67, -0.22, -0.058)); mount(plainMuzzle(y, z1, r * 0.82, r * 0.62)); clampMount(z0 + (f - z0) * 0.7, z0 + (f - z0) * 0.93, { w: 0.037, h: 0.044, o: 0.0635, e: 2.7 }).forEach(mount); if (p.lock) mount(barrelTopMount(0.24, y + r * 1.0, Math.min(z1 - 0.09, 0.78), y + r * 0.86)); }
    if (!p.lock) mount({ id: 'lock', label: 'Over the lock', kind: 'lock', pos: [0, y, 0.016], host: { s: 1, tail: 0.072 } });
    anchor('muzzle_point', [0, y, z1]); anchor('hand_l_grip', [0, 0.036, Math.min(0.36, f - 0.06)]); anchor('sight_eye', [0, y + 0.02, -0.12]);
  },
});

weapon({
  id: 'rifle_bolt', label: 'Bolt-action rifle', family: 'Long guns', hold: 'gun', socket: 'hand_r_socket', carry: ['back_socket', 'back_l_socket'], tags: 'soldier ww1 ww2 hunter sniper marksman historical modern',
  params: [slider('barrel', 'Barrel', 0.42, 0.8, 0.6, 'mm'), slider('heavy', 'Barrel weight', 0.8, 1.6, 1, 'x'), slider('fore', 'Forend length', 0.3, 0.92, 0.5, 'x'), slider('grip', 'Pistol grip', 0, 1, 0.75), slider('comb', 'Cheek piece', 0, 0.02, 0.004, 'mm'), choice('magazine', 'Magazine', ['Hidden floor plate', 'Box in the stock', 'Detachable']), choice('sights', 'Iron sights', ['None', 'Yes', 'Hooded']), choice('bolt', 'Bolt handle', ['Turned down', 'Straight']), choice('handguard', 'Wood over the barrel', ['No', 'Yes'])],
  slots: { ...woodSlots, bolt: { label: 'Bolt', mat: mat('satin') } },
  styles: {
    infantry: { label: 'World War infantry rifle', era: 'wartime', params: { barrel: 0.64, fore: 0.86, grip: 0.45, comb: 0, magazine: 1, sights: 2, bolt: 1, handguard: 1 }, mats: { stock: mat('beech', '#7a4a29') }, fixed: ['handguard', 'magazine', 'sights'], loadout: { sling: { type: 'sling', mats: { strap: mat('leather') } } } },
    wartime_sniper: { label: 'World War sniper rifle', era: 'wartime', params: { barrel: 0.66, fore: 0.86, grip: 0.5, magazine: 1, sights: 1, bolt: 0, handguard: 1 }, mats: { stock: mat('beech', '#70442a') }, fixed: ['handguard', 'magazine', 'bolt'], loadout: { scope: 'vintage_scope', sling: { type: 'sling', mats: { strap: mat('leather') } } } },
    veteran: { label: "Veteran's rifle", era: 'wartime', params: { barrel: 0.64, fore: 0.86, grip: 0.45, comb: 0, magazine: 1, sights: 2, bolt: 1, handguard: 1 }, mats: { stock: mat('beech', '#6b4427') }, fixed: ['handguard', 'magazine', 'sights'], loadout: { wrap: 'cloth_wrap', butt: 'cheek_rest', mark: { type: 'tally_marks', params: { count: 13 } }, charm: { type: 'charm', params: { shape: 0 } } } },
    hunting: { label: 'Hunting rifle', era: 'modern', params: { barrel: 0.56, fore: 0.48, comb: 0.01 }, loadout: { optic: 'scope_base', 'optic/rail': { type: 'scope', params: { objective: 0.04 } } } },
    longrange: { label: 'Long-range rifle', era: 'modern', params: { barrel: 0.66, heavy: 1.5, fore: 0.5, grip: 1, comb: 0.018, magazine: 2 }, mats: { stock: mat('polymer', '#5a5846'), metal: mat('parkerized', '#282a29'), barrel: mat('parkerized', '#282a29') }, fixed: ['magazine'], loadout: { optic: 'scope_base', 'optic/rail': 'scope_long', 'optic/rail/top': 'top_sight', 'optic/rail/front': 'sunshade', muzzle: 'brake_chevron', mag: { type: 'box_mag', params: { rounds: 10, curve: 0, style: 1 } }, under: 'bipod' } },
    precision: { label: 'Synthetic marksman rifle', era: 'modern', params: { barrel: 0.62, heavy: 1.5, fore: 0.5, grip: 1, comb: 0.018, magazine: 2 }, mats: { stock: mat('camo'), metal: mat('parkerized', '#282a29'), barrel: mat('parkerized', '#282a29') }, fixed: ['magazine'], loadout: { optic: 'scope_base', 'optic/rail': { type: 'scope', params: { length: 0.34, objective: 0.056, turret: 1.5 } }, muzzle: 'muzzle_brake', mag: { type: 'box_mag', params: { rounds: 10, curve: 0, style: 1 } }, under: 'bipod' } },
  },
  build(c) {
    const { g, p, part, mount, anchor } = c, y = 0.074, L = p.barrel, z0 = 0.13, z1 = z0 + L, f = z0 + L * p.fore, r = 0.0098 * p.heavy, scoped = p.sights !== 2;
    woodStock(g, { front: f, y: 0.053, w: 0.044, fore: 0.038, drop: 0.052, grip: p.grip, comb: p.comb, checker: p.grip > 0.7 && !p.handguard }).forEach(mount);
    if (p.handguard) wrapMounts(z0 + (f - z0) * 0.48, z0 + (f - z0) * 0.775, () => ({ w: 0.042, h: 0.0545, o: 0.0625, e: 2.6 }), { label: 'Around the fore-end' }).forEach(mount); else wrapMounts(f + 0.018, z1 - 0.05, t => { const q = r * (1.04 - 0.18 * (t - z0 - 0.08) / (L - 0.1)) * 2; return { w: q, h: q, o: y, e: 2 }; }).forEach(mount);
    if (p.handguard) g.use('stock', { grain: 'z' }).loft([{ t: z0 + 0.052, o: y + 0.002, w: 0.036, h: 0.028, e: 2.4 }, { t: z0 + 0.2, o: y + 0.002, w: 0.033, h: 0.027, e: 2.3 }, { t: f - 0.004, o: y, w: 0.029, h: 0.026, e: 2.3 }], { round: 0.003 });
    // receiver: ring, open bridge, tang
    g.at({ y }, () => { g.use('metal').rod(0.08, z0 + 0.006, 0.0165, 0.0165, { bevel: 0.0016 }); g.rod(-0.048, -0.012, 0.0162, 0.0162, { bevel: 0.0016 }); g.rod(z0 + 0.005, z0 + 0.03, 0.0158, r * 1.25); }); g.use('metal').box(0, y - 0.0125, 0.04, 0.031, 0.016, 0.12, 0.002); g.box(0.0142, y + 0.001, 0.034, 0.004, 0.013, 0.1, 0.001); g.loft([{ t: -0.09, o: 0.0475, w: 0.012, h: 0.006, e: 4 }, { t: -0.046, o: y - 0.01, w: 0.019, h: 0.016, e: 4 }], { linear: true });
    g.at({ y }, () => barrel(g, [[z0 + 0.02, r * 1.24], [z0 + 0.08, r * 1.04], [z1 - (p.magazine === 2 ? 0.02 : 0.004), r * 0.86], [z1 - (p.magazine === 2 ? 0.0195 : 0.0038), p.magazine === 2 ? 0.0074 : r * 0.86], [z1, p.magazine === 2 ? 0.0074 : r * 0.84]], 0.0039));
    part('bolt', [0, y, 0.0], b => { b.use('bolt').rod(-0.074, 0.084, 0.0092); b.rod(-0.095, -0.07, 0.0088, 0.0108); b.rod(-0.102, -0.094, 0.0062, 0.0088); b.use('bolt').right(() => b.box(0.0085, 0.004, 0.045, 0.0038, 0.0072, 0.082, 0.0008)); b.at({ z: -0.03 }, () => boltHandle(b, { bent: p.bolt === 0 })); }, boltAction(0.075)); if (p.sights === 2) part('bolt_body', [0, y, 0], b => { b.use('bolt').box(0, 0.014, -0.082, 0.0042, 0.018, 0.015, 0.001); }, [slides('pull', [0, 0, -1], 0.075, { after: 'lift' })]);
    part('trigger', [0, 0.031, 0.04], b => trigger(b, 'metal', 0.024)); triggerGuard(g, 0.077, 0.006, 0.0325, 0.0285, { w: 0.0125, h: 0.0028 }); g.use('metal').box(0, 0.029, 0.07, 0.02, 0.0045, 0.155, 0.0012);
    if (p.magazine === 1) g.plate([[0.078, 0.008, 0.003], [0.142, 0.017, 0.003], [0.148, 0.032], [0.074, 0.032]], 0.025, { bevel: 0.0018 }); if (p.magazine === 2) mount({ id: 'mag', label: 'Magazine', kind: 'mag', pos: [0, 0.0265, 0.112], host: { w: 0.0225, d: 0.07, lean: 0, curve: 0 } });
    if (p.handguard) { // bands and nose cap
      for (const q of [0.45, 0.8]) { const z = z0 + (f - z0) * q; g.use('metal').at({ y: 0.0625 }, () => g.loft([{ t: z - 0.007, w: 0.0465 - q * 0.007, h: 0.057 - q * 0.007, e: 2.7 }, { t: z + 0.007, w: 0.046 - q * 0.007, h: 0.0565 - q * 0.007, e: 2.7 }], { linear: true, round: 0.001 })); g.at({ y: 0.0325 + q * 0.0035, z }, () => g.box(0, 0, 0, 0.01, 0.006, 0.012, 0.001)); }
      g.at({ y: 0.0645 }, () => g.loft([{ t: f - 0.022, w: 0.0385, h: 0.045, e: 2.7 }, { t: f + 0.004, w: 0.036, h: 0.0425, e: 2.6 }], { linear: true, round: 0.0015 })); g.at({ y: 0.0505 }, () => { g.rod(f, f + 0.045, 0.0035); }); g.box(0, 0.0525, f + 0.018, 0.009, 0.0065, 0.036, 0.001);
    }
    if (p.sights) { frontSight(g, z1 - 0.018, y + r * 0.8, 0.0125, { hood: p.sights === 2, slot: 'barrel', ramp: true }); if (p.handguard) { g.use('metal').at({ y: y + 0.015 }, () => { g.box(0, 0, z0 + 0.075, 0.017, 0.007, 0.07, 0.0015); g.at({ y: 0.005, z: z0 + 0.075, rx: -4 }, () => g.box(0, 0, 0, 0.0115, 0.003, 0.064, 0.0006)); g.box(0, 0.012, z0 + 0.092, 0.018, 0.006, 0.011, 0.001); }); } else rearSight(g, z0 + 0.12, y + r * 0.9, 0.012, 'barrel'); }
    const zs = p.handguard ? z0 + (f - z0) * 0.45 : f - 0.05, ys = p.handguard ? 0.036 : 0.034; loop(c, ys, zs); loop(c, -0.042, -0.24); mount(slingAt(ys - 0.014, zs, -0.24, -0.056));
    if (p.handguard) { mount({ id: 'bayonet', label: 'Bayonet', kind: 'bayonet', pos: [0, y - 0.012, z1 - 0.045], rot: SIDE_ROT.under, host: { r: r * 0.86 } }); mount({ id: 'scope', label: 'Scope mount', kind: 'side_plate', pos: [0, y + 0.0165, 0.034], host: { h: 0.034, peep: 1 } }); mount(plainMuzzle(y, z1, r * 0.85, 0.0039)); clampMount(z0 + (f - z0) * 0.6, z0 + (f - z0) * 0.77, { w: 0.0405, h: 0.053, o: 0.0628, e: 2.6 }).forEach(mount); }
    else { mount({ id: 'optic', label: 'Receiver top', kind: 'drilled', pos: [0, y + 0.016, 0.044], host: { len: 0.18 } }); mount({ id: 'under', label: 'Forend stud', kind: 'slot', pos: [0, 0.0355, 0], rot: SIDE_ROT.under, range: [f - 0.06, f - 0.01] }); }
    if (p.magazine === 2) mount({ id: 'muzzle', label: 'Muzzle', kind: 'muzzle', pos: [0, y, z1 - 0.0145], host: { r: 0.0074, bore: 0.0039 } });
    anchor('muzzle_point', [0, y, z1]); anchor('eject_point', [-0.015, y + 0.01, 0.04]); anchor('hand_l_grip', [0, 0.036, Math.min(0.36, f - 0.05)]); anchor('sight_eye', [0, y + (scoped ? 0.045 : 0.024), -0.11]);
  },
});

weapon({
  id: 'rifle_lever', label: 'Lever-action rifle', family: 'Long guns', hold: 'gun', socket: 'hand_r_socket', carry: ['back_socket', 'back_l_socket'], tags: 'western cowboy frontier hunter',
  params: [slider('barrel', 'Barrel', 0.35, 0.72, 0.5, 'mm'), choice('shape', 'Barrel shape', ['Round', 'Octagonal']), slider('fore', 'Forend length', 0.3, 0.6, 0.45, 'x'), slider('lever', 'Lever loop', 0.8, 1.6, 1, 'x')],
  slots: { ...woodSlots, lever: { label: 'Lever', mat: mat('casehard') } },
  styles: { carbine: { label: 'Saddle carbine', era: 'frontier' }, brass: { label: 'Brass-frame rifle', era: 'frontier', params: { shape: 1, barrel: 0.62 }, mats: { metal: mat('brass') } }, plains: { label: 'Plains hunter rifle', era: 'frontier', params: { shape: 1, barrel: 0.7, fore: 0.4 }, mats: { stock: mat('walnut', '#6a3a20') }, loadout: { tang: 'tang_sight', butt: 'butt_rounds', inlay: { type: 'stock_inlay', params: { shape: 3 } } } }, trail: { label: 'Modern trail rifle', era: 'modern', params: { barrel: 0.42, lever: 1.4 }, mats: { stock: mat('polymer'), metal: mat('satin'), barrel: mat('satin'), lever: mat('satin') }, loadout: { optic: 'scope_base', 'optic/rail': 'red_dot' } } },
  build(c) {
    const { g, p, part, mount, anchor } = c, y = 0.078, z0 = 0.135, z1 = z0 + p.barrel, f = z0 + p.barrel * p.fore, oct = p.shape ? 8 : undefined;
    // receiver
    g.use('metal').plate([[-0.03, 0.03, 0.004], [0.13, 0.03, 0.003], [z0, 0.036], [z0, y + 0.012, 0.002], [0.02, y + 0.014, 0.004], [-0.022, y + 0.004, 0.006], [-0.036, 0.052, 0.006]], 0.031, { bevel: 0.0022 }); g.right(() => { g.use('lever').box(0.0152, y - 0.006, 0.058, 0.0022, 0.013, 0.052, 0.0008); g.use('metal').box(0.0155, 0.049, 0.088, 0.0022, 0.0125, 0.026, 0.0016); }); g.both(() => { for (const [z, v] of [[-0.008, 0.046], [0.05, 0.042], [0.118, 0.04]]) g.pin(0.0155, v, z, 0.0028); });
    g.at({ y }, () => barrel(g, [[z0 - 0.002, 0.0112], [z0 + 0.05, 0.0105], [z1, 0.0094]], 0.0045, 'barrel', oct)); g.at({ y: y - 0.0225 }, () => { g.use('barrel').rod(z0, z1 - 0.012, 0.0082); g.rod(z1 - 0.013, z1 - 0.008, 0.0074); });
    g.use('stock', { grain: 'z' }).loft([{ t: z0 - 0.001, o: y - 0.018, w: 0.034, h: 0.042, e: 3 }, { t: (z0 + f) / 2, o: y - 0.018, w: 0.036, h: 0.041, e: 2.8 }, { t: f, o: y - 0.0165, w: 0.032, h: 0.036, e: 2.7 }]); g.use('metal').at({ y: y - 0.0165 }, () => g.loft([{ t: f - 0.002, w: 0.0328, h: 0.0368, e: 2.7 }, { t: f + 0.018, w: 0.03, h: 0.034, e: 2.7 }], { linear: true, round: 0.001 })); g.at({ y: y - 0.011 }, () => g.loft([{ t: z1 - 0.055, w: 0.026, h: 0.044, e: 2.6 }, { t: z1 - 0.044, w: 0.026, h: 0.044, e: 2.6 }], { linear: true, round: 0.0008 }));
    wrapMounts(f + 0.03, z1 - 0.062, () => ({ w: 0.023, h: 0.042, o: y - 0.0102, e: 2.6 })).forEach(mount);
    // straight-wrist butt stock
    const butt = [{ t: -0.315, o: -0.03, w: 0.038, h: 0.118, e: 2.8 }, { t: -0.23, o: -0.017, w: 0.037, h: 0.098, e: 2.7 }, { t: -0.13, o: 0.004, w: 0.035, h: 0.066, e: 2.5 }, { t: -0.06, o: 0.022, w: 0.032, h: 0.045, e: 2.4 }, { t: -0.018, o: 0.046, w: 0.03, h: 0.044, e: 3 }]; g.use('stock', { grain: 'z' }).loft(butt, { steps: 5 }); buttMounts(butt).forEach(mount); mount(tangMount(butt, -0.088)); g.use('metal').at({ y: -0.03 }, () => g.loft([{ t: -0.32, w: 0.036, h: 0.116, e: 2.8 }, { t: -0.3145, w: 0.0385, h: 0.1185, e: 2.8 }], { linear: true })); g.box(0, 0.0385, -0.045, 0.012, 0.0035, 0.075, 0.0008);
    part('lever', [0, 0.034, 0.066], b => { const s = p.lever; b.use('lever').limb(spline([v3(0, 0, 0.004), v3(0, -0.016, 0.002), v3(0, -0.029, -0.014), v3(0, -0.026, -0.036), v3(0, -0.021, -0.052), v3(0, -0.03 * s, -0.066), v3(0, -0.047 * s, -0.09), v3(0, -0.057 * s, -0.126), v3(0, -0.047 * s, -0.158), v3(0, -0.028, -0.166), v3(0, -0.013, -0.15), v3(0, -0.006, -0.1), v3(0, -0.002, -0.05)], b.low ? 14 : 48), () => ({ w: 0.0095, h: 0.0048, e: 3 }), { normal: v3(0, 0, 1), seg: 10 }); b.box(0, -0.004, -0.03, 0.0098, 0.006, 0.07, 0.001); });
    part('hammer', [0, 0.062, -0.022], b => b.use('lever').at({ rx: -12 }, () => b.plate([[-0.005, -0.012], [0.008, -0.012], [0.009, 0.014], [0.004, 0.022, 0.003], [-0.012, 0.031, 0.002], [-0.012, 0.027, 0.002], [-0.003, 0.012, 0.005]], 0.0085, { bevel: 0.0012 }))); part('trigger', [0, 0.031, 0.034], b => trigger(b, 'lever', 0.019));
    frontSight(g, z1 - 0.014, y + 0.0085, 0.011, { slot: 'barrel' }); rearSight(g, z0 + 0.08, y + 0.0095, 0.011, 'barrel');
    mount({ id: 'optic', label: 'Receiver top', kind: 'drilled', pos: [0, y + 0.0132, 0.066], host: { len: 0.1 } }); loop(c, 0.0445, z1 - 0.049, 0.009); loop(c, -0.062, -0.25); mount(slingAt(0.024, z1 - 0.049, -0.25, -0.076)); mount(plainMuzzle(y, z1, 0.0094, 0.0045)); clampMount(f + 0.03, z1 - 0.062, { w: 0.0225, h: 0.0415, o: y - 0.0102, e: 2.6 }).forEach(mount); mount(barrelTopMount(z0 + 0.03, y + 0.0105, z1 - 0.08, y + 0.0094));
    anchor('muzzle_point', [0, y, z1]); anchor('hand_l_grip', [0, y - 0.038, Math.min(0.34, f - 0.04)]); anchor('sight_eye', [0, y + 0.026, -0.12]);
  },
});

weapon({
  id: 'shotgun_double', label: 'Double-barrel shotgun', family: 'Long guns', hold: 'gun', socket: 'hand_r_socket', carry: ['back_socket', 'back_l_socket'], tags: 'hunter farmer western survivor wasteland gangster',
  params: [slider('barrel', 'Barrels', 0.24, 0.8, 0.7, 'mm'), choice('layout', 'Barrels sit', ['Side by side', 'One above the other']), choice('stockCut', 'Stock', ['Full', 'Sawn off']), choice('hammers', 'Hammers', ['Inside', 'Outside'])],
  slots: { ...woodSlots, barrel: { label: 'Barrels', mat: mat('blued') }, metal: { label: 'Action', mat: mat('casehard') } },
  styles: { field: { label: 'Field gun', era: 'frontier', loadout: {} }, coach: { label: 'Coach gun', era: 'frontier', params: { barrel: 0.5, hammers: 1 } }, nightwatch: { label: "Night watchman's shotgun", era: 'frontier', params: { barrel: 0.6, hammers: 1 }, mats: { stock: mat('oldwood'), metal: mat('iron') }, loadout: { clamp: { type: 'lantern_clamp', slide: 0.2 }, butt: 'butt_shells' } }, sawn: { label: 'Sawn-off shotgun', era: 'wartime', params: { barrel: 0.27, stockCut: 1 }, fixed: ['stockCut', 'barrel'] }, over: { label: 'Over-and-under', era: 'modern', params: { layout: 1, barrel: 0.74 }, mats: { metal: mat('silver', '#a9a69e') } } },
  build(c) {
    const { g, p, part, mount, anchor } = c, z0 = 0.075, z1 = z0 + p.barrel, r = 0.0122, over = p.layout === 1, d = 0.0112, y = over ? 0.071 : 0.073, h = over ? 0.062 : 0.046;
    for (const s of [-1, 1]) g.at({ x: over ? 0 : s * d, y: over ? y + s * d : y }, () => barrel(g, [[z0, r * 1.08], [z0 + 0.12, r], [z1, r * 0.92]], 0.0092));
    g.use('barrel'); if (over) g.both(() => g.box(0.0062, y, (z0 + z1) / 2, 0.003, 0.012, p.barrel - 0.002, 0)); g.box(0, over ? y + d + r : y + 0.0085, (z0 + z1) / 2, 0.0068, over ? 0.0045 : 0.007, p.barrel - 0.002, 0.0006); if (!over) g.box(0, y - 0.0085, (z0 + z1) / 2, 0.006, 0.005, p.barrel - 0.002, 0.0006); g.use('metal').sphere(0, (over ? y + d + r : y + 0.0085) + 0.0042, z1 - 0.006, 0.0021);
    g.use('metal').plate([[-0.03, 0.036, 0.004], [z0 + 0.002, 0.034 - (over ? 0.004 : 0), 0.004], [z0 + 0.045, over ? 0.032 : 0.0445, 0.003], [z0 + 0.045, over ? 0.05 : 0.066, 0.002], [z0 + 0.001, over ? 0.05 : 0.066], [z0 + 0.001, y + h * 0.33 + (over ? 0.004 : 0), 0.003], [0.02, y + h * 0.31, 0.008], [-0.03, 0.058, 0.006]], over ? 0.034 : 0.044, { bevel: 0.004, round: true }); g.both(() => { for (const [z, v] of [[0.01, 0.046], [0.05, 0.043]]) g.pin(over ? 0.017 : 0.022, v, z, 0.0032); });
    g.use('stock', { grain: 'z' }).loft([{ t: z0 + 0.044, o: y - (over ? 0.024 : 0.013), w: over ? 0.036 : 0.047, h: 0.03, e: 2.7 }, { t: z0 + 0.12, o: y - (over ? 0.024 : 0.012), w: over ? 0.038 : 0.047, h: 0.03, e: 2.5 }, { t: z0 + Math.min(0.23, p.barrel * 0.8), o: y - (over ? 0.02 : 0.009), w: over ? 0.033 : 0.041, h: 0.022, e: 2.4 }], { round: 0.004 });
    if (p.stockCut) g.use('stock', { grain: 'y' }).limb(spline([v3(0, 0.05, -0.012), v3(0, 0.03, -0.038), v3(0, -0.004, -0.058), v3(0, -0.048, -0.082)], g.low ? 5 : 14), t => ({ w: 0.034 - 0.002 * Math.sin(t * 3), h: 0.042 + 0.004 * t, e: 2.5 }), { normal: v3(0, 0, 1), seg: g.low ? 8 : 20 });
    else { const butt = [{ t: -0.33, o: -0.036, w: 0.038, h: 0.122, e: 2.8 }, { t: -0.24, o: -0.021, w: 0.037, h: 0.1, e: 2.7 }, { t: -0.14, o: 0.001, w: 0.035, h: 0.066, e: 2.5 }, { t: -0.07, o: 0.02, w: 0.033, h: 0.044, e: 2.4 }, { t: -0.02, o: 0.047, w: over ? 0.031 : 0.036, h: 0.042, e: 2.9 }]; g.use('stock', { grain: 'z' }).loft(butt, { steps: 5 }); buttMounts(butt, { shells: 1 }).forEach(mount); g.use('metal').at({ y: -0.036 }, () => g.loft([{ t: -0.335, w: 0.036, h: 0.12, e: 2.8 }, { t: -0.3295, w: 0.0385, h: 0.1225, e: 2.8 }], { linear: true })); }
    g.use('metal').at({ y: y + h * 0.3, z: -0.004 }, () => g.box(0, -0.001, 0, 0.008, 0.0045, 0.04, 0.0012)); triggerGuard(g, 0.066, -0.006, 0.037, 0.028, { w: 0.011, h: 0.0026 }); part('trigger', [-0.002, 0.038, 0.04], b => trigger(b, 'metal', 0.02)); part('trigger_rear', [0.002, 0.038, 0.02], b => trigger(b, 'metal', 0.02));
    if (p.hammers && !over) for (const s of [-1, 1]) part(s < 0 ? 'hammer_right' : 'hammer_left', [s * 0.0185, 0.063, 0.006], b => b.use('metal').at({ rx: -20 }, () => b.plate([[-0.005, -0.012], [0.005, -0.012], [0.004, 0.012, 0.004], [0.0125, 0.021, 0.002], [0.009, 0.0255, 0.002], [-0.002, 0.024, 0.003], [-0.0125, 0.0335, 0.002], [-0.012, 0.0275, 0.002], [-0.0055, 0.014, 0.005]], 0.007, { bevel: 0.0012 })));
    if (!p.stockCut && p.barrel > 0.4) { loop(c, y - (over ? 0.022 : 0.009), z0 + p.barrel * 0.55, 0.012, 'metal'); loop(c, -0.066, -0.25); mount(slingAt(y - 0.022, z0 + p.barrel * 0.55, -0.25, -0.08)); }
    wrapMounts(z0 + Math.min(0.23, p.barrel * 0.8) + 0.03, z1 - 0.05, () => (over ? { w: 0.0255, h: 0.049, o: y + 0.001, e: 2.6 } : { w: 0.0465, h: 0.0275, o: y + 0.0008, e: 2.8 }), { label: 'Around the barrels' }).forEach(mount);
    if (over) mount({ id: 'choke', label: 'Upper choke', kind: 'choke', pos: [0, y + d, z1], host: { r: r * 0.92, bore: 0.0092, twin: 1 } });
    clampMount(z0 + Math.min(0.23, p.barrel * 0.8) + 0.035, z1 - 0.05, over ? { w: 0.025, h: 0.048, o: y + 0.001, e: 2.6 } : { w: 0.0455, h: 0.0265, o: y + 0.0008, e: 2.8 }).forEach(mount); if (p.stockCut) mount(footMount([0, -0.048, -0.082], 0.032, 0.044));
    anchor('muzzle_point', [0, y, z1]); anchor('hand_l_grip', [0, y - 0.026, Math.min(0.34, z0 + p.barrel * 0.5)]); anchor('sight_eye', [0, y + 0.02, -0.12]);
  },
});
