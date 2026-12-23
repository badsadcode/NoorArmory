/** What owners add themselves: wraps, tape, wire, charms, tallies, cheek rests and spare rounds. Most follow sleeve.ts; `panel` is a flat side: +Y out, +X down, +Z forward. */
import { CALIBRES } from '../calibres';
import { mat } from '../materials';
import { spline, v3, type Builder } from '../mesh';
import { turns } from '../motion';
import { attachment, choice, slider } from '../registry';
import { around, sectionAt, sideAt, sleeve } from '../sleeve';
import type { Era } from '../types';
import { round } from '../weapons/ammo';

const TAU = Math.PI * 2, RECENT: Era[] = ['wartime', 'coldwar', 'modern'], fabric = { pattern: 'weave' as const, size: 0.0022 };
type Host = Record<string, number>;

/** a strip wound round the mount from u0 to u1; the front edge of every turn lies on the one before */
function wind(g: Builder, h: Host, u0: number, u1: number, width: number, thick: number, cover: number, phase = 0) {
  const turnsN = Math.max(2, (u1 - u0) * h.len / (width * cover)), per = g.low ? 9 : 18, n = Math.ceil(turnsN * per), half = width / 2 / h.len;
  g.skin(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = u0 + (u1 - u0) * t, a = phase + t * turnsN * TAU; return [around(h, u - half, a, -0.0004), around(h, u + half, a, 0.0002), around(h, u + half, a, thick * 2.1), around(h, u - half, a, thick)]; }));
  return phase + turnsN * TAU;
}
attachment({
  id: 'cloth_wrap', label: 'Cloth wrap', group: 'Wraps & charms', fits: ['wrap'], params: [slider('cover', 'Covers', 0.35, 1, 0.8), slider('width', 'Strip width', 0.012, 0.035, 0.021, 'mm'), choice('ends', 'Loose ends', ['No', 'Yes'], 1)], slots: { cloth: { label: 'Cloth', mat: mat('linen', '#8a7a5b') } },
  build({ g, p, host, rng }) {
    const pad = p.width * 0.55 / host.len, c = Math.min(p.cover, 1 - pad * 2) / 2, w = p.width; g.use('cloth', { ...fabric, grain: 'x' }); const a = wind(g, host, 0.5 - c, 0.5 + c, w, 0.0013, 0.72, 0.6);
    const u = 0.5 + c; // a cord holds the last turn
    g.use('cloth', { ...fabric, grain: 'x' }).sweep(Array.from({ length: g.low ? 9 : 18 }, (_, i, m = g.low ? 9 : 18) => around(host, u, i / m * TAU, 0.0026)), 0.0017, { loop: true, seg: 6 });
    if (p.ends) for (const s of [0, 1]) { const b = around(host, u, a + s * 0.5, 0.0024), d = b.clone().setZ(0).normalize(), L = 0.035 + rng.next() * 0.02, side = v3(-d.y, d.x, 0); g.limb(spline([b, b.clone().addScaledVector(d, 0.006).add(v3(0, 0, 0.004)), b.clone().addScaledVector(d, 0.007).addScaledVector(side, L * 0.4 * (s ? 1 : -1)).add(v3(0, 0, L * 0.35)), b.clone().addScaledVector(d, 0.003).addScaledVector(side, L * 0.8 * (s ? 1 : -1)).add(v3(0, 0, L * 0.6))], g.low ? 4 : 10), t => ({ w: w * (0.32 + 0.25 * t), h: 0.0012, e: 6 }), { normal: d, seg: 8 }); }
  },
});
attachment({
  id: 'tape_wrap', label: 'Tape', group: 'Wraps & charms', fits: ['wrap'], eras: RECENT, params: [slider('cover', 'Covers', 0.2, 1, 0.6), slider('place', 'Place', 0, 1, 0.5)], slots: { tape: { label: 'Tape', mat: mat('rubber', '#2b2c2e') } },
  build({ g, p, host }) { const c = Math.min(p.cover, 0.96), u0 = 0.02 + (0.96 - c) * p.place, w = 0.024, k = w * 0.5 / host.len; g.use('tape', { pattern: 'spiral', size: 0.013, grain: 'z' }); sleeve(g, host, u0, u0 + c, 0.0015); g.use('tape'); wind(g, host, u0 + k * 1.3, u0 + Math.max(k * 2.5, c - k * 1.3), w, 0.0015, 1.9); },
});
attachment({
  id: 'barbed_wire', label: 'Barbed wire', group: 'Wraps & charms', fits: ['wrap'], eras: ['frontier', ...RECENT], when: h => h.melee === 1, params: [slider('cover', 'Covers', 0.4, 1, 0.85), slider('turns', 'Turns', 3, 10, 6, undefined, 1), slider('barb', 'Barb length', 0.006, 0.018, 0.011, 'mm')], slots: { wire: { label: 'Wire', mat: mat('iron', '#5b5148') } },
  build({ g, p, host, rng }) {
    const c = p.cover * 0.94, T = p.turns, per = g.low ? 7 : 14, n = Math.round(T * per), r = 0.0012, at = (t: number, out = 0) => around(host, 0.5 - c / 2 + c * t, t * T * TAU + Math.sin(t * 19) * 0.18, 0.0009 + out + 0.0009 * Math.sin(t * 47)); g.use('wire');
    g.sweep(Array.from({ length: n + 1 }, (_, i) => at(i / n)), r, { seg: g.low ? 3 : 5 }); for (const t of [0, 1]) { const u = 0.5 - c / 2 + c * t; g.sweep(Array.from({ length: g.low ? 8 : 16 }, (_, i, m = g.low ? 8 : 16) => around(host, u, i / m * TAU, 0.0009)), r, { loop: true, seg: g.low ? 3 : 5 }); } // tied off at both ends
    const m = Math.round(T * 3.4); for (let i = 0; i < m; i++) { const t = (i + 0.5) / m, q = at(t), d = at(t, 0.01).sub(q).normalize(), f = at(Math.min(1, t + 0.004)).sub(q).normalize(), s = d.clone().cross(f), a = rng.next() * 0.7 - 0.35;
      for (const e of [1, -1]) { const dir = d.clone().multiplyScalar(0.75 + 0.2 * e).addScaledVector(s, e * 0.75).addScaledVector(f, a * e).normalize(); g.sweep([q.clone().addScaledVector(dir, -0.0022), q.clone().addScaledVector(dir, p.barb * 0.5), q.clone().addScaledVector(dir, p.barb)], x => (x > 0.9 ? 0.0001 : 0.0011), { seg: 4 }); }
      if (!g.low) g.sweep([q.clone().addScaledVector(f, -0.0026), q.clone().addScaledVector(f, 0.0026)], r * 1.75, { seg: 6 }); }
  },
});

// ---------------------------------------------------------------- charms: hang on a loop of cord round a bar (host barW, barH) or a grip (host w, d)
const SHAPES = ['Dog tags', 'Dice', 'Skull', 'Cartridge', 'Star', 'Feathers'];
attachment({
  id: 'charm', label: 'Hanging charm', group: 'Wraps & charms', fits: ['charm', 'tassel'], params: [choice('shape', 'Charm', SHAPES), slider('cord', 'Cord', 0.015, 0.07, 0.03, 'mm'), slider('size', 'Size', 0.7, 1.6, 1, 'x')],
  slots: { cord: { label: 'Cord', mat: mat('cord', '#3a3532') }, charm: { label: 'Charm', mat: mat('satin', '#a8aaac') }, trim: { label: 'Details', mat: mat('dark', '#1a1a1b') } },
  build({ g, p, host, part }) {
    const grip = !host.barW, eye = host.eye === 1, a = (grip ? host.w * 0.62 : host.barW / 2) + 0.0014, b = (grip ? host.d * 0.62 : eye ? 0.0012 : host.barH / 2) + 0.0014, n = g.low ? 8 : 16, L = p.cord, r = 0.0011, x = grip ? a + 0.002 : eye ? 0.0062 : 0, y = grip ? 0 : eye ? -0.0042 - b : -b;
    if (eye) { g.use('charm').at({ rz: -90 }, () => g.lathe([[0, -0.004], [0.0052, -0.004], [0.0052, 0.0012], [0.0044, 0.002], [0, 0.002]], { axis: 'y' })); g.at({ x: 0.0062 }, () => g.torus(0.0042, 0.001, { axis: 'z' })); } // a ring on a round plate
    g.use('cord', { grain: 'z' }).sweep(Array.from({ length: n }, (_, i) => { const t = i / n * TAU, c = Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.7 * a, s = Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** 0.7 * b; return grip ? v3(c, 0, s) : eye ? v3(x, y + b + s, c) : v3(c, s, 0); }), r, { loop: true, seg: 6 }); g.sphere(x, y - 0.0012, 0, 0.0027);
    // everything below the knot is one node, so a game can let it dangle
    part('charm', [x, y, 0], q => {
      const s = p.size, k = p.shape; q.use('cord').sweep([v3(0, 0, 0), v3(0.0009, -L * 0.5, 0.0006), v3(0, -L, 0)], r, { seg: 6 }); q.at({ y: -L, s }, () => {
        q.use('charm'); if (k !== 5) q.torus(0.0032, 0.0008, { axis: 'z' });
        if (k === 0) for (const e of [0, 1]) q.at({ y: -0.0024, x: (e - 0.5) * 0.0032, ry: e * 16 - 4, rx: e * 7 }, () => { q.use('charm').plate([[-0.0135, -0.047, 0.012], [0.0135, -0.047, 0.012], [0.0135, 0, 0.012], [-0.0135, 0, 0.012]], 0.0015, { bevel: 0.0004 }); q.use('trim').both(() => q.at({ x: 0.0008 }, () => { for (let i = 0; i < 4; i++) q.box(0, -0.016 - i * 0.0062, 0, 0.0002, 0.0016, 0.017 - (i % 2) * 0.005, 0); })); });
        if (k === 1) for (const e of [0, 1]) q.at({ x: e * 0.009 - 0.004, y: -0.011 - e * 0.013, z: e * 0.004, rx: 30 + e * 40, rz: 20 + e * 30 }, () => { const h = 0.0068; q.use('charm').box(0, 0, 0, h * 2, h * 2, h * 2, 0.0016); q.use('trim'); const pip = (u: number, v: number) => q.at({ x: u * h * 0.5, y: v * h * 0.5 }, () => q.lathe([[0, h - 0.0002], [0.0013, h - 0.0002], [0.0013, h + 0.0002], [0, h + 0.0002]], { seg: 6 })); const face = (rx: number, ry: number, l: number[][]) => q.at({ rx, ry }, () => l.forEach(([u, v]) => pip(u, v))); face(0, 0, [[0, 0]]); face(0, 180, [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]]); face(0, 90, [[-1, -1], [1, 1]]); face(0, -90, [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]]); face(90, 0, [[-1, -1], [0, 0], [1, 1]]); face(-90, 0, [[-1, -1], [1, 1], [-1, 1], [1, -1]]); });
        if (k === 2) q.at({ y: -0.0145 }, () => { q.use('charm').sphere(0, 0, -0.001, 0.0112, 0.88, 0.96, 1.08); q.loft([{ t: -0.0145, w: 0.0088, h: 0.007, o: 0.0056, e: 3.4 }, { t: -0.0095, w: 0.0108, h: 0.0095, o: 0.0046, e: 3.2 }, { t: -0.004, w: 0.0165, h: 0.012, o: 0.0036, e: 2.8 }], { axis: 'y', round: 0.0008 }); q.use('trim').both(() => q.sphere(0.0041, -0.0022, 0.0092, 0.0031, 1, 1.05, 0.62)); q.at({ y: -0.0068, z: 0.0099 }, () => q.plate([[0, 0.0016], [0.0004, 0.0016], [0.0004, -0.0014], [0, -0.0014]], 0.0022, { bevel: 0 })); for (const u of [-1.5, -0.5, 0.5, 1.5]) q.box(u * 0.0019, -0.0118, 0.0092, 0.0004, 0.0038, 0.0008, 0); });
        if (k === 3) { const c = CALIBRES.rifle_short; q.at({ y: -0.0025, rz: 180 }, () => { q.use('charm', { grain: 'y' }).lathe([[0, 0], [c.base, 0], [c.base, 0.0013], [c.base * 0.84, 0.0018], [c.base * 0.84, 0.0028], [c.base, 0.0038], [c.base * 0.95, c.case * 0.78], [c.mouth, c.case * 0.88], [c.mouth, c.case], [c.bullet, c.case], [c.bullet * 0.9, c.case + 0.008], [c.bullet * 0.5, c.case + 0.0145], [0, c.total]], { axis: 'y' }); }); }
        if (k === 4) { const o = Array.from({ length: 10 }, (_, i) => { const t = i / 10 * TAU + Math.PI / 2, R = i % 2 ? 0.0062 : 0.0152; return [Math.cos(t) * R, Math.sin(t) * R - 0.0172] as [number, number]; }); q.use('charm').plate(o, 0.003, { bevel: 0.0011 }); }
        if (k === 5) for (const e of [-1, 0, 1]) q.at({ rx: e * 17, x: e * 0.0016 }, () => { const l = 0.05 - Math.abs(e) * 0.009; q.use('charm', { pattern: 'feather', size: 0.002, grain: 'y' }).plate([[0, -0.007], [0.0052, -0.014, 0.004], [0.0058, -l * 0.7, 0.008], [0, -l], [-0.0052, -l * 0.72, 0.008], [-0.0046, -0.015, 0.004]], 0.0009, { bevel: 0 }); q.use('trim').rod(-l * 0.94, 0, 0.0004, 0.0009, { axis: 'y', seg: 5 }); });
      });
    }, [turns('swing', [1, 0, 0], 0.6)]);
  },
});

// ---------------------------------------------------------------- marks
attachment({
  id: 'tally_marks', label: 'Tally marks', group: 'Wraps & charms', fits: ['mark', 'panel'], params: [slider('count', 'Count', 1, 30, 12, undefined, 1), slider('height', 'Height', 0.005, 0.014, 0.009, 'mm')], slots: { mark: { label: 'Marks', mat: mat('paint', '#cfc7b2', 0.2) } },
  build({ g, p, host, rng }) {
    const n = Math.round(p.count), flat = !host.len, long = flat ? host.l : host.len, groups = Math.ceil(n / 5), rows = Math.min(3, Math.ceil(groups * 0.0235 / (long * 0.92))), per = Math.ceil(groups / rows), step = Math.min(0.0235, long * 0.92 / per), H = Math.min(p.height, (flat ? host.h : 0.05) * 0.86 / rows / 1.25), gap = step * 0.17;
    /** v = up, z = along; both from the middle of the field */
    const stroke = (v0: number, z0: number, v1: number, z1: number) => { const k = flat ? 1 : 4, at = (t: number) => { const v = v0 + (v1 - v0) * t, z = z0 + (z1 - z0) * t; return flat ? v3(-v, 0.0001, z) : v3(sideAt(host, z / host.len + 0.5, v) + 0.0001, v, z); }; g.sweep(Array.from({ length: k + 1 }, (_, i) => at(i / k)), { w: 0.0011, h: 0.0007 }, { normal: flat ? v3(0, 1, 0) : v3(1, 0, 0) }); };
    g.use('mark'); for (let i = 0; i < n; i++) { const q = Math.floor(i / 5), row = Math.floor(q / per), z = ((per - 1) / 2 - (q % per)) * step, v = ((rows - 1) / 2 - row) * H * 1.25, j = () => (rng.next() - 0.5) * H * 0.14;
      if (i % 5 === 4) stroke(v - H * 0.34, z - gap * 2.1, v + H * 0.34, z + gap * 2.1); else { const at = z + (1.5 - (i % 5)) * gap; stroke(v - H / 2 + j(), at + j(), v + H / 2 + j(), at + j()); } }
  },
});

// ---------------------------------------------------------------- on the shoulder stock
/** strap round the stock with a buckle on the left */
const strap = (g: Builder, h: Host, u: number, grow: number) => { const w = 0.013 / h.len / 2; g.use('strap', { ...fabric, grain: 'z' }); sleeve(g, h, u - w, u + w, grow); const s = sectionAt(h, u), z = (u - 0.5) * h.len, y = s.o - s.h * 0.12; g.use('metal').at({ x: sideAt(h, u, y) + grow, y, z }, () => g.plate([[-0.0085, -0.007, 0.002], [0.0085, -0.007, 0.002], [0.0085, 0.007, 0.002], [-0.0085, 0.007, 0.002]], 0.0022, { bevel: 0.0005, holes: [[[-0.0062, -0.0046, 0.001], [0.0062, -0.0046, 0.001], [0.0062, 0.0046, 0.001], [-0.0062, 0.0046, 0.001]]] })); };
attachment({
  id: 'cheek_rest', label: 'Strap-on cheek rest', group: 'Stocks', fits: ['butt'], eras: ['gunpowder', 'frontier', ...RECENT], params: [slider('height', 'Height', 0.006, 0.03, 0.014, 'mm')], slots: { pad: { label: 'Pad', mat: mat('leather', '#5b3d28') }, strap: { label: 'Straps', mat: mat('webbing') }, metal: { label: 'Buckles', mat: mat('blued') } },
  build({ g, p, host }) {
    const H = p.height, key = (u: number, k: number) => { const s = sectionAt(host, u), h = s.h * 0.3 + H * k; return { t: (u - 0.5) * host.len, w: s.w + 0.0075 * k + 0.002, h, o: s.o + s.h / 2 + H * k - h / 2, x: s.x, e: 2.7 }; };
    g.use('pad', { grain: 'z' }).loft([key(0.04, 0.55), key(0.18, 1), key(0.5, 1.04), key(0.8, 1), key(0.96, 0.5)], { steps: 3, round: 0.0026 }); for (const u of [0.24, 0.74]) { strap(g, host, u, 0.0021); const s = sectionAt(host, u), w = 0.0065, k = key(u, 1); g.use('strap', { ...fabric, grain: 'z' }).loft([-w, w].map(d => ({ t: k.t + d, w: k.w + 0.0034, h: k.h + 0.0034, o: k.o, x: s.x, e: 2.7 })), { linear: true }); }
  },
});
/** cuff with a row of rounds standing in loops */
function cuff(g: Builder, host: Host, count: number, left: boolean, key: string) {
  const c = CALIBRES[key], R = c.base * (c.rim ? 1.06 : 1), pitch = R * 2 + 0.0022, n = Math.min(Math.round(count), Math.floor(host.len * 0.9 / pitch)), a = left ? 0 : Math.PI, side = left ? 1 : -1; g.use('body', { ...fabric, grain: 'z' }); sleeve(g, host, 0.03, 0.97, 0.0016); for (const u of [0.05, 0.95]) sleeve(g, host, u - 0.02, u + 0.02, 0.0024);
  for (let i = 0; i < n; i++) { const u = 0.5 + (i - (n - 1) / 2) * pitch / host.len, q = around(host, u, a, 0.0014 + R); g.at({ x: q.x, y: q.y + c.total * 0.42, z: q.z, rz: 180 }, () => round(g, c, g.low ? 6 : 12)); g.use('body', { ...fabric, grain: 'x' }).at({ x: q.x, y: q.y, z: q.z }, () => { g.pipe(-0.0095, 0.0095, R + 0.0011, R * 0.9, { axis: 'y', bevel: 0, seg: g.low ? 6 : 12 }); g.box(-side * R * 0.8, 0, 0, R * 0.9, 0.019, pitch * 0.98, 0); }); }
}
const rounds = { body: { label: 'Cuff', mat: mat('webbing', '#3d3d30') }, hull: { label: 'Case', mat: mat('brass', '#b8914a') }, bullet: { label: 'Bullet', mat: mat('brass', '#9c5f3c') }, base: { label: 'Primer', mat: mat('brass', '#c9a75c') } }, side = choice('side', 'Side', ['Right', 'Left']);
const shells = { hull: { label: 'Shells', mat: mat('polymer', '#8f1f1b') }, base: { label: 'Shell bases', mat: mat('brass', '#c9a75c') } };
attachment({ id: 'butt_rounds', label: 'Cartridge cuff', group: 'Stocks', fits: ['butt'], eras: ['frontier', ...RECENT], when: h => !h.shells, params: [slider('count', 'Rounds', 2, 8, 6, undefined, 1), side], slots: rounds, build: ({ g, p, host }) => cuff(g, host, p.count, p.side === 1, 'rifle') });
attachment({ id: 'butt_shells', label: 'Shell cuff', group: 'Stocks', fits: ['butt'], eras: ['frontier', ...RECENT], when: h => h.shells === 1, params: [slider('count', 'Shells', 2, 5, 4, undefined, 1), side], slots: { body: rounds.body, ...shells }, build: ({ g, p, host }) => cuff(g, host, p.count, p.side === 1, 'shotgun') });
attachment({
  id: 'shell_saddle', label: 'Side shell holder', group: 'Magazines', fits: ['panel'], eras: ['coldwar', 'modern'], when: h => h.shells === 1, params: [slider('count', 'Shells', 2, 6, 5, undefined, 1)], slots: { body: { label: 'Holder', mat: mat('polymer', '#222426') }, ...shells, metal: { label: 'Screws', mat: mat('satin', '#6f7276') } },
  build({ g, p, host }) {
    const c = CALIBRES.shotgun, R = c.base * 1.06, pitch = R * 2 + 0.0016, n = Math.min(Math.round(p.count), Math.max(2, Math.floor((host.l + 0.012) / pitch))), L = n * pitch + 0.004, h = Math.min(host.h, 0.034); g.use('body').box(0, 0.0012, 0, h, 0.0036, L, 0.001);
    for (let i = 0; i < n; i++) g.at({ z: (i - (n - 1) / 2) * pitch, y: 0.0034 + R }, () => { g.at({ x: -c.total / 2, rz: -90 }, () => round(g, c, g.low ? 7 : 14)); g.use('body').pipe(-0.013, 0.013, R + 0.0009, R * 0.9, { axis: 'x', bevel: 0, seg: g.low ? 7 : 14 }); g.box(0, -R * 0.72, 0, 0.026, R * 0.75, pitch * 0.99, 0); });
    g.use('metal'); for (const e of [-1, 1]) g.at({ z: e * (L / 2 - 0.0015), x: h * 0.36 }, () => g.rod(0.002, 0.004, 0.0027, 0.0027, { axis: 'y', seg: 8 }));
  },
});
