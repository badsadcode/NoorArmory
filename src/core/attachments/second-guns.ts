/** A second gun under the barrel. The mount faces down (+Y away from the weapon); inside `upright` things are drawn the usual way up, with the rail at y = 0. */
import { mat } from '../materials';
import type { Builder } from '../mesh';
import { slides, turns } from '../motion';
import { attachment, slider } from '../registry';
import { trigger, triggerGuard } from '../gunkit';
import type { Era } from '../types';
import { railClamp } from './optics';

const ERAS: Era[] = ['modern', 'coldwar'], upright = (g: Builder, fn: () => void) => g.at({ rz: 180 }, fn);
const body = { label: 'Body', mat: mat('anodised', '#232527') }, barrel = { label: 'Barrel', mat: mat('anodised', '#2d2f30') }, grip = { label: 'Hand grip', mat: mat('polymer') }, small = { label: 'Small parts', mat: mat('satin', '#77797c') };
/** its own trigger; the action is called `launch`, so that the main gun's Fire clip leaves it alone */
const launch = [turns('launch', [-1, 0, 0], 0.26)];

attachment({
  id: 'launcher_under', label: 'Under-barrel grenade launcher', group: 'Under barrel', fits: ['rail', 'slot'], facing: 'down', eras: ERAS, room: 0.17, length: () => 0.17, gun: { action: 'launcher', feed: 'single', calibre: 'grenade', rounds: 1 },
  params: [slider('barrel', 'Barrel', 0.12, 0.2, 0.15, 'mm')], slots: { body, barrel, grip, small },
  build({ g, p, part, anchor }) {
    const y = -0.041, R = 0.0238, b = -0.045, L = p.barrel; railClamp(g, -0.055, 0.03, 0.01); railClamp(g, 0.062, 0.026, 0.01);
    upright(g, () => {
      g.use('body').plate([[-0.082, -0.0085], [0.08, -0.0085], [0.08, -0.0145, 0.002], [b + 0.004, -0.0155], [b + 0.004, y - 0.022, 0.004], [-0.088, y - 0.02, 0.01], [-0.1, y + 0.012, 0.008]], 0.0215, { bevel: 0.002 });
      g.at({ y }, () => { g.rod(b - 0.03, b + 0.002, R * 0.9, R + 0.0014, { bevel: 0.002 }); }); g.both(() => { g.pin(0.0105, -0.0225, -0.074, 0.0034); g.pin(0.0105, -0.0115, 0.03, 0.0026); });
      triggerGuard(g, -0.05, -0.1, y - 0.015, 0.028, { slot: 'body', w: 0.011, h: 0.003, square: true }); g.use('small').box(0.0115, y + 0.012, -0.06, 0.004, 0.009, 0.016, 0.001);
    });
    part('launch_trigger', [0, -y + 0.0165, -0.078], q => upright(q, () => trigger(q, 'small', 0.02)), launch);
    part('launch_barrel', [0, -y, b], q => {
      q.use('barrel').pipe(0.0005, L, R, R - 0.0042, { bevel: 0.0014, depth: L - 0.012 }); q.pipe(0.001, 0.016, R + 0.0016, R - 0.002); q.pipe(L - 0.012, L, R + 0.0014, R - 0.0036);
      q.use('grip', { pattern: 'ribs', size: 0.0085, grain: 'z' }).pipe(0.026, L * 0.72, R + 0.0042, R - 0.001, { bevel: 0.0018 }); q.use('barrel').box(0, -R - 0.002, L * 0.5, 0.012, 0.008, L * 0.86, 0.001);
    }, [slides('load', [0, 0, 1], 0.08)]);
    // folding leaf sight on the left
    upright(g, () => { g.use('small').at({ x: 0.0125, y: -0.013, z: -0.02 }, () => { g.box(0, 0, 0, 0.005, 0.009, 0.014, 0.0008); g.at({ x: 0.0032 }, () => g.plate([[-0.026, -0.006, 0.001], [0.004, -0.006, 0.001], [0.004, 0.006, 0.001], [-0.026, 0.006, 0.001]], 0.0014, { bevel: 0, holes: [[[-0.022, -0.0035, 0.001], [-0.004, -0.0035, 0.001], [-0.004, 0.0035, 0.001], [-0.022, 0.0035, 0.001]]] })); }); });
    anchor('second_muzzle', [0, -y, b + L]); anchor('hand_l_grip', [0, -y + R, b + L * 0.5]);
  },
});
attachment({
  id: 'shotgun_under', label: 'Under-barrel shotgun', group: 'Under barrel', fits: ['rail', 'slot'], facing: 'down', eras: ['modern'], room: 0.17, length: () => 0.17, gun: { action: 'pump', feed: 'single', calibre: 'shotgun', rounds: 3 },
  params: [slider('barrel', 'Barrel', 0.16, 0.26, 0.2, 'mm')], slots: { body, barrel, grip, small },
  build({ g, p, part, anchor }) {
    const y = -0.0265, r = 0.0122, t = y - 0.0238, b = -0.03, L = p.barrel; railClamp(g, -0.05, 0.03, 0.01); railClamp(g, 0.052, 0.024, 0.0125);
    upright(g, () => {
      g.use('body').plate([[-0.095, -0.0085], [b + 0.004, -0.0085], [b + 0.004, t - 0.0135, 0.003], [-0.06, t - 0.0135, 0.004], [-0.1, t + 0.004, 0.012], [-0.105, -0.022, 0.006]], 0.0275, { bevel: 0.0028 }); g.both(() => { g.pin(0.0136, -0.019, -0.085, 0.0034); g.pin(0.0136, -0.045, -0.055, 0.003); });
      g.right(() => { g.use('small').box(0.0138, y + 0.001, -0.06, 0.0012, 0.013, 0.042, 0.0003); });
      g.at({ y }, () => { g.use('barrel').pipe(b, b + L, r, 0.0093, { bevel: 0.0008, depth: 0.05 }); }); g.at({ y: t }, () => { g.rod(b, b + L * 0.8, 0.0108); g.use('small').rod(b + L * 0.8, b + L * 0.8 + 0.009, 0.0118, 0.0108); });
      g.use('body').at({ y: (y + t) / 2 }, () => g.loft([{ t: b + L * 0.8 - 0.014, w: 0.0275, h: 0.05, e: 2.6 }, { t: b + L * 0.8 - 0.004, w: 0.0275, h: 0.05, e: 2.6 }], { linear: true, round: 0.001 })); g.use('body').box(0, -0.0135, 0.052, 0.013, 0.008, 0.022, 0.001);
      triggerGuard(g, -0.052, -0.098, t - 0.004, 0.0265, { slot: 'body', w: 0.011, h: 0.0028, square: true });
    });
    part('launch_trigger', [0, -t + 0.005, -0.077], q => upright(q, () => trigger(q, 'small', 0.02)), launch);
    part('launch_pump', [0, -t, b + L * 0.43], q => { const h = Math.min(0.048, L * 0.24); q.use('grip', { pattern: 'ribs', size: 0.0075, grain: 'z' }).loft([{ t: -h, w: 0.032, h: 0.028, o: 0.002, e: 3 }, { t: 0, w: 0.035, h: 0.031, o: 0.003, e: 3 }, { t: h, w: 0.032, h: 0.028, o: 0.002, e: 3 }], { round: 0.003 }); }, [slides('load', [0, 0, -1], 0.026)]);
    anchor('second_muzzle', [0, -y, b + L]); anchor('hand_l_grip', [0, -t + 0.018, b + L * 0.43]);
  },
});
