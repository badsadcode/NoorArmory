/** Pommels, knots and other things for weapons without a trigger, and everything for bows and crossbows. */
import { mat } from '../materials';
import { spline, v3, type Builder } from '../mesh';
import { attachment, choice, slider } from '../registry';

const metal = { label: 'Metal', mat: mat('satin') };
// ---------------------------------------------------------------- pommels: origin at the end of the grip, body along -Y. host: w, d of the grip
const pommel = (id: string, label: string, build: (g: Builder, s: number, w: number, d: number) => void, extra: Record<string, { label: string; mat: ReturnType<typeof mat> }> = {}) => attachment({ id, label, group: 'Fittings', fits: ['pommel'], params: [slider('size', 'Size', 0.75, 1.35, 1, 'x')], slots: { metal, ...extra }, build: ({ g, p, host }) => { g.use('metal', { grain: 'y' }); build(g, p.size, host.w ?? 0.026, host.d ?? 0.03); } });
pommel('pommel_disc', 'Disc pommel', (g, s, w, d) => {
  const R = 0.0245 * s, y = -R - 0.003; g.loft([{ t: y, w: w * 0.85, h: d * 0.9 }, { t: 0.001, w: w * 0.98, h: d * 0.98 }], { axis: 'y', linear: true });
  g.at({ y }, () => g.lathe([[0, -0.0115 * s], [R * 0.56, -0.0115 * s], [R * 0.6, -0.0105 * s], [R * 0.94, -0.007 * s], [R, -0.004 * s], [R, 0.004 * s], [R * 0.94, 0.007 * s], [R * 0.6, 0.0105 * s], [R * 0.56, 0.0115 * s], [0, 0.0115 * s]], { axis: 'x' })); g.at({ y: y - R }, () => g.rod(-0.0035, 0.002, 0.0042, 0.005, { axis: 'y' }));
});
pommel('pommel_pear', 'Pear pommel', (g, s, w, d) => { g.lathe([[0, -0.056 * s], [0.0065 * s, -0.0555 * s], [0.0075 * s, -0.051 * s], [0.0155 * s, -0.045 * s], [0.0195 * s, -0.035 * s], [0.0185 * s, -0.025 * s], [0.0145 * s, -0.013 * s], [(w + d) / 4 * 0.94, -0.003], [(w + d) / 4 * 0.98, 0.001], [0, 0.001]], { axis: 'y', seg: g.low ? 8 : 24 }); });
pommel('pommel_ball', 'Ball pommel', (g, s, w, d) => { const r = 0.0245 * s; g.sphere(0, -r * 0.86, 0, r, 0.98, 0.9, 1); g.rod(-0.006, 0.001, (w + d) / 4, (w + d) / 4, { axis: 'y' }); g.rod(-r * 1.86, -r * 1.6, 0.004, 0.005, { axis: 'y' }); });
pommel('pommel_lobed', 'Lobed pommel', (g, s) => {
  g.loft([{ t: -0.011, w: 0.0225 * s, h: 0.078 * s, e: 2.8 }, { t: -0.005, w: 0.0245 * s, h: 0.083 * s, e: 2.8 }, { t: 0.001, w: 0.0215 * s, h: 0.074 * s, e: 2.8 }], { axis: 'y', round: 0.0015, steps: 2 });
  for (const [z, r, h] of [[0, 0.0135, -0.018], [0.0205, 0.0098, -0.0145], [-0.0205, 0.0098, -0.0145]]) g.sphere(0, h * s, z * s, r * s, 0.76, 1.05, 1);
});
pommel('pommel_cap', 'Butt cap', (g, s, w, d) => { g.loft([{ t: -0.009 * s, w: w * 0.98, h: d * 0.98, e: 2.6 }, { t: 0.006, w: w * 1.08, h: d * 1.06, e: 2.5 }, { t: 0.011, w: w * 1.05, h: d * 1.04, e: 2.5 }], { axis: 'y', round: 0.0028, steps: 2 }); });
pommel('pommel_ring', 'Ring pommel', (g, s, w, d) => { g.loft([{ t: -0.006, w: w * 0.7, h: d * 0.7 }, { t: 0.002, w, h: d }], { axis: 'y', linear: true, round: 0.001 }); g.at({ y: -0.0225 * s - 0.004 }, () => g.torus(0.019 * s, 0.0045 * s, { axis: 'x' })); });
pommel('pommel_gem', 'Jewelled pommel', (g, s, w, d) => { const r = 0.021 * s; g.lathe([[0, -r * 2.05], [r * 0.7, -r * 2], [r, -r * 1.35], [r * 0.92, -r * 0.6], [(w + d) / 4, 0.001], [0, 0.001]], { axis: 'y', seg: 8 }); for (let i = 0; i < 4; i++) g.at({ y: -r * 1.2, ry: i * 90 }, () => { g.use('metal').at({ x: r * 0.9 }, () => g.lathe([[0.0062, 0], [0.0082, 0], [0.0074, 0.003], [0.0062, 0.003]], { axis: 'x', ring: true })); g.use('gem').sphere(r * 0.94, 0, 0, 0.0064, 0.5, 1, 1); }); }, { gem: { label: 'Stone', mat: mat('crystal', '#8c1f2c') } });

attachment({
  id: 'sword_knot', label: 'Sword knot', group: 'Fittings', fits: ['tassel'], params: [slider('length', 'Length', 0.08, 0.3, 0.16, 'mm')], slots: { cord: { label: 'Cord', mat: mat('leather', '#5b1d1c') } },
  build({ g, p, host }) {
    const w = host.w * 0.62, d = host.d * 0.62, L = p.length; g.use('cord', { grain: 'y' }); const n = g.low ? 10 : 24; g.sweep(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return v3(Math.cos(a) * w, 0, Math.sin(a) * d); }), 0.0022, { loop: true });
    const e = v3(w + 0.012, -L, 0.004); g.sweep(spline([v3(w, 0, 0), v3(w + 0.008, -L * 0.25, 0.006), v3(w + 0.013, -L * 0.7, -0.002), e], g.low ? 5 : 16), 0.0019); g.sphere(e.x, e.y, e.z, 0.0068, 1, 1.15, 1);
    for (let i = 0; i < (g.low ? 5 : 14); i++) { const a = i * 2.4, r = 0.0012 + (i % 3) * 0.0018; g.sweep([v3(e.x + Math.cos(a) * r, e.y - 0.004, e.z + Math.sin(a) * r), v3(e.x + Math.cos(a) * r * 1.6, e.y - 0.024, e.z + Math.sin(a) * r * 1.6), v3(e.x + Math.cos(a) * r * 1.9, e.y - 0.042 - (i % 4) * 0.002, e.z + Math.sin(a) * r * 1.9)], 0.0013, { seg: 5 }); }
  },
});

// ---------------------------------------------------------------- arrows and bolts: origin where the string holds the nock, shaft along +Z
const vanes = (g: Builder, z: number, len: number, h: number, n: number, r: number, trad: boolean) => { for (let i = 0; i < n; i++) g.at({ rz: 90 + i * 360 / n }, () => g.use('fletching', { pattern: trad ? 'feather' : undefined, size: 0.0022, grain: 'z' }).at({ rz: -90 }, () => g.plate(trad ? [[z, r * 0.6], [z + len, r * 0.6], [z + len * 0.6, h * 0.7], [z + len * 0.12, h], [z - 0.004, h * 0.8]] : [[z, r * 0.6], [z + len, r * 0.6], [z + len * 0.35, h], [z + 0.004, h * 0.9]], 0.0009, { bevel: 0 }))); };
export function arrowHead(g: Builder, z: number, kind: number, r: number) {
  g.use('head', { grain: 'z' });
  if (kind === 0) g.lathe([[0, z - 0.012], [r * 1.12, z - 0.012], [r * 1.2, z + 0.006], [r * 0.72, z + 0.018], [r * 0.95, z + 0.024], [0, z + 0.062]], { seg: 4, phase: Math.PI / 4 });
  else if (kind === 1) { g.lathe([[0, z - 0.014], [r * 1.15, z - 0.014], [r * 1.1, z + 0.02], [0, z + 0.046]], { seg: 10 }); g.plate([[z + 0.004, r * 0.4], [z - 0.008, 0.0145], [z + 0.012, 0.0115], [z + 0.054, 0], [z + 0.012, -0.0115], [z - 0.008, -0.0145], [z + 0.004, -r * 0.4]], 0.0022, { bevel: 0.001 }); }
  else g.lathe([[0, z - 0.004], [r * 1.05, z - 0.004], [r * 1.08, z + 0.006], [r * 0.5, z + 0.022], [0, z + 0.026]], { seg: 12 });
}
const arrowParams = (def: number, a: number, b: number) => [slider('length', 'Length', a, b, def, 'mm'), choice('head', 'Head', ['Bodkin', 'Broadhead', 'Field point']), choice('fletch', 'Fletching', ['Feathers', 'Plastic vanes'])];
const arrowSlots = { shaft: { label: 'Shaft', mat: mat('ash') }, head: { label: 'Head', mat: mat('satin') }, fletching: { label: 'Fletching', mat: mat('feather') } };
attachment({
  id: 'arrow', label: 'Arrow', group: 'Archery', fits: ['nock'], params: arrowParams(0.74, 0.6, 0.86), slots: arrowSlots,
  build({ g, p, anchor }) { const r = 0.0042, L = p.length; g.use('shaft', { grain: 'z' }).rod(-0.006, L, r, r * 0.96); g.box(0, 0.0032, -0.0065, 0.0028, 0.0026, 0.009, 0.0004); g.box(0, -0.0032, -0.0065, 0.0028, 0.0026, 0.009, 0.0004); vanes(g, 0.03, p.fletch ? 0.055 : 0.11, p.fletch ? 0.0135 : 0.0165, 3, r, !p.fletch); arrowHead(g, L, p.head, r); anchor('arrow_tip', [0, 0, L + 0.05]); },
});
attachment({
  id: 'bolt', label: 'Crossbow bolt', group: 'Archery', fits: ['bolt'], params: arrowParams(0.36, 0.25, 0.5), slots: arrowSlots,
  build({ g, p, anchor }) { const r = 0.0056, L = p.length; g.use('shaft', { grain: 'z' }).lathe([[0, 0], [r * 0.9, 0], [r, 0.002], [r * 1.08, L * 0.6], [r * 0.95, L], [0, L]], { seg: g.low ? 6 : 14 }); for (const s of [1, -1]) g.at({ rz: s * 90 }, () => g.use('fletching', { pattern: 'feather', size: 0.0022 }).plate([[0.012, r * 0.6], [0.075, r * 0.6], [0.05, 0.014], [0.014, 0.0155]], 0.001, { bevel: 0 })); arrowHead(g, L, p.head, r); anchor('arrow_tip', [0, 0, L + 0.05]); },
});
attachment({
  id: 'bow_quiver', label: 'Bow quiver', group: 'Archery', fits: ['bow_quiver'], params: [slider('arrows', 'Arrows', 2, 6, 4, undefined, 1)], slots: { body: { label: 'Frame', mat: mat('polymer') }, ...arrowSlots },
  build({ g, p }) {
    // rides on the right side of the bow; arrows stand upright, heads up in the hood
    const n = Math.round(p.arrows), z = (i: number) => 0.03 + (i - (n - 1) / 2) * 0.017, x = -0.034; g.use('body');
    g.at({ x, y: 0.24, z: 0.03 }, () => g.loft([{ t: -0.03, w: 0.038, h: 0.026 + n * 0.017, e: 3 }, { t: 0.02, w: 0.04, h: 0.03 + n * 0.017, e: 3 }, { t: 0.055, w: 0.03, h: 0.02 + n * 0.016, e: 2.6 }], { axis: 'y', round: 0.006 }));
    g.box(x, -0.2, 0.03, 0.016, 0.014, 0.014 + n * 0.017, 0.003); for (const y of [0.165, -0.13] /* clear of the bow sight */) { g.box(x / 2 + 0.002, y, 0.012, Math.abs(x) + 0.006, 0.012, 0.012, 0.0015); } g.box(x + 0.004, 0.01, 0.012, 0.007, 0.42, 0.012, 0.0015);
    for (let i = 0; i < n; i++) g.at({ x, y: 0.225, z: z(i), rx: 90 }, () => { g.use('shaft', { grain: 'y' }).rod(0, 0.6, 0.0038); vanes(g, 0.49, 0.07, 0.0125, 3, 0.0038, true); }); // rx 90 turns +Z down
  },
});
attachment({
  id: 'stabiliser', label: 'Stabiliser', group: 'Archery', fits: ['bow_stab'], params: [slider('length', 'Length', 0.12, 0.75, 0.25, 'mm'), slider('weight', 'End weight', 0.7, 1.5, 1, 'x')], slots: { body: { label: 'Rod', mat: mat('carbon') }, weight: { label: 'Weights', mat: mat('satin', '#5a5d61') } },
  build({ g, p }) { const L = p.length, w = p.weight; g.use('weight').rod(-0.002, 0.012, 0.0085, 0.0075); g.use('body').rod(0.01, L, 0.0062); g.use('weight'); for (let i = 0; i < 3; i++) g.rod(L + i * 0.0105 * w - 0.001, L + (i + 1) * 0.0105 * w - 0.0018, 0.0128 * w); g.rod(L + 0.03 * w, L + 0.036 * w, 0.0055); },
});
attachment({
  id: 'bow_sight', label: 'Pin sight', group: 'Archery', fits: ['bow_sight'], params: [slider('reach', 'Reach', 0.05, 0.16, 0.09, 'mm')], slots: { body: { label: 'Body', mat: mat('anodised', '#1b1c1e') }, dot: { label: 'Pins', mat: mat('glow', '#6cff5a') } },
  build({ g, p, anchor }) {
    const z = p.reach, x = 0.026; g.use('body').at({ x: -0.004 }, () => g.plate([[-0.012, -0.022, 0.003], [0.014, -0.022, 0.003], [z, -0.006, 0.003], [z, 0.008, 0.003], [0.014, 0.024, 0.003], [-0.012, 0.024, 0.003]], 0.006, { bevel: 0.001, holes: [[[0.02, -0.011, 0.002], [z - 0.012, 0, 0.002], [z - 0.012, 0.004, 0.001], [0.02, 0.014, 0.002]]] })); g.right(() => { for (const y of [-0.014, 0.016]) g.pin(0.007, y, 0, 0.004); });
    g.box(-0.0035, 0.001, z - 0.004, 0.008, 0.06, 0.009, 0.001); g.at({ x, y: 0.001 }, () => { g.use('body').pipe(z - 0.013, z + 0.007, 0.0275, 0.0245); for (let i = 0; i < 4; i++) { const y = 0.013 - i * 0.0085; g.use('body').at({ x: -0.0125, y, z: z - 0.004, rz: 90 }, () => g.rod(-0.012, 0.0125, 0.0007, 0.0007, { axis: 'y', seg: 6 })); g.use('dot').sphere(0, y, z - 0.004, 0.0013); } });
    anchor('sight_eye', [x, 0.001, z - 0.7]);
  },
});
attachment({
  id: 'arrow_rest', label: 'Capture rest', group: 'Archery', fits: ['bow_rest'], params: [], slots: { body: { label: 'Body', mat: mat('anodised', '#1b1c1e') }, brush: { label: 'Bristles', mat: mat('polymer', '#7a2f22') } },
  build({ g }) { g.use('body').pipe(-0.006, 0.006, 0.019, 0.0155); g.box(-0.02, 0, 0, 0.012, 0.012, 0.012, 0.0015); g.use('brush', { pattern: 'ribs', size: 0.0012, grain: 'y' }); for (const a of [90, 210, 330]) g.at({ rz: a }, () => g.box(0.0105, 0, 0, 0.0105, 0.016, 0.0022, 0)); },
});
attachment({
  id: 'stirrup', label: 'Foot stirrup', group: 'Archery', fits: ['stirrup'], params: [slider('size', 'Size', 0.7, 1.3, 1, 'x')], slots: { metal: { label: 'Iron', mat: mat('iron') } },
  build({ g, p }) { const s = p.size; g.use('metal').limb(spline([v3(-0.016, 0, -0.012), v3(-0.024 * s, 0, 0.018), v3(-0.052 * s, 0, 0.05 * s), v3(-0.052 * s, 0, 0.09 * s), v3(-0.03 * s, 0, 0.108 * s), v3(0.03 * s, 0, 0.108 * s), v3(0.052 * s, 0, 0.09 * s), v3(0.052 * s, 0, 0.05 * s), v3(0.024 * s, 0, 0.018), v3(0.016, 0, -0.012)], g.low ? 12 : 40), t => ({ w: 0.008 + 0.006 * Math.sin(t * Math.PI), h: 0.0072, e: 3 }), { normal: v3(1, 0, 0) }); },
});

// ---------------------------------------------------------------- tops of staves and things tied to a shaft. host: r of the shaft
const crystal = { label: 'Stone', mat: mat('crystal') };
/** six-sided cut stone standing on y */
const gem = (g: Builder, y: number, r: number, h: number) => g.use('stone', { grain: 'y' }).lathe([[0, y], [r * 0.62, y + h * 0.2], [r, y + h * 0.42], [r * 0.86, y + h * 0.7], [0, y + h]], { axis: 'y', seg: 6 });
attachment({
  id: 'staff_claw', label: 'Clawed setting', group: 'Fittings', fits: ['staff_head'], params: [slider('size', 'Size', 0.7, 1.5, 1, 'x'), slider('claws', 'Claws', 3, 6, 4, undefined, 1)], slots: { metal: { label: 'Claws', mat: mat('iron') }, stone: crystal },
  build({ g, p, host, anchor }) { const s = p.size, r = host.r, n = Math.round(p.claws); g.use('metal').lathe([[0, -0.03], [r * 1.18, -0.03], [r * 1.26, -0.022], [r * 1.18, 0.006], [r * 1.4, 0.014], [r * 1.1, 0.024], [0, 0.026]], { axis: 'y' }); for (let i = 0; i < n; i++) g.at({ ry: i * 360 / n }, () => g.use('metal').limb(spline([v3(0, 0.01, r * 0.8), v3(0, 0.035 * s, 0.036 * s), v3(0, 0.085 * s, 0.045 * s), v3(0, 0.125 * s, 0.026 * s)], g.low ? 6 : 14), t => ({ w: 0.011 * (1 - t * 0.85), h: 0.0095 * (1 - t * 0.85), e: 3 }), { normal: v3(0, 0, 1), seg: 8 })); gem(g, 0.024, 0.031 * s, 0.1 * s); anchor('cast_point', [0, 0.075 * s, 0]); },
});
attachment({
  id: 'staff_crook', label: 'Crook', group: 'Fittings', fits: ['staff_head'], params: [slider('size', 'Size', 0.7, 1.4, 1, 'x')], slots: { wood: { label: 'Wood', mat: mat('ash', '#8d6b45') }, metal },
  build({ g, p, host }) { const s = p.size, r = host.r, pts = [v3(0, -0.012, 0)]; for (let i = 0; i <= 11; i++) { const a = Math.PI - i / 11 * Math.PI * 1.55, q = 0.062 * s * (1 - 0.18 * i / 11); pts.push(v3(0, 0.075 * s + Math.sin(a) * q, 0.062 * s + Math.cos(a) * q)); } g.use('wood', { grain: 'y' }).limb(spline(pts, g.low ? 12 : 44), t => ({ w: r * 1.94 * (1 - 0.32 * t), h: r * 1.94 * (1 - 0.32 * t), e: 2.2 }), { normal: v3(0, 0, 1), seg: g.low ? 7 : 16 }); g.use('metal').lathe([[r * 0.9, -0.016], [r * 1.12, -0.014], [r * 1.12, 0.008], [r * 0.9, 0.01]], { axis: 'y', ring: true }); },
});
attachment({
  id: 'staff_roots', label: 'Twisted roots', group: 'Fittings', fits: ['staff_head'], params: [slider('size', 'Size', 0.7, 1.5, 1, 'x'), slider('roots', 'Roots', 3, 7, 5, undefined, 1), choice('stone', 'Stone', ['No', 'Yes'], 1)], slots: { wood: { label: 'Wood', mat: mat('oldwood') }, stone: { label: 'Stone', mat: mat('crystal', '#5fae7a') } },
  build({ g, p, host, rng, anchor }) { const s = p.size, r = host.r, n = Math.round(p.roots); for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, pts = Array.from({ length: 7 }, (_, k) => { const t = k / 6, a = a0 + t * 2.2 + (rng.next() - 0.5) * 0.3, q = r * 0.45 + (0.05 * s) * Math.sin(t * Math.PI * 0.86) ** 1.2; return v3(Math.cos(a) * q, -0.03 + t * 0.19 * s * (0.9 + rng.next() * 0.15), Math.sin(a) * q); }); g.use('wood', { grain: 'y' }).sweep(spline(pts, g.low ? 8 : 26), t => r * 0.56 * (1 - t * 0.82)); } if (p.stone) gem(g, 0.035 * s, 0.026 * s, 0.075 * s); anchor('cast_point', [0, 0.075 * s, 0]); },
});
attachment({
  id: 'staff_finial', label: 'Orb and rays', group: 'Fittings', fits: ['staff_head'], params: [slider('size', 'Size', 0.7, 1.4, 1, 'x')], slots: { metal: { label: 'Metal', mat: mat('brass') }, stone: { label: 'Stone', mat: mat('crystal', '#b8322e') } },
  build({ g, p, host, anchor }) { const s = p.size, r = host.r, y = 0.075 * s; g.use('metal').lathe([[0, -0.036], [r * 1.2, -0.036], [r * 1.3, -0.03], [r * 1.15, -0.02], [r * 1.15, 0], [r * 1.7, 0.01], [r * 1.05, 0.02], [r * 0.8, 0.03], [0, 0.034]], { axis: 'y' }); g.at({ y }, () => { g.torus(0.04 * s, 0.0052 * s, { axis: 'x' }); for (let i = 0; i < 12; i++) if (i !== 6) g.at({ rx: i * 30 }, () => g.lathe([[0, 0.041 * s], [0.0052 * s, 0.043 * s], [0.0038 * s, 0.052 * s], [0, (i % 2 ? 0.066 : 0.082) * s]], { axis: 'y', seg: 6 })); }); g.use('stone').sphere(0, y, 0, 0.0245 * s); g.use('metal'); for (const e of [1, -1]) g.rod(y + (e > 0 ? 0.022 * s : -0.038 * s), y + (e > 0 ? 0.038 * s : -0.022 * s), 0.004 * s, 0.004 * s, { axis: 'y' }); anchor('cast_point', [0, y, 0]); },
});
attachment({
  id: 'staff_lantern', label: 'Lantern', group: 'Fittings', fits: ['staff_head'], params: [slider('size', 'Size', 0.7, 1.3, 1, 'x')], slots: { metal: { label: 'Iron', mat: mat('iron') }, light: { label: 'Flame', mat: mat('glow', '#ffb04a') } },
  build({ g, p, host, anchor }) { const s = p.size, r = host.r, z = 0.085 * s; g.use('metal').lathe([[0, -0.03], [r * 1.18, -0.03], [r * 1.18, 0.004], [0, 0.01]], { axis: 'y' }); g.sweep(spline([v3(0, 0, 0), v3(0, 0.045 * s, 0.006), v3(0, 0.078 * s, 0.04 * s), v3(0, 0.062 * s, z), v3(0, 0.045 * s, z)], g.low ? 6 : 18), 0.0045); g.at({ y: 0.036 * s, z, s }, () => { g.use('metal').torus(0.0085, 0.0018, { axis: 'x' }); g.lathe([[0, -0.034], [0.034, -0.034], [0.03, -0.028], [0.009, -0.012], [0.006, -0.006], [0, -0.006]], { axis: 'y', seg: 6 }); g.lathe([[0, -0.108], [0.029, -0.108], [0.033, -0.104], [0.033, -0.099], [0, -0.099]], { axis: 'y', seg: 6 }); for (let i = 0; i < 6; i++) g.at({ ry: i * 60 }, () => g.box(0, -0.067, 0.0285, 0.004, 0.066, 0.003, 0.0004)); g.use('light').lathe([[0, -0.098], [0.0085, -0.088], [0.0105, -0.076], [0.006, -0.06], [0, -0.044]], { axis: 'y' }); }); anchor('light', [0, -0.035 * s, z]); },
});
attachment({
  id: 'pennant', label: 'Pennant', group: 'Fittings', fits: ['haft'], params: [slider('length', 'Length', 0.12, 0.6, 0.34, 'mm'), slider('height', 'Height', 0.08, 0.3, 0.17, 'mm'), choice('shape', 'Shape', ['Swallowtail', 'Pointed', 'Square'])], slots: { cloth: { label: 'Cloth', mat: mat('linen', '#7a2320') }, metal: { label: 'Nails', mat: mat('iron') } },
  build({ g, p, host }) { const L = p.length, H = p.height, r = host.r, n = g.low ? 5 : 14, wave = (t: number) => Math.sin(t * 7) * 0.016 * t * (L / 0.3); g.use('cloth', { pattern: 'weave', size: 0.002, grain: 'y' }); const cut = (t: number) => (p.shape === 1 ? H * (1 - t * 0.97) : H); const strip = (y0: (t: number) => number, y1: (t: number) => number) => g.skin(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, x = wave(t), z = -r - 0.001 - t * L; return [v3(x + 0.0009, y0(t), z), v3(x + 0.0009, y1(t), z), v3(x - 0.0009, y1(t), z), v3(x - 0.0009, y0(t), z)]; })); const mid = () => -H / 2; if (p.shape === 0) { const nk = (t: number) => Math.max(0, (t - 0.6) / 0.4) * H * 0.45; strip(t => mid() + nk(t), t => mid() + H / 2); strip(t => mid() - H / 2, t => mid() - nk(t)); } else strip(t => mid() - cut(t) / 2, t => mid() + cut(t) / 2); g.lathe([[r - 0.0005, -H], [r + 0.0014, -H], [r + 0.0014, 0], [r - 0.0005, 0]], { axis: 'y', ring: true }); g.use('metal'); for (let i = 0; i < 4; i++) g.sphere(0, -H * (0.1 + i * 0.266), -r - 0.0012, 0.0024); },
});
