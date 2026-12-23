/** Modern modular rifle: flat-top receiver, handguard with mounting slots, pistol grip, tube for a stock. */
import { mat } from '../materials';
import type { Builder } from '../mesh';
import { recoil, slides } from '../motion';
import { choice, slider, weapon } from '../registry';
import { barrel, BORE, pistolGrip, rail, RAIL_H, SIDE_ROT, sideMounts, trigger, triggerGuard, sidePanel } from '../gunkit';

const Y = BORE, TOP = 0.104, Z0 = -0.054, Z1 = 0.148;

/** slim octagonal handguard with slots, a railed box, or a ribbed round one */
function handguard(g: Builder, kind: number, L: number) {
  const z0 = Z1 + 0.001, z1 = z0 + L;
  if (kind === 1) {
    g.use('guard');
    const w = 0.0165; // half width of the box between the rails
    g.prism([[-w, Y - 0.017, 0.004], [w, Y - 0.017, 0.004], [w, TOP - RAIL_H, 0.004], [-w, TOP - RAIL_H, 0.004]], z0, z1, { bevel: 0.001, holes: [[[-w + 0.003, Y - 0.014], [w - 0.003, Y - 0.014], [w - 0.003, TOP - RAIL_H - 0.003], [-w + 0.003, TOP - RAIL_H - 0.003]]] });
    rail(g, z0, z1, TOP, 'guard');
    g.at({ y: Y, rz: 180 }, () => rail(g, z0 + 0.004, z1 - 0.004, 0.017 + RAIL_H, 'guard'));
    g.both(() => g.at({ y: Y, rz: -90 }, () => rail(g, z0 + 0.004, z1 - 0.004, w + RAIL_H, 'guard')));
    return { side: w + RAIL_H, under: 0.017 + RAIL_H };
  }
  if (kind === 2) {
    g.use('guard', { grain: 'y' });
    const n = g.low ? 0 : Math.floor((L - 0.03) / 0.011), pts: [number, number][] = [[0.012, z0], [0.0235, z0], [0.0255, z0 + 0.004]];
    for (let i = 0; i < n; i++) { const z = z0 + 0.016 + i * 0.011, r = 0.0258 - 0.003 * (i / n); pts.push([r, z], [r, z + 0.006], [r - 0.0022, z + 0.0075], [r - 0.0022, z + 0.0095]); }
    pts.push([0.0225, z1 - 0.006], [0.02, z1], [0.012, z1]);
    g.at({ y: Y }, () => { g.lathe(pts, { ring: true, seg: g.low ? 10 : 24 }); g.use('metal').pipe(z0 - 0.001, z0 + 0.006, 0.0268, 0.012); g.pipe(z1 - 0.002, z1 + 0.003, 0.0215, 0.01); });
    return { side: 0.0235, under: 0.0235 };
  }
  const apo = 0.0222, s = apo * 0.8284 / 2, slots = Math.floor((L - 0.02) / 0.042), pad = (L - slots * 0.042) / 2;
  g.use('guard');
  for (let k = 0; k < 8; k++) {
    const slotted = k !== 2 && !g.low && !(k % 2 && k < 4 && L < 0.2), th = 0.0026;
    const holes = slotted ? Array.from({ length: slots }, (_, i) => { const z = z0 + pad + 0.021 + i * 0.042, h = 0.0034, l = k % 2 ? 0.011 : 0.016; return [[z - l, -h, 0.0033], [z + l, -h, 0.0033], [z + l, h, 0.0033], [z - l, h, 0.0033]] as [number, number, number][]; }) : [];
    g.at({ y: Y, rz: k * 45 }, () => g.at({ x: apo - th / 2 }, () => g.plate([[z0, -s], [z1, -s], [z1, s], [z0, s]], th, { bevel: 0.0005, holes })));
  }
  g.at({ y: Y }, () => { g.pipe(z0, z0 + 0.012, apo - 0.003, 0.0135); g.pipe(z1 - 0.008, z1 - 0.002, apo - 0.003, 0.0135); });
  rail(g, z0, z1, TOP, 'guard');
  g.use('guard').prism([[-0.0079, TOP - RAIL_H - 0.004], [0.0079, TOP - RAIL_H - 0.004], [0.0079, TOP - RAIL_H + 0.0004], [-0.0079, TOP - RAIL_H + 0.0004]], z0, z1, { bevel: 0 });
  g.use('metal'); g.both(() => { for (const z of [z0 + 0.006, z0 + 0.018]) g.pin(apo * 0.92, Y - 0.011, z, 0.0022); });
  return { side: apo, under: apo };
}

weapon({
  id: 'rifle_modern', label: 'Modular rifle', family: 'Long guns', hold: 'gun', socket: 'hand_r_socket', carry: ['back_socket', 'back_l_socket'],
  tags: 'assault carbine soldier military tactical swat marksman',
  params: [
    slider('barrel', 'Barrel', 0.2, 0.62, 0.37, 'mm'), slider('guard', 'Handguard', 0.16, 0.42, 0.3, 'mm'),
    choice('guardType', 'Handguard type', ['Slotted', 'Railed', 'Ribbed polymer']), slider('heavy', 'Barrel weight', 0.8, 1.5, 1, 'x'),
    slider('gripAngle', 'Grip angle', 12, 32, 24, '°'), slider('scale', 'Receiver bulk', 0.95, 1.12, 1, 'x'),
  ],
  slots: {
    metal: { label: 'Receiver', mat: mat('anodised') }, guard: { label: 'Handguard', mat: mat('anodised', '#232527') }, barrel: { label: 'Barrel', mat: mat('parkerized', '#2a2b2a') },
    grip: { label: 'Grip', mat: mat('polymer') }, bolt: { label: 'Bolt', mat: mat('satin', '#6f7276') },
  },
  styles: {
    carbine: { label: 'Patrol carbine', era: 'modern', loadout: { optic: 'red_dot', muzzle: 'flash_hider', mag: 'box_mag', stock: 'stock_collapsible', under: { type: 'foregrip', slide: 0.65 } } },
    tan: { label: 'Desert carbine', era: 'modern', params: { barrel: 0.29, guard: 0.24 }, mats: { metal: mat('paint', '#8f7b5b'), guard: mat('paint', '#94815f'), grip: mat('polymer', '#7a6a50') }, loadout: { optic: 'holo_sight', muzzle: 'suppressor', mag: { type: 'box_mag', mats: { body: mat('polymer', '#7a6a50') } }, stock: { type: 'stock_collapsible', mats: { body: mat('polymer', '#7a6a50') } }, under: { type: 'angled_grip', slide: 0.6 }, left: { type: 'flashlight', slide: 0.95 } } },
    grenadier: { label: 'Grenadier carbine', era: 'modern', loadout: { optic: { type: 'red_dot', slide: 0.7 }, 'optic/behind': 'magnifier', muzzle: 'flash_hider', mag: 'taped_mags', stock: 'stock_collapsible', under: { type: 'launcher_under', slide: 0.45 }, panel: { type: 'tally_marks', params: { count: 7 } } } },
    recon: { label: 'Recon carbine', era: 'modern', mats: { guard: mat('anodised', '#4a4d42') }, loadout: { optic: 'scope_lpvo', 'optic/front': 'lens_cap', muzzle: 'suppressor_hex', mag: 'box_mag', 'mag/foot': 'mag_pull', stock: 'stock_skeleton', under: { type: 'grip_hook', slide: 0.55 }, left: { type: 'laser_slim', slide: 0.95 } } },
    stubby: { label: 'Compact entry carbine', era: 'modern', params: { barrel: 0.27, guard: 0.18 }, loadout: { optic: 'red_dot_closed', muzzle: 'blast_can', mag: 'mag_twin_drum', stock: 'stock_pdw', under: { type: 'grip_skeleton', slide: 0.6 } } },
    marksman: { label: 'Marksman rifle', era: 'modern', params: { barrel: 0.5, guard: 0.38, heavy: 1.25, scale: 1.05 }, mats: { guard: mat('anodised', '#2b2d2c') }, loadout: { optic: { type: 'scope', params: { length: 0.3 } }, muzzle: 'muzzle_brake', mag: { type: 'box_mag', params: { rounds: 20 } }, stock: 'stock_precision', under: { type: 'bipod', slide: 0.95 } } },
    service: { label: 'Cold War service rifle', era: 'coldwar', params: { barrel: 0.49, guard: 0.3, guardType: 2, heavy: 0.85, gripAngle: 26 }, mats: { metal: mat('anodised', '#3a3c3f'), guard: mat('polymer', '#1d1e1f') }, fixed: ['guardType'], loadout: { muzzle: 'flash_hider', mag: { type: 'box_mag', params: { rounds: 20, curve: 0 }, mats: { body: mat('anodised', '#54575a') } }, stock: 'stock_fixed', optic: 'carry_handle' } },
  },
  build({ g, p, part, mount, anchor }) {
    const L = Math.max(p.barrel, p.guard + 0.05), muzzle = Z1 + L, k = p.scale, hw = 0.0178 * k;
    // ---- upper receiver: rounded tube with a rail on top
    g.use('metal');
    g.prism([[-0.0155 * k, 0.0515], [0.0155 * k, 0.0515], [hw, 0.058, 0.002], [hw, 0.083, 0.006], [0.0098, TOP - RAIL_H + 0.0004], [-0.0098, TOP - RAIL_H + 0.0004], [-hw, 0.083, 0.006], [-hw, 0.058, 0.002]], Z0, Z1, { bevel: 0.0012 });
    rail(g, Z0 + 0.004, Z1, TOP);
    // barrel nut and front shoulder
    g.at({ y: Y }, () => g.pipe(Z1 - 0.004, Z1 + 0.002, 0.0195 * k, 0.01));
    // ---- lower receiver
    g.plate([[Z0 - 0.001, 0.0512], [Z0 - 0.004, 0.056, 0.002], [Z0 - 0.004, 0.034, 0.008], [-0.026, 0.026, 0.006], [0.02, 0.025, 0.003], [0.074, 0.027], [0.08, 0.0512]], 0.0255 * k, { bevel: 0.0016 });
    g.plate([[0.0745, -0.006, 0.003], [0.1425, 0.002, 0.003], [0.148, 0.03, 0.003], [0.15, 0.047, 0.003], [0.147, 0.0512], [0.0765, 0.0512]], 0.0318 * k, { bevel: 0.0022 });
    g.both(() => g.plate([[0.082, 0.004, 0.003], [0.137, 0.0105, 0.003], [0.141, 0.032, 0.003], [0.084, 0.032, 0.003]], 0.0338 * k, { bevel: 0.0006 }));
    g.use('dark').box(0, -0.002, 0.108, 0.023, 0.006, 0.058, 0); // inside of the magazine well
    // lower end plate and the threaded ring behind it, where a stock starts
    g.use('metal').at({ y: Y - 0.004 }, () => { g.plate([[Z0 - 0.0055, -0.034, 0.004], [Z0 - 0.002, -0.034, 0.002], [Z0 - 0.002, 0.018, 0.002], [Z0 - 0.0055, 0.018, 0.004]], 0.031, { bevel: 0.001 }); });
    // ---- right side: ejection port, bolt, dust cover, deflector, forward button
    g.right(() => {
      const x = hw + 0.0004;
      g.use('metal').at({ x }, () => g.plate([[0.028, 0.0625, 0.003], [0.108, 0.0625, 0.003], [0.108, 0.0855, 0.003], [0.028, 0.0855, 0.003]], 0.0022, { bevel: 0.0005, holes: [[[0.033, 0.0665, 0.002], [0.103, 0.0665, 0.002], [0.103, 0.082, 0.002], [0.033, 0.082, 0.002]]] }));
      g.use('metal').at({ x: x + 0.0008, y: 0.0615 }, () => { g.rod(0.03, 0.106, 0.0016); g.box(0.0014, -0.0075, 0.068, 0.0016, 0.0145, 0.07, 0.0004, 0); });
      g.plate([[0.012, 0.068], [0.026, 0.07], [0.028, 0.0835], [0.018, 0.084]], hw * 2 + 0.013, { bevel: 0.003, taper: z => (z < 0.018 ? 0.8 : 1) });
      g.at({ x: 0.014, y: 0.079, z: -0.012, ry: 24 }, () => { g.rod(-0.026, 0.012, 0.0062); g.use('bolt').rod(-0.032, -0.025, 0.0046); });
      // magazine release
      g.use('metal').box(x - 0.0005, 0.0385, 0.0735, 0.006, 0.009, 0.013, 0.0012);
    });
    // ---- left side: bolt catch and selector
    g.use('metal').box(0.0165 * k, 0.041, 0.077, 0.006, 0.021, 0.009, 0.0012); g.box(0.0185 * k, 0.0475, 0.079, 0.005, 0.009, 0.014, 0.0012);
    g.both(() => { g.pin(0.0127 * k, 0.0385, -0.012, 0.0046, 0.0012, false); g.at({ x: 0.0145 * k, y: 0.0385, z: -0.012, rx: -8 }, () => g.box(0.0008, 0, 0.009, 0.0032, 0.0062, 0.021, 0.0012)); g.pin(0.0127 * k, 0.0445, -0.042, 0.0034, 0.0012); g.pin(0.0159 * k, 0.0445, 0.143, 0.0034, 0.0012); for (const [z, y] of [[0.012, 0.0375], [0.034, 0.0405]]) g.pin(0.0127 * k, y, z, 0.002, 0.0004); });
    // ---- grip, guard, barrel
    pistolGrip(g, { angle: p.gripAngle, w: 0.0295, d: 0.043, len: 0.104, top: 0.036, fingers: true });
    triggerGuard(g, 0.077, 0.0145, 0.027, 0.029, { slot: 'metal', w: 0.0125, h: 0.0026, square: true });
    const guard = handguard(g, p.guardType, Math.min(p.guard, L - 0.03)), gz = Z1 + Math.min(p.guard, L - 0.03), r = 0.0092 * p.heavy;
    g.at({ y: Y }, () => barrel(g, [[Z1 - 0.01, r * 1.35], [Z1 + 0.05, r * 1.3], [Z1 + 0.06, r * 1.05], [Math.max(Z1 + 0.07, gz - 0.04), r], [muzzle - 0.018, r * 0.92], [muzzle - 0.0175, 0.0064], [muzzle, 0.0064]], 0.003));
    g.use('barrel').at({ y: Y }, () => g.rod(gz - 0.06, gz - 0.035, r * 1.6)); g.at({ y: Y + 0.0165 }, () => g.rod(Z1, gz - 0.045, 0.0028));
    // ---- moving parts
    part('bolt', [-(hw - 0.0024), 0.0742, 0.068], b => b.use('bolt').plate([[-0.034, -0.0072], [0.034, -0.0072], [0.034, 0.0072], [-0.034, 0.0072]], 0.004, { bevel: 0.0004 }), recoil(0.062));
    part('trigger', [0, 0.0275, 0.044], b => trigger(b));
    part('charging_handle', [0, 0.0925, Z0 - 0.002], b => { b.use('metal').box(0, 0, -0.002, 0.012, 0.0075, 0.014, 0.0012); b.plate([[-0.0115, -0.0036, 0.001], [-0.0035, -0.0036, 0.001], [-0.0035, 0.0036, 0.001], [-0.0115, 0.0036, 0.001]], 0.046, { bevel: 0.002 }); }, [slides('pull', [0, 0, -1], 0.07)]);
    // ---- mounts
    mount({ id: 'optic', label: 'Optic rail', kind: 'rail', pos: [0, TOP, 0], range: [Z0 + 0.008, Z1 - 0.002] });
    if (p.guardType !== 2) mount({ id: 'front_rail', label: 'Front top rail', kind: 'rail', pos: [0, TOP, 0], range: [Z1 + 0.004, gz - 0.002] });
    if (p.guardType !== 2) sideMounts(Y, guard, [Z1 + 0.012, gz - 0.008], p.guardType === 1 ? 'rail' : 'slot').forEach(mount);
    else mount({ id: 'under', label: 'Under barrel', kind: 'bayonet', pos: [0, Y - 0.012, gz + 0.06], rot: SIDE_ROT.under, host: { r } });
    mount({ id: 'muzzle', label: 'Muzzle', kind: 'muzzle', pos: [0, Y, muzzle - 0.0145], host: { r: 0.0064, bore: 0.003, out: r } });
    mount({ id: 'mag', label: 'Magazine well', kind: 'mag', pos: [0, -0.002, 0.108], host: { w: 0.0225, d: 0.0585, lean: -6, curve: 0.55 } });
    mount({ id: 'stock', label: 'Stock', kind: 'stock', pos: [0, Y - 0.004, Z0 - 0.0055], host: { r: 0.0145, h: 0.05 } });
    mount(sidePanel(0.0169 * k, 0.0195, 0.111, 0.05, 0.022)); mount({ id: 'sling', label: 'Sling loops', kind: 'sling', pos: [guard.side * 0.8, Y - 0.014, gz - 0.03], host: { dx: 0.0165 - guard.side * 0.8, dy: -0.018, dz: Z0 - 0.002 - gz + 0.03 } });
    if (p.guardType === 2) { // fixed sight post on the gas block
      g.use('barrel').plate([[gz + 0.012, Y - 0.014, 0.003], [gz + 0.046, Y - 0.014, 0.003], [gz + 0.04, Y + 0.016], [gz + 0.026, TOP + 0.034, 0.003], [gz + 0.017, TOP + 0.034, 0.003], [gz + 0.013, Y + 0.02]], 0.014, { bevel: 0.0015, holes: [[[gz + 0.0185, Y + 0.022, 0.002], [gz + 0.032, Y + 0.022, 0.002], [gz + 0.0245, TOP + 0.017, 0.002], [gz + 0.0185, TOP + 0.017, 0.002]]] });
      g.at({ y: Y }, () => g.pipe(gz + 0.011, gz + 0.047, 0.0125, r * 0.9)); g.at({ z: gz + 0.0215 }, () => g.rod(TOP + 0.03, TOP + 0.042, 0.0011, 0.0009, { axis: 'y' }));
      g.at({ z: gz + 0.0215 }, () => g.both(() => g.box(0.0062, TOP + 0.037, 0, 0.0018, 0.012, 0.009, 0.0005)));
      anchor('sight_front', [0, TOP + 0.042, gz + 0.0215]);
    }
    anchor('muzzle_point', [0, Y, muzzle]); anchor('eject_point', [-hw, 0.075, 0.068]); anchor('hand_l_grip', [0, Y - guard.under, Math.min(0.36, gz - 0.05)]);
  },
});
