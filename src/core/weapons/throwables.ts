/** Things to throw. Outer shape only. The origin is where the hand closes round the body. */
import { mat } from '../materials';
import { spline, v3, type Builder } from '../mesh';
import { slides, turns } from '../motion';
import { choice, slider, weapon } from '../registry';
import type { BuildCtx } from '../types';

const OLIVE = '#4b5132', thrown = { hold: 'one' as const, socket: 'hand_r_socket' as const, family: 'Throwables' as const, carry: ['hip_l_socket' as const, 'hip_r_socket' as const] };
/** the top that hand and smoke grenades share: collar, safety lever down the side (+Z), ring on the left. `y` = top of the body, `r` = its radius, `low` = where the lever ends */
function cap(c: BuildCtx, y: number, r: number, low: number, neck = 0.0105) {
  const { g, part, p } = c, lean = r + 0.0035;
  g.use('metal').lathe([[0, y - 0.004], [neck * 1.15, y - 0.004], [neck * 1.15, y + 0.003], [neck, y + 0.005], [neck, y + 0.013], [neck * 0.8, y + 0.016], [0, y + 0.016]], { axis: 'y', seg: g.low ? 8 : 16 }); g.box(0, y + 0.012, 0.002, 0.0135, 0.012, 0.022, 0.0014);
  if (!p.pin) return;
  part('lever', [0, y + 0.0165, 0.012], b => b.use('lever').sweep(spline([v3(0, 0.0015, -0.016), v3(0, 0.0022, -0.004), v3(0, -0.0005, lean * 0.45), v3(0, -0.012, lean - 0.0105), v3(0, -0.03, lean - 0.0095), v3(0, low - y - 0.0165, lean - 0.011)], b.low ? 6 : 16), { w: 0.0115, h: 0.0013 }, { normal: v3(0, 1, 0.02) }), [turns('release', [-1, 0, 0], 1.9, { after: 'remove' })]);
  part('pin', [0.009, y + 0.0125, 0.004], b => { b.use('ring').rod(-0.02, 0.003, 0.0011, 0.0011, { axis: 'x', seg: 6 }); b.at({ x: 0.0035, y: -0.0125 }, () => b.torus(0.0125, 0.0011, { axis: 'x', seg: b.low ? 10 : 24 })); }, [slides('remove', [1, 0, 0], 0.05)]);
}
const slots = { body: { label: 'Body', mat: mat('paint', OLIVE) }, metal: { label: 'Cap', mat: mat('parkerized', '#5a5c55') }, lever: { label: 'Lever', mat: mat('paint', OLIVE) }, ring: { label: 'Pin and ring', mat: mat('satin') }, band: { label: 'Coloured band', mat: mat('paint', '#c9a227') } };

weapon({
  id: 'grenade', label: 'Hand grenade', ...thrown, tags: 'explosive frag bomb throw soldier military',
  params: [slider('size', 'Size', 0.85, 1.2, 1, 'x'), choice('shape', 'Body', ['Smooth ball', 'Ribbed egg', 'Head on a stick']), choice('pin', 'Lever and ring', ['Gone', 'In place'], 1)],
  slots: { ...slots, wood: { label: 'Handle', mat: mat('beech') } },
  styles: {
    modern: { label: 'Round hand grenade', era: 'modern', params: { shape: 0 } }, ribbed: { label: 'Ribbed hand grenade', era: 'wartime', params: { shape: 1 }, mats: { body: mat('castmetal', '#474b34') } },
    stick: { label: 'Stick grenade', era: 'wartime', params: { shape: 2 }, mats: { body: mat('paint', '#4a4d45') }, fixed: ['shape'] },
  },
  mass: (p, s) => (p.shape === 2 || s === 'stick' ? 0.6 : p.shape ? 0.55 : 0.4) * p.size ** 3,
  build(c) {
    const { g, p, part, anchor } = c, k = p.size;
    if (p.shape === 2) { // the hand holds the handle
      const y = 0.1; g.use('wood', { grain: 'y' }).loft([{ t: -0.1, w: 0.026, h: 0.026, e: 2 }, { t: -0.06, w: 0.0235, h: 0.0235, e: 2 }, { t: 0.04, w: 0.0225, h: 0.0225, e: 2 }, { t: y + 0.01, w: 0.025, h: 0.025, e: 2 }], { axis: 'y', round: 0.0015, steps: 3 });
      g.use('metal').lathe([[0, y - 0.004], [0.015, y - 0.004], [0.017, y + 0.006], [0.0285 * k, y + 0.014], [0, y + 0.014]], { axis: 'y' }); g.use('body').lathe([[0, y + 0.012], [0.0325 * k, y + 0.012], [0.0335 * k, y + 0.014], [0.0335 * k, y + 0.012 + 0.085 * k], [0.032 * k, y + 0.0145 + 0.085 * k], [0, y + 0.0145 + 0.085 * k]], { axis: 'y' }); g.use('band').lathe([[0.033 * k, y + 0.03], [0.0339 * k, y + 0.0303], [0.0339 * k, y + 0.0357], [0.033 * k, y + 0.036]], { axis: 'y', ring: true });
      g.use('metal').at({ x: 0.0335 * k }, () => g.plate([[-0.006, y + 0.02], [0.006, y + 0.02], [0.006, y + 0.075], [-0.006, y + 0.075]], 0.003, { bevel: 0.0006 }));
      if (p.pin) part('cap', [0, -0.1, 0], b => { b.use('metal').lathe([[0, -0.008], [0.0125, -0.008], [0.0142, -0.006], [0.0142, 0.006], [0, 0.006]], { axis: 'y', seg: b.low ? 8 : 18 }); }, [slides('remove', [0, -1, 0], 0.05)]);
      anchor('fuse_point', [0, -0.108, 0]); return;
    }
    const R = 0.0325 * k, H = (p.shape ? 0.043 : 0.0335) * k, n = g.low ? 6 : 14, prof = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n - 0.5) * Math.PI; return [i === 0 ? 0 : Math.max(0.009, Math.cos(a) ** 0.8 * R * (p.shape ? 0.9 : 1)), Math.sin(a) * H] as [number, number]; }); prof.push([0, H]);
    g.use('body', p.shape ? {} : { pattern: 'stipple', size: 0.0012 }).lathe(prof, { axis: 'y' });
    if (p.shape) { // raised blocks between the grooves
      const cols = 8, rows = 4; for (let j = 0; j < rows; j++) { const f = (y: number) => Math.max(0.012, Math.cos(Math.asin(Math.min(0.99, Math.abs(y / H)))) ** 0.8 * R * 0.9), y0 = H * (-0.76 + j * 0.39), y1 = y0 + H * 0.32, r0 = f(y0), r1 = f(y1);
        for (let i = 0; i < cols; i++) g.at({ ry: (i + 0.5) * 360 / cols }, () => { const w0 = r0 * 0.66, w1 = r1 * 0.66; g.skin([[[-w0, y0, r0 - 0.004], [w0, y0, r0 - 0.004], [w1, y1, r1 - 0.004], [-w1, y1, r1 - 0.004]], [[-w0, y0, r0 * 0.97], [w0, y0, r0 * 0.97], [w1, y1, r1 * 0.97], [-w1, y1, r1 * 0.97]], [[-w0 * 0.84, y0 + 0.0012, r0 + 0.0024], [w0 * 0.84, y0 + 0.0012, r0 + 0.0024], [w1 * 0.84, y1 - 0.0012, r1 + 0.0024], [-w1 * 0.84, y1 - 0.0012, r1 + 0.0024]]].map(l => l.map(q => v3(q[0], q[1], q[2])))); }); }
    } else { g.use('body').lathe([[R * 0.985, -0.002], [R + 0.0009, -0.0014], [R + 0.0009, 0.0014], [R * 0.985, 0.002]], { axis: 'y', ring: true }); g.use('band').lathe([[R * 0.8, H * 0.6], [R * 0.86, H * 0.585], [R * 0.76, H * 0.7], [R * 0.7, H * 0.7]], { axis: 'y', ring: true }); }
    cap(c, H, R, -H * 0.55); anchor('fuse_point', [0, H + 0.016, 0]);
  },
});

weapon({
  id: 'grenade_smoke', label: 'Smoke grenade', ...thrown, tags: 'smoke canister flash stun signal throw police swat military',
  params: [slider('length', 'Length', 0.09, 0.16, 0.128, 'mm'), slider('width', 'Width', 0.04, 0.066, 0.058, 'mm'), choice('holes', 'Openings', ['Top', 'All round']), choice('pin', 'Lever and ring', ['Gone', 'In place'], 1)], slots,
  styles: {
    smoke: { label: 'Smoke grenade', era: 'modern', mats: { body: mat('paint', '#5c6355'), band: mat('paint', '#d6d3c4') } }, signal: { label: 'Coloured signal smoke', era: 'modern', mats: { body: mat('paint', '#6a6f63'), band: mat('paint', '#b0352c') } },
    stun: { label: 'Stun grenade', era: 'modern', params: { length: 0.125, width: 0.046, holes: 1 }, mats: { body: mat('parkerized', '#2c2d2e'), lever: mat('satin'), band: mat('paint', '#3f6f9a') } },
  },
  mass: p => 1450 * p.length * p.width ** 2,
  build(c) {
    const { g, p, anchor } = c, R = p.width / 2, H = p.length / 2, o = { axis: 'y' as const };
    if (p.holes) { // a cage of six bars round a core
      const n = 6; g.use('metal').rod(-H + 0.004, H - 0.004, R * 0.66, R * 0.66, o); for (const s of [-1, 1]) g.use('body').rod(s * H - 0.008 - s * 0.008, s * H + 0.008 - s * 0.008, R, R, { ...o, bevel: 0.0014 });
      for (let i = 0; i < n; i++) g.at({ ry: i * 360 / n }, () => g.use('body').at({ x: R * 0.8 }, () => g.plate([[-R * 0.3, -H + 0.01], [R * 0.3, -H + 0.01], [R * 0.3, H - 0.01], [-R * 0.3, H - 0.01]], R * 0.34, { bevel: 0.0012 }))); g.rod(-0.006, 0.006, R * 0.985, R * 0.985, o); g.use('band').lathe([[R * 0.97, H - 0.0115], [R * 1.006, H - 0.0112], [R * 1.006, H - 0.0058], [R * 0.97, H - 0.0055]], { ...o, ring: true });
    } else {
      g.use('body').lathe([[0, -H + 0.0015], [R * 0.9, -H + 0.0015], [R * 0.93, -H], [R, -H], [R * 1.02, -H + 0.0015], [R * 1.02, -H + 0.0035], [R * 0.985, -H + 0.005], [R * 0.985, H - 0.005], [R * 1.02, H - 0.0035], [R * 1.02, H - 0.0015], [R, H], [R * 0.93, H], [R * 0.9, H - 0.0015], [0, H - 0.0015]], o);
      g.use('band').lathe([[R * 0.97, H * 0.35], [R * 0.99, H * 0.352], [R * 0.99, H * 0.62], [R * 0.97, H * 0.622]], { ...o, ring: true }); g.use('dark'); if (!g.low) for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2; g.at({ x: Math.cos(a) * R * 0.66, z: Math.sin(a) * R * 0.66 }, () => g.rod(H - 0.003, H - 0.0012, 0.0032, 0.0032, { ...o, seg: 8, bevel: 0 })); }
    }
    cap(c, H - 0.002, R, -H * 0.25); anchor('fuse_point', [0, H + 0.014, 0]);
  },
});

/** outlines of bottles as [radius, height] with height 0 at the foot; everything in shares of the largest radius and of the height */
const BOTTLES: [number, number][][] = [
  [[0.9, 0], [1, 0.02], [1, 0.52], [0.93, 0.6], [0.6, 0.72], [0.44, 0.8], [0.41, 0.95]], // beer: sloping shoulder
  [[0.92, 0], [1, 0.015], [1, 0.58], [0.95, 0.63], [0.7, 0.69], [0.42, 0.73], [0.38, 0.95]], // wine: high shoulder, long neck
  [[0.95, 0], [1, 0.02], [1, 0.62], [0.9, 0.68], [0.5, 0.74], [0.36, 0.77], [0.34, 0.95]], // spirits: broad and square-shouldered
];
weapon({
  id: 'bottle_rag', label: 'Bottle with a rag', ...thrown, carry: ['hip_r_socket'], tags: 'fire bomb petrol cocktail riot improvised street molotov throw',
  params: [slider('height', 'Height', 0.19, 0.32, 0.235, 'mm'), slider('width', 'Width', 0.055, 0.09, 0.063, 'mm'), choice('shape', 'Bottle', ['Beer', 'Wine', 'Spirits']), slider('rag', 'Rag', 0.03, 0.12, 0.07, 'mm'), slider('fill', 'Filled', 0.2, 0.85, 0.6, 'x'), choice('label', 'Paper label', ['No', 'Yes'], 1), choice('flame', 'Burning', ['No', 'Yes'])],
  slots: { glass: { label: 'Glass', mat: mat('bottle') }, liquid: { label: 'Liquid', mat: mat('lens', '#8a6a24') }, rag: { label: 'Rag', mat: mat('linen', '#b8ab8d') }, label: { label: 'Label', mat: mat('card', '#cbb98e') }, flame: { label: 'Flame', mat: mat('glow', '#ff8a2a') } },
  styles: { beer: { label: 'Beer bottle with a rag', era: 'modern', mats: { glass: mat('bottle', '#4a2a12') } }, wine: { label: 'Wine bottle with a rag', era: 'wartime', params: { shape: 1, height: 0.3, width: 0.074 } }, spirits: { label: 'Burning bottle', era: 'modern', params: { shape: 2, height: 0.25, width: 0.08, flame: 1, rag: 0.085 }, mats: { glass: mat('bottle', '#8a958f') } } },
  mass: p => 0.3 + 0.62 * Math.PI * (p.width / 2) ** 2 * p.height * 1000 * p.fill,
  build({ g, p, rng, anchor }) {
    const R = p.width / 2, H = p.height, y0 = -H * 0.34, o = { axis: 'y' as const, seg: g.seg(R) }, line = BOTTLES[p.shape].map(([r, y]) => [r * R, y0 + y * H] as [number, number]), [neck, top] = line[line.length - 1], w = 0.0022;
    const lip: [number, number][] = [[neck * 1.28, top], [neck * 1.32, top + H * 0.015], [neck * 1.28, y0 + H]], inner = [...line].reverse().map(([r, y], i, l) => [Math.max(0.004, r - w), i === l.length - 1 ? y + 0.004 : y] as [number, number]);
    // glass is see-through only when the export asks for it; painted on, it hides the liquid
    g.use(g.glass ? 'clear' : 'glass').lathe(g.glass ? [[0, y0], ...line, ...lip, [neck - w, y0 + H], ...inner, [0, y0 + 0.004]] : [[0, y0], ...line, ...lip, [0, y0 + H]], o);
    if (g.glass) { const f = y0 + H * p.fill, body = line.filter(q => q[1] < f), a = body[body.length - 1], b = line.find(q => q[1] >= f) ?? a, r = a[0] + (b[0] - a[0]) * (b === a ? 0 : (f - a[1]) / (b[1] - a[1])); g.use('liquid').lathe([[0, y0 + 0.0045], ...body.map(([q, y], i) => [q - w * 1.3, i ? y : y + 0.005] as [number, number]), [r - w * 1.3, f], [0, f]], o); }
    if (p.label) { const a = y0 + H * 0.13, b = y0 + H * 0.45; g.use('label').lathe([[R * 0.99, a], [R * 1.006, a + 0.0002], [R * 1.006, b - 0.0002], [R * 0.99, b]], { ...o, ring: true }); }
    // rag: a wad in the neck and a tail that hangs over the lip
    const Y = y0 + H, t = p.rag; g.use('rag', { grain: 'y' }).lathe([[0, Y - 0.03], [neck * 0.72, Y - 0.03], [neck * 0.86, Y - 0.002], [neck * 1.15, Y + 0.004], [neck * 0.95, Y + 0.013], [neck * 0.4, Y + 0.019], [0, Y + 0.02]], { ...o, seg: g.low ? 7 : 11 });
    const j = () => (rng.next() - 0.5) * 0.008, path = spline([v3(0, Y + 0.006, 0), v3(j(), Y + 0.017, neck * 0.9), v3(j(), Y + 0.004, neck * 1.9), v3(j(), Y - t * 0.5, neck * 2 + j()), v3(j(), Y - t, neck * 2.1 + j())], g.low ? 6 : 16);
    g.limb(path, q => ({ w: 0.012 + 0.018 * q + 0.004 * Math.sin(q * 9), h: 0.0042 - 0.0022 * q, e: 2.6 }), { normal: v3(0, 1, 0.3), seg: 8 }); g.limb(spline([v3(0, Y + 0.008, 0), v3(-neck * 0.6, Y + 0.022, -neck * 0.2), v3(-neck * 1.3, Y + 0.026, -neck * 0.5)], g.low ? 4 : 8), q => ({ w: 0.012 - 0.004 * q, h: 0.004 - 0.002 * q, e: 2.4 }), { normal: v3(0, 1, 0), seg: 8 });
    if (p.flame) { const f = (x: number, z: number, h: number, r: number) => g.use('flame').at({ x, z }, () => g.lathe([[0, Y + 0.008], [r * 0.7, Y + 0.012], [r, Y + h * 0.28], [r * 0.66, Y + h * 0.58], [r * 0.2, Y + h * 0.9], [0, Y + h]], { axis: 'y', seg: 7 })); f(0, 0, 0.075, 0.013); f(0.006, neck * 0.9, 0.05, 0.009); f(-0.008, -neck * 0.4, 0.045, 0.008); }
    anchor('fuse_point', [0, Y + 0.02, 0]);
  },
});
