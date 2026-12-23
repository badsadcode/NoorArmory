/** Near-future hand weapons: lit swords, vibro knives and shock batons. They point up (+Y), the edge looks to +Z. */
import { mat } from '../materials';
import type { Builder, P2 } from '../mesh';
import { choice, slider, weapon } from '../registry';
import { armour, lightLine, octo } from '../techkit';
import { LOOKS, techSlots } from './future';

const HAND = { hold: 'one', socket: 'hand_r_socket' } as const;
const { shell, shell2, frame, grip, accent, glow } = techSlots({ shell: mat('ceramic', '#54595e') });
const slots = { blade: { label: 'Blade', mat: mat('satin', '#777d83', 0.25) }, shell, shell2, frame, grip, accent, glow };
const colours = (k: keyof typeof LOOKS) => LOOKS[k];

/** angular handle from `bottom` to `top`, with a lit slit and a chamfered end */
function handle(g: Builder, bottom: number, top: number, w = 0.027, d = 0.034) {
  const h = d / 2, L = top - bottom; g.use('grip', { pattern: 'stipple', size: 0.0016 }).plate([[-h, bottom], [h - 0.002, bottom], [h, bottom + 0.02], [h - 0.0035, bottom + L * 0.45], [h, top], [-h, top], [-h + 0.0015, bottom + L * 0.5]], w, { bevel: 0.0075, round: true });
  armour(g, w / 2 + 0.001, [[-h * 0.42, bottom + 0.012], [h * 0.34, bottom + 0.02], [h * 0.34, top - 0.02], [-h * 0.42, top - 0.012]], { t: 0.004, slot: 'frame', bevel: 0.001 });
  g.use('shell').plate([[-h - 0.002, bottom - 0.012], [h - 0.006, bottom - 0.018], [h + 0.001, bottom - 0.008], [h + 0.001, bottom + 0.005], [-h - 0.002, bottom + 0.005]], w + 0.002, { bevel: 0.003 });
}

weapon({
  ...HAND, id: 'sword_energy', label: 'Energy sword', family: 'Swords', carry: ['hip_l_socket', 'back_socket'], tags: 'modern sci-fi future cyberpunk katana plasma laser light blade ninja',
  params: [slider('length', 'Blade length', 0.45, 1.05, 0.74, 'mm'), slider('width', 'Blade width', 0.028, 0.075, 0.038, 'mm'), slider('grip', 'Grip length', 0.095, 0.26, 0.2, 'mm'), choice('kind', 'Blade', ['Lit edge', 'Hard light', 'Split']), choice('tip', 'Point', ['Slanted', 'Pointed'])],
  slots,
  styles: {
    katana: { label: 'Plasma-edge katana', era: 'future', mats: { ...colours('street'), shell: mat('ceramic', '#24262c'), blade: mat('anodised', '#2b2e34', 0.2) } },
    hardlight: { label: 'Hard-light sword', era: 'future', params: { kind: 1, length: 0.8, width: 0.05, grip: 0.12, tip: 1 }, mats: colours('navy') },
    greatblade: { label: "Executioner's split blade", era: 'future', params: { kind: 2, length: 0.98, width: 0.074, grip: 0.25 }, mats: { ...colours('elite'), blade: mat('anodised', '#34373c', 0.3) } },
    officer: { label: "Officer's energy sabre", era: 'future', params: { length: 0.7, width: 0.032, grip: 0.11, tip: 1 }, mats: { ...colours('corporate'), blade: mat('satin') } },
  },
  build({ g, p, anchor }) {
    const G = 0.064, b0 = G + 0.02, T = b0 + p.length, W = p.width, B = -W * 0.55, E = W * 0.45, bottom = G - 0.008 - p.grip, point: P2[] = p.tip ? [[E, T - W * 1.7], [B + W * 0.4, T], [B, T - W * 0.8]] : [[E, T - W * 1.5], [B, T]];
    if (p.kind === 0) { // dark blade, light along the edge
      const e = E - 0.0065; g.use('blade').plate([[B, b0 - 0.02], [e, b0 - 0.02], [e, T - W * 1.45], ...(p.tip ? [[B + W * 0.36, T - W * 0.08], [B, T - W * 0.84]] as P2[] : [[B, T - W * 0.16]] as P2[])], 0.0062, { bevel: 0.002 });
      g.use('glow').plate([[e - 0.0015, b0 + 0.03], [E, b0 + 0.036], ...point.slice(0, p.tip ? 2 : 2), ...(p.tip ? [[B + W * 0.34, T - W * 0.16]] as P2[] : [[B, T - W * 0.24]] as P2[]), [e - 0.0015, T - W * 1.5]], 0.003, { bevel: 0.001 });
      armour(g, 0.0046, [[B + 0.001, b0 - 0.01], [e - 0.006, b0 - 0.01], [e - 0.006, b0 + p.length * 0.16], [B + W * 0.3, b0 + p.length * 0.26], [B + 0.001, b0 + p.length * 0.26]], { t: 0.003, slot: 'shell2', bevel: 0.0008 }); lightLine(g, 0.0036, [[B + W * 0.3, b0 + p.length * 0.3], [B + W * 0.3, T - W * 2.2]], 0.0016);
    }
    if (p.kind === 1) { // a slab of light held by a spine
      g.use('glow').plate([[B + W * 0.12, b0 - 0.01], [E, b0 - 0.01], ...point.slice(0, 2), [B + W * 0.12, T - W * 0.7]], 0.004, { bevel: 0.0014 }); g.use('blade').plate([[B - 0.002, b0 - 0.02], [B + W * 0.24, b0 - 0.02], [B + W * 0.24, b0 + p.length * 0.4], [B + W * 0.14, b0 + p.length * 0.44], [B + W * 0.14, T - W * 1.4], [B - 0.002, T - W * 1.1]], 0.008, { bevel: 0.002 });
      armour(g, 0.0066, [[B, b0 - 0.012], [E - 0.004, b0 - 0.012], [E - 0.004, b0 + 0.02], [B + W * 0.42, b0 + 0.07], [B, b0 + 0.07]], { t: 0.006, slot: 'shell' });
    }
    if (p.kind === 2) { // two blades with light between them
      const c = 0.0045; g.use('blade').plate([[c, b0 - 0.02], [E - 0.004, b0 - 0.02], [E, b0 + 0.02], [E, T - W * 1.2], [c, T - W * 0.62]], 0.0085, { bevel: 0.0034 }); g.plate([[B, b0 - 0.02], [-c, b0 - 0.02], [-c, T - W * 0.5], [B, T]], 0.0085, { bevel: 0.0034 }); g.use('glow').box(0, (b0 + T - W * 1.4) / 2, 0, 0.003, T - W * 1.4 - b0, c * 2 + 0.003, 0);
      for (let i = 0; i < 3; i++) { const y = b0 + 0.05 + (p.length - 0.2) * i / 2; armour(g, 0.0062, [[-c - W * 0.2, y - 0.014], [c + W * 0.14, y - 0.006], [c + W * 0.14, y + 0.018], [-c - W * 0.2, y + 0.01]], { t: 0.0062, slot: 'shell2', bevel: 0.0014 }); }
    }
    // guard: one bent block, higher on the edge side
    const q = Math.max(0.026, W * 0.72); g.use('shell').plate([[-q, G - 0.01], [q - 0.004, G - 0.012], [q + 0.008, G + 0.016], [q - 0.002, G + 0.018], [q - 0.01, G + 0.006], [-q + 0.012, G + 0.012], [-q - 0.004, G + 0.004]], 0.03, { bevel: 0.0045 }); g.use('frame').box(0, G + 0.008, 0, 0.02, 0.026, W * 0.98, 0.003); armour(g, 0.0168, [[-0.012, G - 0.006], [0.004, G - 0.007], [0.012, G + 0.003], [-0.004, G + 0.005]], { t: 0.004, slot: 'accent', bevel: 0.0007 });
    handle(g, bottom, G - 0.006); anchor('blade_base', [0, b0, 0]); anchor('blade_tip', [0, T, 0]); if (p.grip > 0.16) anchor('hand_l_grip', [0, bottom + 0.045, 0]);
  },
});

weapon({
  ...HAND, id: 'knife_vibro', label: 'Vibro knife', family: 'Knives', carry: ['hip_l_socket', 'hip_r_socket'], tags: 'modern sci-fi future combat dagger tanto stealth special forces',
  params: [slider('length', 'Blade length', 0.1, 0.27, 0.165, 'mm'), slider('width', 'Blade width', 0.024, 0.044, 0.031, 'mm'), choice('shape', 'Blade', ['Tanto', 'Cleaver', 'Dagger']), choice('bow', 'Hand guard', ['No', 'Yes'])],
  slots,
  styles: {
    combat: { label: 'Vibro combat knife', era: 'future', mats: colours('militia') },
    stealth: { label: 'Silent agent dagger', era: 'future', params: { shape: 2, length: 0.185, width: 0.027 }, mats: { ...colours('covert'), blade: mat('anodised', '#24262a', 0.2) } },
    trench: { label: 'Breaching blade', era: 'future', params: { shape: 1, length: 0.24, width: 0.043, bow: 1 }, mats: { ...colours('toxin'), blade: mat('anodised', '#41454a', 0.3) } },
  },
  build({ g, p, anchor }) {
    const G = 0.056, T = G + p.length, W = p.width, h = W / 2, e = h - 0.0042, S = p.shape;
    if (S === 2) { g.use('blade').plate([[-h + 0.0042, G - 0.01], [e, G - 0.01], [e, T - W * 1.5], [0, T], [-e, T - W * 1.5]], 0.0056, { bevel: 0.0018 }); g.use('glow'); for (const k of [1, -1]) g.plate([[k * (e - 0.0012), G + 0.02], [k * h, G + 0.025], [k * h, T - W * 1.42], [k * 0.002, T + 0.003], [k * 0.001, T - 0.006], [k * (e - 0.0012), T - W * 1.55]], 0.0024, { bevel: 0.0008 }); }
    else { const tip: P2[] = S === 0 ? [[e, T - W * 0.95], [-h + 0.003, T]] : [[e, T - 0.006], [e - 0.008, T], [-h + 0.012, T - 0.004]]; g.use('blade').plate([[-h, G - 0.01], [e, G - 0.01], ...tip, [-h, T - (S ? 0.03 : 0.004)]], 0.0058, { bevel: 0.0019, holes: S ? [[[-h + 0.009, T - 0.05], [e - 0.012, T - 0.05], [e - 0.012, T - 0.03], [-h + 0.016, T - 0.03]]] : [] }); g.use('glow').plate([[e - 0.0015, G + 0.018], [h, G + 0.023], [h, T - (S ? 0.012 : W * 0.93)], ...(S ? [] : [[-h + 0.004, T + 0.0035], [-h + 0.006, T - 0.003]] as P2[]), [e - 0.0015, T - (S ? 0.01 : W * 1.02)]], 0.0026, { bevel: 0.0008 }); }
    armour(g, 0.0046, [[-h + 0.003, G], [e - 0.005, G], [e - 0.005, G + p.length * 0.2], [-h + W * 0.4, G + p.length * 0.42], [-h + 0.003, G + p.length * 0.42]], { t: 0.0034, slot: 'shell2', bevel: 0.0008 }); lightLine(g, 0.0034, [[-h + W * 0.34, G + p.length * 0.46], [-h + W * 0.34, G + p.length * 0.72]], 0.0015);
    g.use('shell').plate([[-0.024, G - 0.014], [0.02, G - 0.014], [0.028, G + 0.004], [0.018, G + 0.006], [-0.02, G + 0.003], [-0.028, G - 0.005]], 0.025, { bevel: 0.0035 }); handle(g, G - 0.012 - 0.1, G - 0.01, 0.025, 0.031); armour(g, 0.0142, [[-0.01, G - 0.011], [0.003, G - 0.011], [0.01, G], [-0.003, G]], { t: 0.0036, slot: 'accent', bevel: 0.0006 });
    if (p.bow) g.use('shell').plate([[0.012, G - 0.013], [0.026, G - 0.013], [0.05, G - 0.034], [0.05, G - 0.094], [0.03, G - 0.118], [0.01, G - 0.12], [0.01, G - 0.112], [0.026, G - 0.11], [0.0415, G - 0.091], [0.0415, G - 0.037], [0.024, G - 0.021], [0.012, G - 0.021]], 0.016, { bevel: 0.0024 });
    anchor('blade_base', [0, G + 0.01, 0]); anchor('blade_tip', [0, T, 0]);
  },
});

weapon({
  ...HAND, id: 'baton_shock', label: 'Shock baton', family: 'Axes & blunt', carry: ['hip_l_socket', 'hip_r_socket'], tags: 'modern sci-fi future police riot stun electric club hammer',
  params: [slider('length', 'Length', 0.3, 0.8, 0.44, 'mm'), slider('thick', 'Thickness', 0.02, 0.034, 0.026, 'mm'), slider('fins', 'Contacts', 2, 6, 4, undefined, 1), choice('head', 'Head', ['Baton', 'Hammer'])],
  slots,
  styles: {
    riot: { label: 'Riot shock baton', era: 'future', mats: colours('navy') },
    maul: { label: 'Impact maul', era: 'future', params: { head: 1, length: 0.76, thick: 0.032 }, mats: colours('militia') },
  },
  build({ g, p, anchor }) {
    const G = 0.06, T = G + p.length, w = p.thick, n = Math.round(p.fins), h = w / 2, up = (y0: number, y1: number, size: number, cut: number, bevel = 0.0014) => g.at({ rx: -90 }, () => g.prism(octo(size, size, cut), y0, y1, { bevel }));
    handle(g, G - 0.12, G - 0.004, 0.028, 0.034); g.use('shell'); up(G - 0.01, G + 0.018, 0.042, 0.011, 0.003); g.use('frame'); up(G + 0.01, T - (p.head ? 0.03 : 0.004), w * 0.74, w * 0.18);
    if (p.head) {
      const y = T - 0.045; g.use('shell').plate([[-0.062, y - 0.03], [-0.052, y - 0.04], [0.05, y - 0.04], [0.07, y - 0.026], [0.07, y + 0.026], [0.05, y + 0.04], [-0.052, y + 0.04], [-0.062, y + 0.03]], 0.056, { bevel: 0.009 }); g.use('frame').plate([[0.066, y - 0.03], [0.082, y - 0.03], [0.082, y + 0.03], [0.066, y + 0.03]], 0.062, { bevel: 0.004 }); g.plate([[-0.092, y - 0.012], [-0.058, y - 0.026], [-0.058, y + 0.026], [-0.092, y + 0.012]], 0.04, { bevel: 0.005 });
      armour(g, 0.031, [[-0.044, y - 0.026], [0.028, y - 0.026], [0.044, y - 0.01], [0.044, y + 0.026], [-0.028, y + 0.026], [-0.044, y + 0.01]], { t: 0.007, slot: 'shell2', holes: [[[-0.03, y - 0.012], [0.02, y - 0.012], [0.03, y - 0.002], [0.03, y + 0.012], [-0.02, y + 0.012], [-0.03, y + 0.002]]] }); g.use('glow').both(() => g.box(0.0276, y, 0, 0.002, 0.026, 0.062, 0)); g.use('glow').box(0, y, 0.08, 0.034, 0.008, 0.006, 0); g.use('accent').box(0, y - 0.052, 0, 0.034, 0.016, 0.034, 0.003);
      for (let i = 0; i < n; i++) { const q = G + 0.05 + (p.length - 0.21) * i / Math.max(1, n - 1); g.use('shell2'); up(q - 0.008, q + 0.008, w, w * 0.26); }
    } else { // four contact strips around a lit core, held by collars
      for (let i = 0; i < 4; i++) g.at({ ry: i * 90 }, () => { g.use('shell').at({ x: h * 0.8 }, () => g.plate([[-h * 0.42, G + 0.05], [h * 0.42, G + 0.06], [h * 0.42, T - 0.03], [-h * 0.42, T - 0.02]], h * 0.5, { bevel: 0.0014 })); g.at({ ry: 45 }, () => g.use('glow').box(h * 0.76, (G + T) / 2 + 0.02, 0, 0.003, p.length - 0.1, 0.003, 0)); });
      g.use('shell2'); for (let i = 0; i < n; i++) { const q = G + 0.056 + (p.length - 0.086) * i / Math.max(1, n - 1); up(q - 0.0055, q + 0.0055, w * 1.16, w * 0.32); } g.use('accent'); up(G + 0.018, G + 0.028, w * 1.05, w * 0.3); g.use('shell'); up(T - 0.016, T, w * 1.1, w * 0.32, 0.003);
    }
    anchor('blade_base', [0, G + 0.03, 0]); anchor('blade_tip', [0, T, 0]);
  },
});
