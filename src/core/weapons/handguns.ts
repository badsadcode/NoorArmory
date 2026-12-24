/** Handguns: self-loading pistol, revolver, flintlock pistol. */
import { mat } from '../materials';
import { spline, v3 } from '../mesh';
import { chambers, recoil } from '../motion';
import { choice, slider, weapon } from '../registry';
import { barrel, frontSight, pistolGrip, rail, SIDE_ROT, trigger, triggerGuard, guardCharm } from '../gunkit';
import { footMount, plainMuzzle } from '../oldkit';
import { lockwork } from './long-old';

weapon({
  id: 'pistol', label: 'Self-loading pistol', family: 'Handguns', hold: 'pistol', socket: 'hand_r_socket', carry: ['hip_r_socket', 'hip_l_socket'], tags: 'sidearm police soldier modern service compact',
  params: [slider('slide', 'Slide length', 0.13, 0.24, 0.185, 'mm'), slider('height', 'Slide height', 0.024, 0.034, 0.028, 'mm'), slider('grip', 'Grip length', 0.075, 0.115, 0.1, 'mm'), slider('gripAngle', 'Grip angle', 8, 24, 17, '°'), slider('bevel', 'Slide edges', 0.5, 5, 2.2), choice('frame', 'Frame', ['Polymer with rail', 'Steel, long dust cover', 'Steel, slim']), choice('hammer', 'Hammer', ['Hidden', 'Ring hammer']), choice('cut', 'Slide cut for optic', ['No', 'Yes'])],
  slots: { slide: { label: 'Slide', mat: mat('blued', '#212326') }, frame: { label: 'Frame', mat: mat('polymer') }, grip: { label: 'Grip panels', mat: mat('polymer', '#1e2021') }, barrel: { label: 'Barrel', mat: mat('satin') }, metal: { label: 'Small parts', mat: mat('blued') } },
  styles: {
    service: { label: 'Service pistol', era: 'modern', params: { cut: 1 }, loadout: { mag: 'pistol_mag' } },
    tactical: { label: 'Tactical pistol', era: 'modern', params: { slide: 0.2, cut: 1 }, mats: { slide: mat('paint', '#7d6c50'), frame: mat('polymer', '#75664c'), grip: mat('polymer', '#75664c') }, loadout: { mag: { type: 'pistol_mag', params: { extend: 0.02, base: 1 } }, optic: 'reflex_sight', muzzle: { type: 'suppressor', params: { radius: 0.034, length: 0.15 } }, rail: 'pistol_light' } },
    race: { label: 'Competition pistol', era: 'modern', params: { slide: 0.2, cut: 1 }, mats: { slide: mat('satin', '#8d9196'), frame: mat('polymer', '#2a2d31') }, loadout: { mag: { type: 'pistol_mag', params: { extend: 0.03, base: 1 } }, optic: 'red_dot_closed', muzzle: 'compensator_slide', rail: 'pistol_laser' } },
    compact: { label: 'Compact pistol', era: 'modern', params: { slide: 0.145, grip: 0.082, height: 0.026 }, loadout: { mag: { type: 'pistol_mag', params: { base: 2 } } } },
    steel: { label: 'Wartime steel pistol', era: 'wartime', params: { slide: 0.212, height: 0.025, frame: 2, hammer: 1, gripAngle: 15, bevel: 5 }, mats: { slide: mat('parkerized', '#3a3d3c'), frame: mat('parkerized', '#3a3d3c'), grip: mat('walnut'), metal: mat('parkerized') }, fixed: ['frame', 'hammer', 'cut'], loadout: { mag: { type: 'pistol_mag', mats: { base: mat('parkerized') } } } },
    classic: { label: 'Cold War service pistol', era: 'coldwar', params: { slide: 0.205, frame: 1, hammer: 1, bevel: 3.5 }, mats: { frame: mat('anodised', '#26282b'), grip: mat('polymer', '#17181a') }, fixed: ['frame', 'cut'], loadout: { mag: 'pistol_mag' } },
  },
  build({ g, p, part, mount, anchor }) {
    const h = p.height, y0 = 0.0405, y1 = y0 + h, back = -0.034, front = back + p.slide, bore = y0 + h * 0.58, w = 0.0255, poly = p.frame === 0, b = p.bevel * 0.001;
    // ---- frame
    g.use('frame');
    const dust = p.frame === 2 ? Math.min(front - 0.04, 0.1) : front - 0.012;
    g.plate([[back + 0.002, y0 + 0.001], [back + 0.001, y0 - 0.006, 0.002], [-0.012, 0.024, 0.006], [0.02, 0.024], [0.03, 0.0275], [0.068, 0.0275], [dust - 0.004, 0.027 - (poly ? 0.0012 : 0), 0.002], [dust, y0 - 0.004, 0.002], [dust, y0 + 0.001]], poly ? 0.0268 : 0.0238, { bevel: 0.0016 });
    // beavertail
    g.plate([[-0.05, 0.036, 0.002], [-0.03, 0.022, 0.008], [-0.01, 0.022], [-0.01, y0], [-0.036, y0, 0.004]], 0.021, { bevel: 0.003, round: true });
    if (p.frame === 2) { // steel frame with separate panels
      g.at({ z: -0.012, rx: p.gripAngle }, () => { g.use('frame').loft([{ t: 0.034 - p.grip, w: 0.021, h: 0.05, e: 5 }, { t: 0.0, w: 0.021, h: 0.047, e: 5 }, { t: 0.034, w: 0.021, h: 0.052, e: 5 }], { axis: 'y', steps: 2 }); g.use('grip', { pattern: 'checker', size: 0.0017, grain: 'y' }).both(() => g.at({ x: 0.012 }, () => g.plate([[-0.018, 0.038 - p.grip, 0.003], [0.0175, 0.038 - p.grip, 0.003], [0.0165, 0.012, 0.012], [0.004, 0.022, 0.004], [-0.018, 0.018, 0.004]], 0.0072, { bevel: 0.0026, round: true }))); g.use('metal').both(() => { g.pin(0.0156, 0.01, -0.004, 0.0032); g.pin(0.0156, 0.049 - p.grip, 0, 0.0032); }); });
    } else {
      pistolGrip(g, { slot: 'grip', w: 0.0305, d: 0.047, len: p.grip, angle: p.gripAngle, top: 0.034, pattern: 'stipple', fingers: poly });
    }
    if (p.frame === 0) g.at({ y: 0.0268 - 0.0005, rz: 180 }, () => rail(g, 0.078, Math.max(0.1, dust - 0.006), 0.0035, 'frame'));
    triggerGuard(g, 0.077, 0.013, 0.027, 0.0305, { slot: 'frame', w: poly ? 0.0125 : 0.0095, h: 0.0034, square: poly });
    g.use('metal'); g.box(0.0142, 0.0375, 0.018, 0.003, 0.0055, 0.024, 0.0008); g.box(0.0142, 0.0375, 0.055, 0.0026, 0.005, 0.013, 0.0008); g.both(() => { g.pin(0.0134, 0.034, 0.036, 0.0021, 0.0004, false); g.pin(0.0134, 0.0345, 0.06, 0.0018, 0.0004, false); }); g.box(p.frame === 2 ? 0.0112 : 0.0148, 0.0145, 0.0095, 0.004, 0.0075, 0.0075, 0.001);
    if (p.hammer) g.box(0.0142, 0.0385, -0.018, 0.0032, 0.0062, 0.017, 0.001);
    // ---- slide: its own node, pivot at its back
    part('slide', [0, bore, back], s => {
      const Y0 = y0 + 0.0006 - bore, Y1 = y1 - bore, L = p.slide; s.use('slide');
      const sec = (hw: number, up = 0): [number, number, number?][] => [[-hw, Y0], [hw, Y0], [hw, Y1 - b * 1.2, 0.001], [hw - b, Y1 + up, 0.001], [-hw + b, Y1 + up, 0.001], [-hw, Y1 - b * 1.2, 0.001]];
      const port = 0.062, portL = Math.min(0.036, L * 0.2), hole = Array.from({ length: s.low ? 8 : 18 }, (_, i) => { const a = (i / (s.low ? 8 : 18)) * Math.PI * 2; return [Math.cos(a) * 0.0078, Math.sin(a) * 0.0078] as [number, number]; });
      s.prism(sec(w / 2), 0, L - 0.012, { bevel: 0.0011 }); s.prism(sec(w / 2 - 0.00005), L - 0.0125, L, { bevel: 0.0009, holes: [hole] });
      // the barrel shows in the ejection port: a block that stands a hair proud on top and on the right
      const q = 0.00035, lowEdge = Y0 + h * 0.42; s.use('barrel').prism([[0.0045, Y1 - 0.004], [0.0045, Y1 + q], [-w / 2 + b, Y1 + q], [-w / 2 - q, Y1 - b * 1.2], [-w / 2 - q, lowEdge], [-w / 2 + 0.004, lowEdge]], port, port + portL, { bevel: 0.0002 });
      s.use('slide', { pattern: 'serrate', size: 0.0036, grain: 'z' }); s.both(() => { s.at({ x: w / 2 }, () => { s.plate([[0.007, Y0 + 0.003], [0.036, Y0 + 0.003], [0.039, Y1 - b * 1.4 - 0.001], [0.01, Y1 - b * 1.4 - 0.001]], 0.0011, { bevel: 0.0003 }); if (p.frame === 0 && L > 0.16) s.plate([[L - 0.034, Y0 + 0.003], [L - 0.013, Y0 + 0.003], [L - 0.01, Y1 - b * 1.4 - 0.001], [L - 0.031, Y1 - b * 1.4 - 0.001]], 0.0011, { bevel: 0.0003 }); }); });
      s.use('metal'); s.prism([[-0.0095, Y1 - 0.001], [0.0095, Y1 - 0.001], [0.0085, Y1 + 0.0062, 0.001], [0.0016, Y1 + 0.0062], [0.0016, Y1 + 0.0028], [-0.0016, Y1 + 0.0028], [-0.0016, Y1 + 0.0062], [-0.0085, Y1 + 0.0062, 0.001]], 0.005, 0.0125, { bevel: 0.0005 }); s.plate([[L - 0.019, Y1 - 0.0005], [L - 0.009, Y1 - 0.0005], [L - 0.0105, Y1 + 0.0052], [L - 0.0135, Y1 + 0.0055]], 0.0034, { bevel: 0.0004 });
      s.right(() => s.box(w / 2 + 0.0002, Y0 + h * 0.62, port - 0.014, 0.0016, 0.0048, 0.027, 0.0005));
    }, recoil(Math.min(0.046, p.slide * 0.23)));
    const muzzle = front + (p.slide > 0.19 && p.cut ? 0.014 : 0.0022);
    part('barrel', [0, bore, front], s => barrel(s, [[-0.05, 0.0074], [muzzle - front, 0.0074]], 0.0046));
    if (p.frame === 2) g.use('metal').at({ y: y0 - 0.0032 }, () => g.rod(front - 0.012, front + 0.001, 0.0062)); else g.use('metal').at({ y: y0 - 0.001 }, () => g.rod(front - 0.02, front - 0.0015, 0.0036));
    part('trigger', [0, 0.028, 0.05], s => trigger(s, 'metal', 0.0235));
    if (p.hammer) part('hammer', [0, y0 + 0.002, back + 0.002], s => { s.use('metal').at({ rx: -22 }, () => s.plate([[-0.004, -0.004], [0.005, -0.004], [0.004, 0.0145], [-0.001, 0.0225, 0.004], [-0.0085, 0.021, 0.004], [-0.0085, 0.0125, 0.004]], 0.0072, { bevel: 0.0008, holes: [[[-0.0055, 0.0145, 0.0015], [-0.0012, 0.0145, 0.0015], [-0.0012, 0.0185, 0.0015], [-0.0055, 0.0185, 0.0015]]] })); });
    // ---- mounts
    const A = p.gripAngle * Math.PI / 180, end = 0.034 - p.grip; // foot of the grip, following its lean
    mount({ id: 'mag', label: 'Magazine', kind: 'mag_pistol', pos: [0, Math.cos(A) * (end - 0.002), -0.012 + Math.sin(A) * (end - 0.002)], host: { w: 0.0205, d: 0.036, lean: p.gripAngle } }); mount(guardCharm(-0.0035, 0.056, poly ? 0.0125 : 0.0095, 0.0034));
    mount({ id: 'muzzle', label: 'Muzzle', kind: 'muzzle', pos: [0, bore, muzzle - 0.002], host: { r: 0.0074, bore: 0.0046, pistol: 1 } });
    if (p.frame) mount(footMount([0, Math.cos(A) * (end + 0.006), -0.012 + Math.sin(A) * (end + 0.006)], 0.021, 0.046));
    if (p.frame === 0) mount({ id: 'rail', label: 'Dust-cover rail', kind: 'pistol_rail', pos: [0, 0.0233, 0.078], rot: SIDE_ROT.under, range: [0.002, Math.max(0.024, dust - 0.084)] });
    if (p.cut) mount({ id: 'optic', label: 'Slide optic', kind: 'slide_cut', pos: [0, y1 - 0.0004, back + 0.036], host: { slide: 1 } });
    anchor('muzzle_point', [0, bore, muzzle]); anchor('eject_point', [-w / 2, y1 - 0.006, back + 0.075]); anchor('hand_l_grip', [0.02, 0, 0.012]); anchor('sight_eye', [0, y1 + 0.006, -0.35]);
  },
});

weapon({
  id: 'revolver', label: 'Revolver', family: 'Handguns', hold: 'pistol', socket: 'hand_r_socket', carry: ['hip_r_socket', 'hip_l_socket'], tags: 'western cowboy detective police sidearm',
  params: [slider('barrel', 'Barrel', 0.05, 0.25, 0.13, 'mm'), slider('cylinder', 'Cylinder', 0.85, 1.2, 1, 'x'), choice('rounds', 'Chambers', ['Five', 'Six', 'Seven'], 1), choice('underlug', 'Under the barrel', ['Ejector rod', 'Half lug', 'Full lug']), choice('gripShape', 'Grip', ['Plough handle', 'Target', 'Round butt']), choice('top', 'Top strap', ['Closed', 'Ventilated rib'])],
  slots: { metal: { label: 'Frame', mat: mat('blued') }, cylinder: { label: 'Cylinder', mat: mat('blued') }, barrel: { label: 'Barrel', mat: mat('blued') }, grip: { label: 'Grip', mat: mat('walnut') }, small: { label: 'Trigger & hammer', mat: mat('casehard') } },
  styles: {
    frontier: { label: 'Frontier revolver', era: 'frontier', params: { barrel: 0.14, gripShape: 0, underlug: 0 }, mats: { metal: mat('casehard') }, fixed: ['underlug', 'gripShape', 'top'] },
    cavalry: { label: 'Carbine revolver', era: 'frontier', params: { barrel: 0.22, gripShape: 0, underlug: 0 }, mats: { metal: mat('brass', '#a9803f') }, fixed: ['underlug', 'gripShape', 'top'], loadout: { foot: 'stock_pistol' } },
    service: { label: 'Police revolver', era: 'wartime', params: { barrel: 0.1, underlug: 1, gripShape: 2 }, fixed: ['underlug'] },
    magnum: { label: 'Magnum revolver', era: 'modern', params: { barrel: 0.16, cylinder: 1.14, underlug: 2, gripShape: 1, top: 1 }, mats: { metal: mat('satin'), cylinder: mat('satin'), barrel: mat('satin'), grip: mat('rubber'), small: mat('satin') }, fixed: ['underlug'] },
    snub: { label: 'Pocket revolver', era: 'coldwar', params: { barrel: 0.052, rounds: 0, underlug: 1, gripShape: 2, cylinder: 0.92 }, fixed: ['barrel'] },
  },
  build({ g, p, part, mount, anchor }) {
    const c = p.cylinder, R = 0.0195 * c, Lc = 0.041 * c, z0 = 0.013, z1 = z0 + Lc, bore = 0.07, cy = bore - R * 0.62, top = bore + 0.0105, n = 5 + p.rounds, end = z1 + 0.004 + p.barrel, t = 0.0165;
    // ---- frame around the cylinder window
    g.use('metal').plate([[-0.028, 0.03, 0.006], [-0.012, 0.02, 0.008], [0.03, 0.019], [z1 + 0.005, 0.0225, 0.003], [z1 + 0.012, cy - R * 0.55, 0.003], [z1 + 0.012, top - 0.0005, 0.002], [z0 - 0.01, top, 0.003], [-0.018, top - 0.009, 0.006], [-0.028, 0.046, 0.008]], t, { bevel: 0.0024, holes: [[[z0 - 0.0008, cy - R - 0.0025, 0.002], [z1 + 0.0012, cy - R - 0.0025, 0.002], [z1 + 0.0012, bore + 0.0062, 0.002], [z0 - 0.0008, bore + 0.0062, 0.002]]] });
    g.both(() => { g.pin(t / 2, 0.034, -0.006, 0.0032); g.pin(t / 2, 0.026, 0.03, 0.0026); g.pin(t / 2, 0.052, -0.012, 0.0024); });
    g.use('metal').at({ x: 0 }, () => g.both(() => g.at({ x: t / 2 - 0.001, y: cy, z: z0 - 0.004 }, () => g.lathe([[0, -0.004], [R * 0.96, -0.004], [R * 0.98, 0], [R * 0.94, 0.0028], [0, 0.0028]], { squash: 0.5 })))); // recoil shields
    if (p.top) for (let i = 0, k = Math.floor(p.barrel / 0.02); i < k; i++) g.use('barrel').box(0, top - 0.0005, z1 + 0.02 + i * 0.02, 0.0062, 0.0062, 0.007, 0.0004);
    // ---- barrel
    g.at({ y: bore }, () => barrel(g, [[z1 + 0.001, 0.0092], [z1 + 0.016, 0.0092], [z1 + 0.018, 0.0086], [end, p.underlug === 2 ? 0.0088 : 0.0079]], 0.0047));
    g.use('barrel'); if (p.top) g.box(0, top + 0.0032, (z1 + end) / 2, 0.0064, 0.0028, end - z1 - 0.004, 0.0004);
    if (p.underlug === 0) { g.right(() => g.at({ x: 0.0072, y: bore - 0.0125 }, () => { g.rod(z1 + 0.008, Math.min(end - 0.01, z1 + 0.1), 0.0042); g.box(0.0045, 0, Math.min(end - 0.016, z1 + 0.088), 0.005, 0.007, 0.01, 0.0012); })); g.right(() => g.at({ x: t / 2 + 0.0012, y: cy, z: z0 - 0.008 }, () => g.box(0, 0, 0, 0.0036, 0.021, 0.011, 0.0015))); }
    else g.plate([[z1 + 0.006, bore - 0.004], [z1 + 0.006, bore - 0.019, 0.004], [p.underlug === 2 ? end - 0.002 : z1 + 0.006 + Math.min(p.barrel * 0.7, 0.05), bore - 0.019, 0.005], [p.underlug === 2 ? end - 0.0005 : z1 + 0.012 + Math.min(p.barrel * 0.75, 0.056), bore - 0.004]], 0.0118, { bevel: 0.0026, round: true });
    if (p.underlug) g.use('metal').box(t / 2 + 0.0012, bore - 0.004, z0 - 0.013, 0.003, 0.0085, 0.013, 0.0012);
    frontSight(g, end - 0.009, bore + (p.top ? 0.0143 : 0.0075), 0.0088, { slot: 'barrel' }); g.use('metal'); if (p.top) g.box(0, top + 0.0035, -0.004, 0.011, 0.0075, 0.012, 0.001);
    // ---- grip
    const G = [[0.036, 0.04, 0.052, 0.04], [0.036, 0.046, 0.05, 0.036], [0.033, 0.041, 0.043, 0.036]][p.gripShape], len = [0.088, 0.105, 0.078][p.gripShape];
    g.use('grip', { grain: 'y', ...(p.gripShape === 1 ? { pattern: 'stipple' as const, size: 0.0016 } : {}) }).at({ y: 0.036, z: -0.022 }, () => g.loft([{ t: -len, o: -0.031, w: G[0], h: G[2] * 0.86, e: 2.7 }, { t: -len * 0.82, o: -0.028, w: G[0] * 0.97, h: G[2] * 0.86, e: 2.6 }, { t: -len * 0.5, o: -0.0135, w: G[0] * 0.88, h: G[1] * 0.9, e: 2.5 }, { t: -len * 0.24, o: -0.0025, w: G[0] * 0.8, h: G[3] * 0.94, e: 2.6 }, { t: 0.004, o: 0.0055, w: 0.022, h: 0.036, e: 3.4 }], { axis: 'y', round: 0.003, steps: 5 }));
    if (p.gripShape === 0) g.use('metal').both(() => g.pin(0.0155, 0.0, -0.032, 0.0028));
    triggerGuard(g, 0.062, 0.004, 0.0205, 0.027, { w: 0.0085, h: 0.0028 });
    // ---- moving parts
    part('cylinder', [0, cy, z0], s => {
      const back = Lc * 0.36, m = s.low ? 4 : 10, fl = 0.0042 * c, fluted: [number, number][] = []; // front two thirds carry a flute between every two chambers
      for (let i = 0; i < n * m; i++) { const k = (i % m) / m, a = ((i / m + 0.5) / n) * Math.PI * 2 + Math.PI / 2, d = Math.min(k, 1 - k) * 2, r = R - fl * Math.max(0, 1 - (d / 0.42) ** 2); fluted.push([Math.cos(a) * r, Math.sin(a) * r]); }
      s.use('cylinder').lathe([[0, 0], [R - 0.0008, 0], [R, 0.0008], [R, back], [R - 0.0004, back + 0.0006], [R - fl, back + 0.004], [0, back + 0.004]], { seg: n * m }); s.prism(fluted, back, Lc, { bevel: 0.0008 });
      s.use('dark'); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.PI / 2, q = R * 0.63; s.at({ x: Math.cos(a) * q, y: Math.sin(a) * q }, () => { s.use('dark').rod(Lc - 0.002, Lc + 0.00012, 0.0049, 0.0049, { bevel: 0, seg: 12 }); s.use('cylinder').pipe(Lc - 0.002, Lc + 0.0003, 0.0056, 0.0048, { bevel: 0 }); }); }
      s.use('small').rod(Lc, Lc + 0.0035, 0.0042);
    }, chambers(n));
    part('hammer', [0, 0.05, -0.016], s => { s.use('small').at({ rx: -8 }, () => { s.plate([[-0.005, -0.008], [0.008, -0.008], [0.0095, 0.012], [0.0105, 0.0235, 0.002], [0.003, 0.0225, 0.003], [-0.006, 0.0255, 0.003], [-0.0145, 0.0305, 0.002], [-0.0135, 0.026, 0.003], [-0.004, 0.0135, 0.005]], 0.0074, { bevel: 0.001 }); }); });
    part('trigger', [0, 0.0215, 0.034], s => trigger(s, 'small', 0.0225));
    mount(guardCharm(-0.0065, 0.036, 0.0085, 0.0028)); mount(footMount([0, 0.036 - len * 0.93, -0.0525], G[0], G[2] * 0.86)); if (p.top || p.underlug === 2) mount({ id: 'optic', label: 'Top strap', kind: 'drilled', pos: [0, top - 0.0008 + (p.top ? 0.005 : 0), (z0 + z1) / 2 + 0.01], host: { len: 0.07 } });
    anchor('muzzle_point', [0, bore, end]); anchor('hand_l_grip', [0.02, 0, 0.012]); anchor('sight_eye', [0, top + 0.006, -0.35]);
  },
});

weapon({
  id: 'flintlock_pistol', label: 'Muzzle-loading pistol', family: 'Handguns', hold: 'pistol', socket: 'hand_r_socket', carry: ['hip_r_socket', 'hip_l_socket'], tags: 'pirate historical duel musketeer',
  params: [slider('barrel', 'Barrel', 0.12, 0.34, 0.24, 'mm'), slider('bore', 'Barrel thickness', 0.8, 1.4, 1, 'x'), choice('shape', 'Barrel shape', ['Round', 'Octagonal', 'Flared']), choice('lock', 'Lock', ['Flintlock', 'Percussion'])],
  slots: { barrel: { label: 'Barrel', mat: mat('satin', '#84878a') }, stock: { label: 'Stock', mat: mat('walnut') }, lock: { label: 'Lock', mat: mat('casehard') }, brass: { label: 'Furniture', mat: mat('brass') } },
  styles: {
    pirate: { label: 'Sea-service pistol', era: 'gunpowder', params: {} },
    duel: { label: 'Duelling pistol', era: 'gunpowder', params: { shape: 1, barrel: 0.25, bore: 0.95 }, mats: { barrel: mat('blued'), brass: mat('silver'), stock: mat('walnut', '#4a2716') } },
    blunder: { label: 'Flared boarding pistol', era: 'gunpowder', params: { shape: 2, barrel: 0.2, bore: 1.2 }, mats: { barrel: mat('brass') }, fixed: ['shape'] },
    percussion: { label: 'Percussion pistol', era: 'frontier', params: { shape: 1, lock: 1, barrel: 0.18 }, mats: { barrel: mat('damascus', '#6d6862') }, fixed: ['lock'] },
  },
  build(c) {
    const { g, p, anchor, mount } = c, y = 0.063, k = p.bore, z0 = 0.004, z1 = z0 + p.barrel, r = 0.0115 * k;
    g.at({ y }, () => { if (p.shape === 2) barrel(g, [[z0, r * 1.1], [z0 + p.barrel * 0.55, r * 0.92], [z0 + p.barrel * 0.8, r * 1.15], [z1 - 0.006, r * 1.95], [z1, r * 2.1]], r * 1.7); else barrel(g, [[z0, r * 1.12], [z0 + p.barrel * 0.4, r], [z1 - 0.008, r * 0.86], [z1 - 0.0078, r * 0.95], [z1, r * 0.95]], r * 0.62, 'barrel', p.shape ? 8 : undefined); });
    // stock: forend under the barrel, then one long curve down into the butt
    const f = z0 + p.barrel * (p.shape === 2 ? 0.55 : 0.86); g.use('stock', { grain: 'z' }).loft([{ t: -0.02, o: y - 0.019, w: 0.028, h: 0.04, e: 2.7 }, { t: 0.02, o: y - 0.014, w: 0.031, h: 0.034, e: 3 }, { t: 0.08, o: y - 0.011, w: 0.029, h: 0.026, e: 3 }, { t: f, o: y - 0.007 - (r - 0.0115) * 0.5, w: 0.0245, h: 0.0215, e: 2.6 }], { round: 0.003 });
    const pts = spline([v3(0, y - 0.016, 0.004), v3(0, y - 0.021, -0.022), v3(0, 0.017, -0.041), v3(0, -0.022, -0.056), v3(0, -0.058, -0.064)], g.low ? 7 : 20); g.use('stock', { grain: 'y' }).limb(pts, t => ({ w: 0.0285 - 0.004 * Math.sin(t * Math.PI) + 0.006 * Math.max(0, t - 0.7) / 0.3, h: 0.036 - 0.005 * Math.sin(t * Math.PI) + 0.004 * t, e: 2.4 }), { normal: v3(0, 0, 1), seg: g.low ? 8 : 20 });
    g.use('brass').at({ y: -0.066, z: -0.0665, rx: 12 }, () => { g.lathe([[0, -0.0135], [0.008, -0.013], [0.0165, -0.008], [0.0205, 0.001], [0.0195, 0.0085], [0.0165, 0.0115], [0, 0.0115]], { axis: 'y', squash: 0.9 }); });
    for (const q of [0.45, 0.8]) if (p.shape !== 2 || q < 0.5) g.at({ y: y - 0.009 }, () => g.use('brass').loft([{ t: z0 + p.barrel * q - 0.005, w: 0.0285, h: 0.028, e: 2.8 }, { t: z0 + p.barrel * q + 0.005, w: 0.028, h: 0.0275, e: 2.8 }], { linear: true, round: 0.0008 }));
    g.use('stock').at({ y: y - 0.0215 }, () => { g.use('barrel').rod(z0 + p.barrel * 0.4, f + 0.012, 0.0032); });
    triggerGuard(g, 0.062, -0.004, 0.036, 0.026, { slot: 'brass', w: 0.011, h: 0.0022 }); lockwork(c, { y, z: 0.012, x: 0.0148, s: 0.82, percussion: p.lock === 1, lock: 'lock' });
    c.part('trigger', [0, 0.037, 0.03], s => trigger(s, 'lock', 0.02));
    if (p.shape !== 2) { mount({ id: 'under', label: 'Bayonet lug', kind: 'bayonet', pos: [0, y - 0.012, z1 - 0.035], rot: SIDE_ROT.under, host: { r: r * 0.93 } }); mount(plainMuzzle(y, z1, r * 0.95, r * 0.62)); }
    mount(footMount([0, -0.066, -0.0665], 0.036, 0.04)); if (!p.lock) mount({ id: 'lock', label: 'Over the lock', kind: 'lock', pos: [0, y, 0.012], host: { s: 0.82, tail: 0.046 } });
    anchor('muzzle_point', [0, y, z1]); anchor('hand_l_grip', [0.02, 0, 0.012]);
  },
});
