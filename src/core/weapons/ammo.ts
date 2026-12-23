/** Loose ammunition: a round, an empty case and a box for every calibre in calibres.ts, and magazines on their own. The styles ARE the calibres. */
import { CALIBRES, type Calibre } from '../calibres';
import { mat } from '../materials';
import type { Builder, P2 } from '../mesh';
import { ATTACHMENTS, choice, slider, weapon } from '../registry';
import type { MatInst, Params, StyleDef } from '../types';

const HULL: Record<Calibre['hull'], MatInst> = { brass: mat('brass', '#b8914a'), steel: mat('paint', '#5d5b3c'), plastic: mat('polymer', '#8f1f1b'), paper: mat('card', '#b9a57f'), alloy: mat('alloy', '#b9a878') };
/** a colour per calibre, so that boxes and markings can be told apart at a glance */
const CODE: Record<string, string> = { pistol: '#2f5d8c', pistol_heavy: '#7a2f2a', revolver: '#3f6b45', magnum: '#a35a1f', rifle_light: '#5b6b3a', rifle_short: '#8c6b2f', rifle: '#37485a', rifle_heavy: '#4c4f38', shotgun: '#8f2a24', grenade: '#5a5f36', musket: '#8b7a5a' };
const era = (k: string): StyleDef['era'] => (k === 'musket' ? 'gunpowder' : 'modern');
const styles = (name: (c: Calibre) => string, skip: string[], more: (k: string, c: Calibre) => Partial<StyleDef>) => Object.fromEntries(Object.entries(CALIBRES).filter(([k]) => !skip.includes(k)).map(([k, c]) => [k, { label: name(c), era: era(k), ...more(k, c) }]));

/** one round standing on its base at the origin, pointing up. Slots: hull, bullet, base, mark. `n` = sides. */
export function round(g: Builder, c: Calibre, n?: number) {
  const { base: R, mouth: r, bullet: b, total: T } = c, L = c.case, o = { axis: 'y' as const, seg: n ?? Math.max(g.low ? 8 : 16, g.seg(R)) }, e = R * 0.12;
  if (c.nose === 'ball') { // paper twisted shut over a ball
    g.use('hull', { grain: 'y' }).lathe([[0, 0], [R * 0.8, 0], [R, R * 0.2], [R * 0.97, L * 0.72], [R, L * 0.8], [R * 0.98, L * 0.93], [R * 0.5, L * 1.04], [R * 0.22, L * 1.08], [R * 0.45, T], [0, T]], o); g.use('mark').lathe([[R * 0.99, L * 0.7], [R * 1.06, L * 0.705], [R * 1.06, L * 0.725], [R * 0.99, L * 0.73]], { ...o, ring: true }); return;
  }
  if (c.nose === 'shell') { // plastic tube in a metal cup, folded shut
    g.use('base').lathe([[0, 0], [R * 1.09, 0], [R * 1.09, 0.0014], [R, 0.002], [R, 0.014], [0, 0.014]], o); g.use('hull', { pattern: 'ribs', size: 0.004, grain: 'y' }).lathe([[0, 0.012], [R * 0.97, 0.012], [R * 0.97, T - 0.0025], [R * 0.86, T], [R * 0.55, T - 0.001], [0, T - 0.0045]], o); return;
  }
  shell(g, c, o, false);
  if (c.nose === 'grenade') { g.use('bullet').lathe([[0, L - 0.004], [b * 0.96, L - 0.004], [b, L + 0.004], [b, L + 0.02], [b * 0.93, L + 0.032], [b * 0.62, T - 0.008], [b * 0.4, T - 0.002], [b * 0.3, T], [0, T]], o); g.use('mark').lathe([[b * 0.98, L + 0.009], [b * 1.012, L + 0.0095], [b * 1.012, L + 0.0155], [b * 0.98, L + 0.016]], { ...o, ring: true }); return; }
  const H = T - L, nose: [number, number][] = c.nose === 'pointed' ? [[b, L + H * 0.22], [b * 0.86, L + H * 0.5], [b * 0.55, L + H * 0.79], [b * 0.2, T - H * 0.015], [0, T]] : c.nose === 'round' ? [[b, L + H * 0.18], [b * 0.92, L + H * 0.48], [b * 0.66, L + H * 0.79], [b * 0.3, T - H * 0.04], [0, T]] : c.nose === 'flat' ? [[b, L + H * 0.25], [b * 0.7, T], [0, T]] : [[b, L + H * 0.22], [b * 0.85, L + H * 0.62], [b * 0.6, T], [b * 0.38, T - H * 0.05], [0, T - H * 0.35]];
  g.use('bullet', { grain: 'y' }).lathe([[0, L - e * 4], [Math.min(b, r * 0.96), L - e * 4], ...nose], o);
}
/** the case: groove or rim, body, shoulder, neck; `open` shows the inside */
function shell(g: Builder, c: Calibre, o: { axis: 'y'; seg: number }, open: boolean) {
  const { base: R, mouth: r } = c, L = c.case, k = R * 0.2, rim = c.rim ? R * 1.13 : R, s = L * c.shoulder, neck = c.shoulder < 1 ? [[R * 0.95, s], [r, s + (R - r) * 1.6]] as [number, number][] : [], w = Math.min(R, r) * 0.1;
  const foot: [number, number][] = c.rim ? [[rim, 0], [rim, k * 1.1], [R, k * 1.4]] : [[R * 0.96, 0], [R, k * 0.3], [R, k * 1.1], [R * 0.84, k * 1.5], [R * 0.84, k * 2.4], [R, k * 3.2]];
  g.use('hull', { grain: 'y' }).lathe(open ? [[0, 0], ...foot, ...neck, [r, L], [r - w, L], [r - w, L * 0.2], [0, L * 0.2]] : [[0, 0], ...foot, ...neck, [r, L], [0, L]], o);
  g.use('base').lathe([[0, -0.00004], [R * 0.42, -0.00004], [R * 0.42, k], [0, k]], { ...o, seg: Math.max(6, o.seg >> 1) });
}
const slots = { hull: { label: 'Case', mat: HULL.brass }, bullet: { label: 'Bullet', mat: mat('brass', '#9c5f3c') }, base: { label: 'Primer and cup', mat: mat('brass', '#c9a75c') }, mark: { label: 'Marking', mat: mat('paint', '#c9a227') } };
const metalOf = (k: string, c: Calibre) => ({ hull: HULL[c.hull], ...(c.nose === 'flat' || c.nose === 'hollow' ? { bullet: mat('satin', '#77767a') } : c.nose === 'grenade' ? { bullet: mat('paint', CODE[k]), base: mat('alloy') } : {}) });
const hand = { hold: 'one' as const, socket: 'hand_r_socket' as const, carry: [], family: 'Ammunition' as const };

weapon({
  id: 'ammo_round', label: 'Round', ...hand, tags: 'ammo bullet cartridge shell pickup loot', params: [slider('scale', 'Size', 0.8, 1.5, 1, 'x')], slots,
  styles: styles(c => `${c.label}, round`, [], (k, c) => ({ mats: metalOf(k, c) })), mass: (p, s) => CALIBRES[s].kg * p.scale ** 3,
  build({ g, p, style }) { g.at({ s: p.scale }, () => round(g, CALIBRES[style])); },
});
weapon({
  id: 'ammo_case', label: 'Empty case', ...hand, tags: 'ammo casing brass shell spent floor', params: [slider('scale', 'Size', 0.8, 1.5, 1, 'x')], slots: { hull: slots.hull, base: slots.base },
  styles: styles(c => `${c.label}, empty case`, ['musket'], (k, c) => ({ mats: { hull: metalOf(k, c).hull } })), mass: (p, s) => CALIBRES[s].kg * 0.42 * p.scale ** 3,
  build({ g, p, style }) {
    const c = CALIBRES[style], R = c.base, o = { axis: 'y' as const, seg: Math.max(g.low ? 8 : 16, g.seg(R)) };
    g.at({ s: p.scale }, () => { if (c.nose !== 'shell') return void shell(g, c, o, true); g.use('base').lathe([[0, 0], [R * 1.09, 0], [R * 1.09, 0.0014], [R, 0.002], [R, 0.014], [0, 0.014]], o); g.use('hull', { pattern: 'ribs', size: 0.004, grain: 'y' }).lathe([[0, 0.012], [R * 0.97, 0.012], [R * 0.97, c.total * 0.96], [R * 1.0, c.total], [R * 0.89, c.total], [R * 0.88, 0.02], [0, 0.02]], o); });
  },
});

/** rounds in a box: a packet holds what calibres.ts says, a steel can several packets */
export const boxCount = (p: Params, k: string) => { const [a, b] = CALIBRES[k].box; return a * b * (p.kind ? { rifle_heavy: 10, grenade: 3, shotgun: 6, musket: 6 }[k] ?? 12 : 1); };
weapon({
  id: 'ammo_box', label: 'Ammunition box', ...hand, tags: 'ammo box crate packet can pickup loot supply', params: [choice('kind', 'Box', ['Card packet', 'Steel can']), choice('open', 'Lid', ['Closed', 'Open'])],
  slots: { ...slots, box: { label: 'Box', mat: mat('card') }, label: { label: 'Coloured band', mat: mat('card', '#7a2f2a') }, inner: { label: 'Inside', mat: mat('card', '#d8cdb4') } },
  styles: styles(c => `${c.label}, box`, [], (k, c) => { const can = k === 'rifle_heavy' || k === 'grenade'; return { params: { kind: can ? 1 : 0, open: k === 'shotgun' || k === 'rifle_light' || k === 'pistol' ? 1 : 0 }, mats: { ...metalOf(k, c), box: can ? mat('paint', '#4d5136') : mat('card', k === 'musket' ? '#a08b66' : '#b7a27c'), label: mat('card', CODE[k]) } }; }),
  mass: (p, s) => boxCount(p, s) * CALIBRES[s].kg + (p.kind ? 2.2 : 0.03),
  build({ g, p, style }) {
    const c = CALIBRES[style], R = (c.rim ? c.base * 1.13 : c.base) * 1.03, T = c.total, t = 0.0012, rect = (x: number, z: number, r = 0): P2[] => [[-z, -x, r], [z, -x, r], [z, x, r], [-z, x, r]];
    /** open tray standing on y = 0: a frame with a floor */
    const tray = (x: number, z: number, h: number, wall: number, r: number) => { g.at({ y: h / 2, rz: 90 }, () => g.plate(rect(x, z, r), h, { bevel: Math.min(0.0006, wall / 3), holes: [rect(x - wall, z - wall, r * 0.5)] })); g.at({ y: wall / 2, rz: 90 }, () => g.plate(rect(x - wall * 0.5, z - wall * 0.5), wall, { bevel: 0 })); };
    const fill = (nx: number, nz: number, y: number, x = 0) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) g.at({ x: x + (i - (nx - 1) / 2) * R * 2, y, z: (j - (nz - 1) / 2) * R * 2 }, () => round(g, c, g.low ? 5 : 8)); };
    if (!p.kind) {
      const [nz, nx] = c.box, x = nx * R + t * 1.6, z = nz * R + t * 1.6, H = T + 0.004, lid = Math.min(0.03, H * 0.42);
      if (!p.open) { g.use('box', { grain: 'x' }).box(0, H / 2, 0, x * 2, H, z * 2, 0.0008); g.use('label').box(0, H * 0.55, 0, x * 2 + 0.0004, H * 0.36, z * 2 + 0.0004, 0); g.use('inner').box(0, H * 0.55, 0, x * 1.3, H * 0.14, z * 2 + 0.0007, 0); g.use('box').box(0, H, z * 0.86, x * 1.2, 0.0006, z * 0.3, 0); return; }
      g.use('box', { grain: 'x' }); tray(x, z, H * 0.62, t, 0.0008); g.use('label').box(x, H * 0.33, 0, 0.0005, H * 0.3, z * 2, 0); g.box(-x, H * 0.33, 0, 0.0005, H * 0.3, z * 2, 0); fill(nx, nz, t);
      g.use('box').at({ x: -x, y: H * 0.62, rz: 24 }, () => { g.box(0, lid * 0.5, 0, t, lid, z * 2, 0.0003); g.at({ x: 0, y: lid, rz: 38 }, () => g.box(0, x * 0.55, 0, t, x * 1.1, z * 1.96, 0.0003)); }); return;
    }
    // steel can: ribbed sides, lid with a carrying handle, latch at the front end
    const big = style === 'rifle_heavy' || style === 'grenade' || style === 'shotgun', x = big ? 0.077 : 0.048, z = big ? 0.15 : 0.139, H = big ? 0.185 : 0.17;
    g.use('box'); if (p.open) tray(x, z, H, 0.002, 0.006); else g.at({ y: H / 2, rz: 90 }, () => g.plate(rect(x, z, 0.006), H, { bevel: 0.001 }));
    g.both(() => { g.at({ x }, () => { g.plate([[-z * 0.8, H * 0.18, 0.006], [z * 0.8, H * 0.18, 0.006], [z * 0.8, H * 0.82, 0.006], [-z * 0.8, H * 0.82, 0.006]], 0.0022, { bevel: 0.001, holes: [[[-z * 0.74, H * 0.24, 0.004], [z * 0.74, H * 0.24, 0.004], [z * 0.74, H * 0.76, 0.004], [-z * 0.74, H * 0.76, 0.004]]] }); g.use('label').box(0, H * 0.5, 0, 0.0008, H * 0.14, z * 1.1, 0); g.use('box'); }); });
    const lid = () => { g.use('box'); g.at({ rz: 90 }, () => g.plate(rect(x + 0.003, z + 0.003, 0.007), 0.012, { bevel: 0.0014 })); g.box(0, 0.0065, 0, x * 1.2, 0.003, z * 1.4, 0.001); g.use('base').both(() => g.box(0.012, 0.009, z * 0.36, 0.004, 0.008, 0.01, 0.0008)); g.at({ y: 0.013 }, () => g.box(0, 0, 0, 0.018, 0.0035, z * 0.8, 0.0012)); g.both(() => g.box(0.012, 0.009, -z * 0.36, 0.004, 0.008, 0.01, 0.0008)); };
    if (p.open) { const nx = Math.floor((x - 0.003) / R), nz = Math.floor((z - 0.003) / R); fill(Math.min(nx, 6), Math.min(nz, 14), Math.max(0.002, H - T - 0.012)); g.at({ y: H + 0.002, z: -z - 0.002, rx: -105 }, () => g.at({ z: z + 0.003, y: 0.004 }, lid)); } else g.at({ y: H + 0.005 }, lid);
    g.use('base').at({ z: z + 0.003 }, () => { g.box(0, H * 0.8, 0, 0.026, H * 0.3, 0.003, 0.0008); g.box(0, H * 0.66, 0.003, 0.02, 0.012, 0.005, 0.001); });
  },
});

/** which magazine attachment a loose magazine is, and the size of the well it was made for */
export const LOOSE: Record<string, { item: string; calibre: string; base: number; w: number; curve?: number; params: Params }> = {
  rifle:    { item: 'box_mag', calibre: 'rifle_light', base: 30, w: 0.0225, curve: 0.5, params: {} },
  curved:   { item: 'steel_mag', calibre: 'rifle_short', base: 30, w: 0.0245, curve: 1, params: {} },
  battle:   { item: 'box_mag', calibre: 'rifle', base: 20, w: 0.0245, curve: 0, params: { style: 1 } },
  heavy:    { item: 'box_mag', calibre: 'rifle_heavy', base: 20, w: 0.031, curve: 0, params: { style: 1 } },
  smg:      { item: 'box_mag', calibre: 'pistol', base: 30, w: 0.021, curve: 0.5, params: { style: 1 } },
  drum:     { item: 'drum_mag', calibre: 'pistol', base: 50, w: 0.021, params: {} },
  shotgun:  { item: 'box_mag', calibre: 'shotgun', base: 26, w: 0.028, curve: 0.4, params: {} },
  pistol:   { item: 'pistol_mag', calibre: 'pistol', base: 15, w: 0.0205, params: {} },
  heavy_pistol: { item: 'pistol_mag', calibre: 'pistol_heavy', base: 8, w: 0.0225, params: { base: 1 } },
};
export const looseParams = (p: Params, s: string): Params => { const q = LOOSE[s], d = ATTACHMENTS[q.item], o: Params = { ...Object.fromEntries(d.params.map(x => [x.id, x.def])), ...q.params }; if (q.item === 'pistol_mag') o.extend = 0.03 + (p.size - 1) * 0.1; else if (q.item === 'drum_mag') o.radius = 0.06 * p.size ** 0.5; else o.rounds = Math.round(q.base * p.size); return o; };
weapon({
  id: 'magazine', label: 'Loose magazine', ...hand, tags: 'ammo magazine clip drum reload pickup loot', params: [slider('size', 'Length', 0.75, 1.5, 1, 'x'), choice('loaded', 'Top round', ['None', 'Showing'], 1)],
  slots: { body: { label: 'Body', mat: mat('parkerized', '#2c2e2d') }, base: { label: 'Floor plate', mat: mat('polymer', '#1d1f20') }, window: { label: 'Window', mat: mat('lens', '#5c5140') }, hull: slots.hull, bullet: slots.bullet, mark: slots.mark },
  styles: {
    rifle: { label: 'Rifle magazine', era: 'modern', mats: { body: mat('polymer', '#26282a') } }, curved: { label: 'Curved steel rifle magazine', era: 'coldwar', mats: { hull: HULL.steel } }, battle: { label: 'Battle rifle magazine', era: 'coldwar' }, heavy: { label: 'Heavy rifle magazine', era: 'modern' },
    smg: { label: 'Submachine gun magazine', era: 'coldwar' }, drum: { label: 'Drum magazine', era: 'wartime' }, shotgun: { label: 'Shotgun magazine', era: 'modern', mats: { body: mat('polymer', '#26282a'), hull: HULL.plastic } }, pistol: { label: 'Pistol magazine', era: 'modern' }, heavy_pistol: { label: 'Heavy pistol magazine', era: 'modern', mats: { bullet: mat('satin', '#77767a') } },
  },
  mass: (p, s) => { const q = LOOSE[s]; return 0.09 + CALIBRES[q.calibre].total * 1.2 + 0.9 * CALIBRES[q.calibre].kg * q.base * p.size * (q.calibre === 'shotgun' ? 0.31 : q.calibre === 'rifle_heavy' ? 0.5 : 1); },
  build(c) {
    const q = LOOSE[c.style], k = CALIBRES[q.calibre], d = k.total + 0.007, top = q.item === 'pistol_mag' ? 0.05 : 0.022;
    ATTACHMENTS[q.item].build({ ...c, p: looseParams(c.p, c.style), host: { w: q.w, d, curve: q.curve ?? 0 } }); // same shape and origin as on a gun: the mouth, hanging along -Y
    if (c.p.loaded) c.g.at({ y: top + k.base * 0.45, z: -k.total / 2, rx: 90 }, () => round(c.g, k)); c.g.use('body').both(() => c.g.at({ x: q.w / 2 - 0.0008 }, () => c.g.plate([[-d / 2 + 0.001, top - 0.004], [d * 0.12, top - 0.004], [d * 0.08, top + k.base * 0.75, 0.002], [-d / 2 + 0.001, top + k.base * 0.75, 0.002]], 0.0014, { bevel: 0.0003 })));
  },
});
