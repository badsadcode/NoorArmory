/** More for the muzzle: silencers, brakes, compensators, and the shotgun's own. Origin at the shoulder of the thread, +Z forward; host: r = radius of the thread, bore = radius of the hole. */
import { mat } from '../materials';
import type { Builder, P2 } from '../mesh';
import { attachment, choice, slider } from '../registry';
import type { Era } from '../types';
import { circle } from './optics';

const RECENT: Era[] = ['modern', 'coldwar'], steel = { label: 'Body', mat: mat('parkerized', '#222323') }, can = { label: 'Body', mat: mat('anodised', '#202224') };
type Host = Record<string, number>;
const hole = (g: Builder, r: number) => [circle(r, 0, g.low ? 8 : 16)];
/** the inside of every silencer: a hollow tube that takes the thread, closed in front except for the bore */
function core(g: Builder, h: Host, L: number, r: number, slot = 'body') { const b = h.bore * 1.5 + 0.0005; g.use(slot, { grain: 'z' }).pipe(0, L - 0.002, r, h.r * 0.98, { bevel: 0.0008 }); g.pipe(L - 0.012, L, r * 0.93, b, { bevel: 0.0008 }); }
/** ribs in a ring, from z0 to z1 */
const staves = (g: Builder, z0: number, z1: number, r: number, wall: number, n: number, share: number) => { for (let i = 0; i < n; i++) g.at({ rz: i / n * 360 }, () => g.box(r - wall / 2, 0, (z0 + z1) / 2, wall, 2 * Math.PI * r / n * share, z1 - z0 + 0.0006, 0)); };

attachment({
  id: 'suppressor_hex', label: 'Six-sided silencer', group: 'Muzzle', fits: ['muzzle'], eras: ['modern'], params: [slider('length', 'Length', 0.1, 0.22, 0.155, 'mm'), slider('radius', 'Diameter', 0.034, 0.05, 0.041, 'mm'), slider('parts', 'Sections', 1, 7, 4, undefined, 1)], slots: { body: can, core: { label: 'Inner tube', mat: mat('satin', '#5a5148') } },
  build({ g, p, host, anchor }) {
    const L = p.length, r = Math.max(p.radius / 2, host.r * 1.6), n = Math.round(p.parts), a = 0.016, step = (L - a - 0.003) / n, six = Array.from({ length: 6 }, (_, i): P2 => [Math.cos(i * Math.PI / 3) * r, Math.sin(i * Math.PI / 3) * r, 0.002]);
    core(g, host, L, r * 0.79, 'core'); g.use('body', { pattern: 'checker', size: 0.0018 }).pipe(0.0015, 0.0125, r * 0.86, r * 0.7);
    g.use('body', { grain: 'z' }); for (let i = 0; i < n; i++) g.prism(six, a + step * i, a + step * (i + 1) - (i < n - 1 ? 0.0032 : 0), { bevel: 0.0014, holes: hole(g, r * 0.74) }); anchor('muzzle_point', [0, 0, L]);
  },
});
attachment({
  id: 'suppressor_vented', label: 'Shrouded silencer', group: 'Muzzle', fits: ['muzzle'], eras: ['modern'], params: [slider('length', 'Length', 0.11, 0.24, 0.17, 'mm'), slider('radius', 'Diameter', 0.034, 0.05, 0.042, 'mm'), slider('rows', 'Rows of slots', 1, 4, 3, undefined, 1)], slots: { body: can, core: { label: 'Inner tube', mat: mat('satin', '#7a6048') } },
  build({ g, p, host, anchor }) {
    const L = p.length, r = Math.max(p.radius / 2, host.r * 1.7), n = Math.round(p.rows), wall = 0.0022, a = 0.014, b = L - 0.012, bar = 0.008, step = (b - a - bar) / n; core(g, host, L, r - wall - 0.0016, 'core');
    g.use('body', { grain: 'z' }).pipe(0.002, a + bar, r, host.r * 1.2, { bevel: 0.0014 }); for (let i = 0; i < n; i++) { staves(g, a + bar + step * i, a + step * (i + 1), r * 0.996, wall, g.low ? 6 : 8, 0.52); g.pipe(a + step * (i + 1), a + step * (i + 1) + bar, r, r - wall - 0.002, { bevel: 0.0006 }); } anchor('muzzle_point', [0, 0, L]);
  },
});
attachment({
  id: 'suppressor_compact', label: 'Short silencer', group: 'Muzzle', fits: ['muzzle'], eras: ['modern', 'coldwar', 'wartime'], params: [slider('length', 'Length', 0.055, 0.12, 0.085, 'mm'), slider('radius', 'Diameter', 0.026, 0.042, 0.032, 'mm'), choice('top', 'Top', ['Round', 'Flat'])], slots: { body: can, cap: { label: 'End caps', mat: mat('satin', '#66686b') } },
  build({ g, p, host, anchor }) {
    const L = p.length, r = Math.max(p.radius / 2, host.r * 1.45), n = g.low ? 12 : 28, flat = Array.from({ length: n }, (_, i): P2 => { const t = i / n * Math.PI * 2; return [Math.cos(t) * r, Math.min(Math.sin(t) * r, r * 0.74)]; });
    core(g, host, L, r * 0.72, 'cap'); g.use('body', { grain: 'z' }); if (p.top) g.prism(flat, 0.0135, L - 0.006, { bevel: 0.0012, holes: hole(g, r * 0.68) }); else { g.pipe(0.0135, L - 0.006, r, r * 0.68, { bevel: 0.0014 }); for (const z of [0.3, 0.42, 0.54]) g.pipe(L * z, L * z + 0.003, r + 0.0006, r * 0.8); }
    g.use('cap', { pattern: 'checker', size: 0.0016 }).pipe(0.001, 0.0125, r * 0.93, r * 0.66); g.use('cap').pipe(L - 0.0068, L - 0.001, r * 0.9, r * 0.6, { bevel: 0.0012 }); anchor('muzzle_point', [0, 0, L]);
  },
});
attachment({
  id: 'brake_chevron', label: 'Swept muzzle brake', group: 'Muzzle', fits: ['muzzle'], eras: RECENT, params: [slider('length', 'Length', 0.05, 0.11, 0.074, 'mm'), slider('wings', 'Wings', 1, 4, 3, undefined, 1), slider('width', 'Width', 0.8, 1.3, 1, 'x')], slots: { body: steel },
  build({ g, p, host, anchor }) {
    const L = p.length, r = Math.max(0.0095, host.r * 1.36), W = r * 2.05 * p.width, n = Math.round(p.wings), H = r * 1.7, step = (L - 0.02) / n, t = Math.min(0.009, step * 0.62), lean = (W - r) * 0.55; g.use('body');
    g.pipe(0, L, r, host.r * 0.98, { bevel: 0.001 }); g.pipe(L - 0.008, L - 0.0006, r * 0.94, host.bore * 1.4); g.box(0, r * 0.93, L * 0.55, r * 0.9, r * 0.34, L * 0.72, 0.0006);
    for (let i = 0; i < n; i++) { const z = 0.018 + step * i + step - t - 0.001; g.both(() => g.at({ rz: 90 }, () => g.plate([[z, -r * 0.8], [z + t, -r * 0.8], [z + t - lean, -W, 0.001], [z - lean, -W, 0.001]], H, { bevel: 0.001 }))); }
    anchor('muzzle_point', [0, 0, L]);
  },
});
attachment({
  id: 'compensator', label: 'Top-ported compensator', group: 'Muzzle', fits: ['muzzle'], eras: RECENT, params: [slider('length', 'Length', 0.035, 0.08, 0.052, 'mm'), slider('ports', 'Ports', 1, 4, 3, undefined, 1)], slots: { body: steel },
  build({ g, p, host, anchor }) { ported(g, host, p.length, Math.round(p.ports), Math.max(0.0112, host.r * 1.5), Math.max(0.0112, host.r * 1.5), Math.max(0.0112, host.r * 1.5)); anchor('muzzle_point', [0, 0, p.length]); },
});
/** block with a channel open to the top and bars across it; w = half width, up and down from the bore */
function ported(g: Builder, host: Host, L: number, n: number, w: number, up: number, down: number, back = 0) {
  const c = host.r * 0.8, a = 0.013, bar = 0.0042, step = (L - a - bar) / n; g.use('body').prism([[-w, -down, 0.0035], [w, -down, 0.0035], [w, up, 0.003], [-w, up, 0.003]], back, a + 0.0004, { bevel: 0.001, holes: hole(g, host.r * 0.98) });
  g.prism([[-w, -down, 0.0035], [w, -down, 0.0035], [w, up, 0.003], [c, up], [c, -c], [-c, -c], [-c, up], [-w, up, 0.003]], a, L - bar + 0.0004, { bevel: 0.001 }); g.prism([[-w, -down, 0.0035], [w, -down, 0.0035], [w, up, 0.003], [-w, up, 0.003]], L - bar, L, { bevel: 0.001, holes: hole(g, host.bore * 1.4) }); for (let i = 1; i < n; i++) { const y = host.bore * 1.35; g.box(0, (y + up - 0.0006) / 2, a + step * i + bar / 2, c * 2 + 0.002, up - 0.0006 - y, bar, 0.0003); }
}
attachment({
  id: 'compensator_slide', label: 'Slide-width compensator', group: 'Muzzle', fits: ['muzzle'], eras: ['modern'], when: h => h.pistol === 1, params: [slider('length', 'Length', 0.022, 0.05, 0.032, 'mm'), slider('ports', 'Ports', 1, 3, 2, undefined, 1)], slots: { body: can },
  build({ g, p, host, anchor }) { const L = p.length, w = 0.0128; ported(g, host, L, Math.round(p.ports), w, 0.0118, 0.019, -0.0085); g.both(() => { for (let i = 0; i < 3; i++) g.at({ x: w - 0.0002, y: -0.005, z: i * 0.0046, rx: 18 }, () => g.box(0, 0, 0, 0.0012, 0.014, 0.0018, 0.0003)); }); anchor('muzzle_point', [0, 0, L]); },
});
attachment({
  id: 'blast_can', label: 'Forward blast can', group: 'Muzzle', fits: ['muzzle'], eras: ['modern'], params: [slider('length', 'Length', 0.045, 0.09, 0.062, 'mm'), slider('radius', 'Diameter', 0.03, 0.042, 0.035, 'mm')], slots: { body: can },
  build({ g, p, host, anchor }) {
    const L = p.length, r = Math.max(p.radius / 2, host.r * 1.7); g.use('body', { grain: 'z' }).lathe([[host.r * 0.98, 0], [r * 0.7, 0], [r * 0.74, 0.001], [r * 0.74, 0.011], [r, 0.016], [r, L - 0.001], [r - 0.001, L], [r - 0.002, L], [r - 0.0026, L - 0.002], [r - 0.0026, 0.024], [host.r * 1.1, 0.018], [host.r * 0.98, 0.016]], { ring: true });
    g.pipe(0, 0.02, host.r * 1.4, host.r * 0.97, { bevel: 0.0006 }); for (let i = 0; i < 3; i++) g.pipe(0.022 + i * 0.0065, 0.0255 + i * 0.0065, r + 0.0011, r - 0.0012, { bevel: 0.0005 }); g.pipe(L - 0.007, L - 0.002, r + 0.0011, r - 0.0012, { bevel: 0.0005 }); anchor('muzzle_point', [0, 0, L]);
  },
});
attachment({
  id: 'flash_cone', label: 'Conical flash hider', group: 'Muzzle', fits: ['muzzle'], eras: ['wartime', 'coldwar'], params: [slider('length', 'Length', 0.05, 0.12, 0.078, 'mm'), slider('flare', 'Width in front', 0.024, 0.045, 0.034, 'mm')], slots: { body: steel },
  build({ g, p, host, anchor }) { const L = p.length, a = host.r * 1.32, b = Math.max(p.flare / 2, a), k = 0.0012; g.use('body', { grain: 'z' }).lathe([[host.r * 0.98, 0], [a, 0], [a, 0.02], [b, L - 0.0008], [b - 0.0004, L], [b - k, L], [a - k * 0.6, 0.0225], [host.r * 0.98, 0.019]], { ring: true }); g.pipe(0.004, 0.011, a + 0.0015, a - 0.0008); g.box(0, -a - 0.002, 0.0075, 0.008, 0.006, 0.0068, 0.0008); g.at({ y: -a - 0.0024, z: 0.0075, ry: 90 }, () => g.rod(-0.0055, 0.0055, 0.0021)); anchor('muzzle_point', [0, 0, L]); },
});
/** points all round the front edge */
const teeth = (g: Builder, z: number, r: number, n: number, h: number) => { for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; g.at({ x: Math.cos(t) * r, y: Math.sin(t) * r, z }, () => g.lathe([[0, -0.002], [0.0026, -0.002], [0.0026, 0.001], [0.0007, h], [0, h]], { seg: g.low ? 4 : 6 })); } };
attachment({
  id: 'breacher', label: 'Breaching muzzle', group: 'Muzzle', fits: ['muzzle'], eras: ['modern'], params: [slider('length', 'Length', 0.035, 0.07, 0.05, 'mm'), slider('teeth', 'Teeth', 4, 12, 8, undefined, 1)], slots: { body: steel },
  build({ g, p, host, anchor }) { const L = p.length, r = Math.max(0.0115, host.r * 1.6), w = r - host.r * 1.02; g.use('body').pipe(0, L * 0.45, r, host.r * 0.98, { bevel: 0.0012 }); staves(g, L * 0.45, L - 0.01, r * 0.98, w * 0.94, 5, 0.55); g.pipe(L - 0.0104, L, r * 1.06, host.r * 1.02, { bevel: 0.0008 }); teeth(g, L, r * 0.84, Math.round(p.teeth), 0.0075); anchor('muzzle_point', [0, 0, L + 0.0075]); },
});

// ---------------------------------------------------------------- shotguns: host.r is the outside of the barrel; twin = a second barrel beside or below
attachment({
  id: 'suppressor_shotgun', label: 'Shotgun silencer', group: 'Muzzle', fits: ['choke'], eras: ['modern'], when: h => !h.twin, params: [slider('length', 'Length', 0.14, 0.3, 0.22, 'mm'), slider('parts', 'Sections', 2, 8, 5, undefined, 1)], slots: { body: can, core: { label: 'Seams', mat: mat('parkerized', '#141516') } },
  build({ g, p, host, anchor }) {
    const L = p.length, w = host.r * 1.62, up = host.r * 1.42, down = host.r * 2.5, n = Math.round(p.parts), a = 0.014, step = (L - a) / n, o = (k: number): P2[] => [[-w * k, -down * k, 0.006], [w * k, -down * k, 0.006], [w * k, up * k, 0.005], [-w * k, up * k, 0.005]], b = { bevel: 0.0014, holes: hole(g, host.bore * 1.12) };
    g.use('body', { pattern: 'checker', size: 0.002 }).pipe(-0.001, a + 0.001, host.r * 1.32, host.bore * 1.05); g.use('core').prism(o(0.95), a - 0.002, L - 0.003, { ...b, holes: hole(g, host.bore * 1.1) }); g.use('body', { grain: 'z' }); for (let i = 0; i < n; i++) g.prism(o(1), a + step * i, a + step * (i + 1) - (i < n - 1 ? 0.0024 : 0), b);
    g.at({ y: -down * 0.62, z: L - 0.0008 }, () => g.both(() => g.at({ x: w * 0.55 }, () => g.rod(0, 0.0016, 0.0026, 0.0026, { seg: 6 })))); anchor('muzzle_point', [0, 0, L]);
  },
});
attachment({
  id: 'choke_ported', label: 'Ported choke', group: 'Muzzle', fits: ['choke'], eras: ['modern', 'coldwar'], params: [slider('length', 'Length', 0.04, 0.09, 0.062, 'mm'), slider('rows', 'Rows of slots', 1, 3, 2, undefined, 1)], slots: { body: { label: 'Body', mat: mat('satin', '#54565a') } },
  build({ g, p, host, anchor }) { const L = p.length, r = host.r * 1.05, n = Math.round(p.rows), a = 0.012, step = (L - a - 0.008) / n, wall = r - host.bore * 0.98; g.use('body', { pattern: 'checker', size: 0.002 }).pipe(-0.001, 0.009, r * 1.05, host.bore); g.use('body').pipe(0.0085, a + 0.004, r, host.bore); for (let i = 0; i < n; i++) { staves(g, a + 0.004 + step * i, a + step * (i + 1), r * 0.99, wall * 0.94, 6, 0.6); g.pipe(a + step * (i + 1), a + step * (i + 1) + (i < n - 1 ? 0.004 : 0.008), r, host.bore * 0.98, { bevel: 0.0005 }); } anchor('muzzle_point', [0, 0, L]); },
});
