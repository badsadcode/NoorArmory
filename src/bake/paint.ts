/** What a surface looks like up close. Each look turns a 3D point into colour, roughness, metalness and height. Colours are sRGB 0..1. */
import { hexRgb, MATERIALS, type MatDef } from '../core/materials';
import type { Surface } from '../core/mesh';
import { clamp, noise3, smooth } from '../core/rng';
import type { MatInst } from '../core/types';

export interface Texel { r: number; g: number; b: number; rough: number; metal: number; /** metres */ height: number; glow: number }
export interface Paint { def: MatDef; rgb: [number, number, number]; under: [number, number, number]; under2: [number, number]; wear: number; dirt: number; /** 0 for everything that does not rust */ rust: number; pattern?: Surface['pattern']; size: number; grain: 0 | 1 | 2; seed: number; cast: boolean }

const RUSTS = new Set(['steel', 'satin', 'forged', 'iron', 'damascus', 'blued', 'parkerized', 'casehard', 'castmetal', 'wire']);
export function preparePaint(m: MatInst, s: Surface, wear: number, dirt: number, rust: number, seed: number): Paint {
  const def = MATERIALS[m.type] ?? MATERIALS.dark, u = def.under ?? ['#888888', 0.5, 0];
  return { def, rgb: hexRgb(m.color), under: hexRgb(u[0]), under2: [u[1], u[2]], wear: m.wear ?? wear, dirt, rust: RUSTS.has(m.type) ? rust : 0, pattern: s.pattern, size: s.size, grain: s.grain === 'x' ? 0 : s.grain === 'y' ? 1 : 2, seed: seed % 977, cast: false };
}
const T = Math.PI * 2, fract = (x: number) => x - Math.floor(x);

/** p = position, n = normal, edge = metres to the nearest sharp convex edge, ao = 0 (buried) .. 1 (open) */
export function paint(P: Paint, px: number, py: number, pz: number, nx: number, ny: number, nz: number, edge: number, ao: number, o: Texel) {
  // l runs along the grain, a and b across it
  const l = P.grain === 0 ? px : P.grain === 1 ? py : pz, a = P.grain === 0 ? pz : px, b = P.grain === 0 ? py : P.grain === 1 ? pz : py, s = P.seed * 3.71, d = P.def;
  let [r, g, bl] = P.rgb, rough = d.rough, metal = d.metal, h = 0, wear = P.wear, k = 1; o.glow = 0;
  const qx = px * 0.8 + py * 0.6, qy = py * 0.8 - px * 0.6, qz = pz * 0.94 + qx * 0.34; // turned, so the noise lattice never lines up with a flat side
  const big = noise3(qx * 38 + s, qy * 38, qz * 38) * 0.75 + noise3(qy * 83, qz * 83 + s, qx * 83) * 0.35, mid = noise3(qx * 170 + s, qy * 170, qz * 170), fine = noise3(px * 900 + s, py * 900, pz * 900);

  switch (d.look) {
    case 'polished': case 'brushed': {
      const line = noise3(a * 2600 + s, b * 2600, l * (d.look === 'brushed' ? 24 : 60)), stain = smooth(0.15, 0.75, noise3(px * 31 + s, py * 23 + 9, pz * 37) * 0.6 + big * 0.3 + mid * 0.35);
      k = 1 + (d.look === 'brushed' ? 0.045 : 0.02) * line + 0.02 * big - stain * wear * 0.1; rough += line * (d.look === 'brushed' ? 0.06 : 0.025) + stain * wear * 0.1 + wear * 0.06; h = line * 1.2e-6;
      // hairline scratches, mostly along the piece
      const q = noise3(a * 1400 + l * 90, b * 1400, l * 7 + s); if (q > 0.72 - wear * 0.12) { k *= 1.08; rough += 0.12 * wear; h -= 3e-6 * wear; }
      break;
    }
    case 'damascus': {
      const w = noise3(px * 90 + s, py * 60, pz * 90) * 2 + noise3(px * 260, py * 190 + s, pz * 260) * 0.8, v = 0.5 + 0.5 * Math.sin((l * 180 + a * 1500 + b * 1500) * 0.8 + w * 7); k = 0.8 + 0.28 * smooth(0.3, 0.7, v); rough += 0.14 * (1 - v); h = v * 2e-6; break;
    }
    case 'forged': case 'cast': {
      const f = d.look === 'forged', dent = noise3(px * 95 + s, py * 95, pz * 95), grit = noise3(px * 620 + s, py * 620, pz * 620); h = (f ? 5e-5 * dent + 7e-6 * grit : 9e-6 * grit); k = 1 + 0.09 * big + 0.07 * dent + 0.05 * grit; rough += 0.06 * grit - 0.05 * dent;
      const rust = smooth(0.25, 0.8, big * 0.6 + mid * 0.45 + wear * 0.7 - 0.35) * wear * (metal > 0.5 && r < 0.6 && Math.abs(r - bl) < 0.12 ? 0.45 : 0); r += (0.36 - r) * rust; g += (0.2 - g) * rust; bl += (0.12 - bl) * rust; rough += rust * 0.3; metal *= 1 - rust * 0.7;
      if (d.under) { const rub = smooth(0.0016 * wear + 0.0001, 0, edge * (1 + 0.6 * mid)) * wear * d.chip!; mix(P.under[0], P.under[1], P.under[2], P.under2[0], P.under2[1], rub); }
      else { const hi = smooth(0.0022, 0, edge) * (0.25 + wear * 0.5); k *= 1 + hi * 0.45; rough -= hi * 0.16; }
      break;
    }
    case 'coated': case 'camo': {
      if (d.look === 'camo') { const c = noise3(px * 26 + s, py * 34, pz * 17) + 0.35 * noise3(px * 70, py * 80 + s, pz * 50); if (c > 0.28) { r *= 0.52; g *= 0.55; bl *= 0.55; } else if (c < -0.3) { r = Math.min(1, r * 1.38 + 0.05); g = Math.min(1, g * 1.33 + 0.04); bl = Math.min(1, bl * 1.3 + 0.03); } }
      k = 1 + 0.05 * big + 0.03 * mid; rough += 0.05 * mid + 0.03 * fine; h = fine * 1.5e-6;
      // finish rubs off edges first, then in patches handled often
      const w2 = wear * wear, e = edge * (1 + 0.75 * mid + 0.35 * fine), rub = Math.max(smooth(0.00012 + 0.0019 * wear, 0.00005 + 0.0005 * wear, e) * smooth(0.02, 0.4, wear), smooth(0.78 - w2 * 0.35, 0.95 - w2 * 0.3, big * 0.5 + mid * 0.5 + 0.18 * fine) * wear * 0.8) * d.chip!;
      mix(P.under[0], P.under[1], P.under[2], P.under2[0], P.under2[1], rub); if (metal > 0.3 && d.under) { k *= 1; } h -= rub * 6e-6;
      const q = noise3(a * 1100 + l * 60, b * 1100, l * 9 + s); if (q > 0.86 - wear * 0.16) { r += 0.07 * wear; g += 0.07 * wear; bl += 0.07 * wear; }
      break;
    }
    case 'wood': {
      // growth rings around an axis that wanders a little; pores and streaks along the grain
      const wx = a + 0.016 + 0.004 * noise3(l * 5 + s, 3, 1), wy = b * 0.8 + 0.022 + 0.005 * noise3(l * 4, s, 7), rad = Math.hypot(wx, wy) + 0.0012 * noise3(a * 60, b * 60, l * 7 + s), ring = fract(rad * 290), late = smooth(0.45, 0.92, ring) * (1 - smooth(0.94, 1, ring));
      const pore = noise3(a * 2600 + s, b * 2600, l * 85), streak = noise3(a * 420, b * 420 + s, l * 9); k = 1.06 - 0.3 * late + 0.13 * streak + 0.1 * big - (pore > 0.45 ? 0.16 : 0); r *= 1 + 0.04 * streak; rough += 0.07 * pore + 0.04 * late; h = -(pore > 0.45 ? 9e-6 : 0) - late * 3e-6;
      const old = d.rough > 0.8 ? 1 : 0, dent = smooth(0.62, 0.8, mid * 0.6 + big * 0.5) * wear; k *= 1 - 0.28 * dent - old * 0.12 * (pore > 0.2 ? 1 : 0); h -= dent * 5e-5; const rub = smooth(0.0035 * wear, 0, edge * (1 + 0.5 * mid)) * wear; k *= 1 + 0.35 * rub; rough += rub * 0.12;
      break;
    }
    case 'leather': {
      const c = cells(px * 620 + s, py * 620, pz * 620), crease = smooth(0.35, 0.7, Math.abs(noise3(px * 120 + s, py * 90, pz * 120))); h = c * 2.2e-5 - (1 - crease) * 1e-5; k = 0.9 + 0.14 * c + 0.12 * big; rough += 0.08 * (1 - c); const rub = clamp(smooth(0.003, 0, edge) + smooth(0.2, 0.9, big + 0.3 * mid) * 0.5, 0, 1) * wear; k *= 1 + 0.45 * rub; rough -= 0.12 * rub; break;
    }
    case 'polymer': { h = fine * 7e-6 + noise3(px * 2100, py * 2100, pz * 2100 + s) * 5e-6; k = 1 + 0.06 * fine + 0.05 * big; rough += 0.05 * fine; const rub = smooth(0.0016 * wear + 0.0001, 0, edge * (1 + 0.6 * mid)) * wear; r += 0.12 * rub; g += 0.12 * rub; bl += 0.12 * rub; rough -= 0.12 * rub; const q = noise3(a * 900 + l * 130, b * 900, l * 14 + s); if (q > 0.84 - wear * 0.14) { r += 0.05 * wear; g += 0.05 * wear; bl += 0.05 * wear; } break; }
    case 'horn': { const st = noise3(a * 300 + s, b * 300, l * 16), v = noise3(px * 45, py * 45 + s, pz * 45); k = 1 + 0.2 * st + 0.22 * v; rough += 0.08 * st; h = st * 5e-6; const crack = Math.abs(noise3(a * 500, b * 500 + s, l * 11)); if (crack < 0.02) { k *= 0.7; h -= 1.5e-5; } break; }
    case 'fabric': case 'cord': { const u = Math.sin(l * 2600), v = Math.sin((a + b) * 2600); h = (u * v) * 2e-5; k = 0.92 + 0.1 * u * v + 0.08 * big + 0.05 * fine; const fray = smooth(0.002, 0, edge) * wear; k *= 1 + 0.25 * fray; break; }
    case 'stone': { const c = noise3(px * 70 + s, py * 45, pz * 70), rip = Math.sin(Math.hypot(px * 1.4, (py - 0.02) * 0.9, pz) * 900 + c * 6); h = c * 3e-4 + rip * 2.2e-5; k = 1 + 0.2 * c + 0.05 * rip + 0.05 * fine; rough += 0.06 * rip; const hi = smooth(0.002, 0, edge); k *= 1 + 0.35 * hi; break; }
    case 'lens': { const t = clamp(0.5 + (nx * 0.4 + ny) * 0.9, 0, 1); r = r * (0.6 + 0.9 * t); g = g * (0.7 + 0.5 * t); bl = bl * (0.8 + 0.7 * (1 - t)); rough = 0.05 + 0.03 * wear * Math.max(0, big); break; }
    case 'glow': o.glow = 1; break;
    case 'crystal': { const f = noise3(px * 90 + s, py * 60, pz * 90), c = Math.abs(noise3(px * 160, py * 110 + s, pz * 160)); k = 0.8 + 0.35 * f + (c < 0.05 ? 0.5 : 0); rough = 0.08 + 0.05 * c; o.glow = d.glow! * (0.6 + 0.6 * f + (c < 0.05 ? 0.8 : 0)); break; }
    case 'plain': k = 1 + 0.04 * mid; if (d.label.startsWith('Carbon')) { const u = Math.floor(l * 420) + Math.floor((a + b) * 420); const tw = ((u % 4) + 4) % 4 < 2 ? 1 : 0; k = 0.75 + 0.6 * tw; rough += 0.12 * tw; } break;
  }

  // ---- relief patterns on top
  const z = P.size;
  switch (P.pattern) {
    case 'checker': { const [u, v] = around(P, px, py, pz, nx, ny, nz), p1 = tri((u + v) / z), p2 = tri((u - v) / z), m = Math.min(p1, p2) * 2; h += clamp(m, 0, 1) * z * 0.16; k *= 0.66 + 0.4 * clamp(m, 0, 1); rough += 0.06 * (1 - m); break; }
    case 'stipple': { const c = cells(px / z * 1.1 + s, py / z * 1.1, pz / z * 1.1); h += c * z * 0.12; k *= 0.82 + 0.24 * c; rough += 0.1; break; }
    case 'serrate': { const t = fract(l / z), v = t < 0.62 ? t / 0.62 : 1 - (t - 0.62) / 0.38; h += v * z * 0.24; k *= 0.62 + 0.42 * v; break; }
    case 'ribs': { const t = Math.abs(fract(l / z) - 0.5) * 2, v = smooth(0.25, 0.55, t); h += v * Math.min(z * 0.2, 0.0006); k *= 0.72 + 0.3 * v; break; }
    case 'spiral': { const ang = Math.atan2(a, b) / T, t = fract((l + ang * z) / z), v = Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2)); h += v * Math.min(z * 0.22, 0.0011); k *= 0.6 + 0.45 * v; const seam = smooth(0.1, 0, Math.min(t, 1 - t)); rough += 0.1 * seam; break; }
    case 'cord': { // braided handle: diamonds of ray skin show between crossing bands
      const side = b > 0 ? 1 : -1, w = a / 0.026, q = l / z, c1 = Math.abs(fract(q * 0.5 + w * 0.5 * side) - 0.5) * 2, c2 = Math.abs(fract(q * 0.5 - w * 0.5 * side) - 0.5) * 2, band = Math.max(smooth(0.42, 0.55, c1), smooth(0.42, 0.55, c2)), on = Math.max(band, smooth(0.7, 0.9, Math.abs(P.grain === 1 ? nz : ny)));
      if (on < 0.5) { const c = cells(px * 900, py * 900, pz * 900); r = 0.8 * (0.8 + 0.25 * c); g = 0.76 * (0.8 + 0.25 * c); bl = 0.66 * (0.8 + 0.25 * c); rough = 0.5; h += c * 6e-5; k = 1; } else { h += on * 0.0011; k *= 0.85 + 0.2 * Math.max(c1, c2); }
      break; }
    case 'edge': { r += (0.78 - r) * 0.55; g += (0.79 - g) * 0.55; bl += (0.8 - bl) * 0.55; if (d.metal > 0.5) { rough = Math.max(0.16, rough * 0.7) + 0.05 * wear; const nick = noise3(px * 90, py * 260 + s, 3); if (nick > 0.8 - wear * 0.18 && edge < 0.0012 * wear) { k *= 0.62; rough += 0.25; } } break; }
    case 'feather': { const t = fract((l + Math.abs(b) * 1.2 + Math.abs(a) * 1.2) / z); h += t * 5e-5; k *= 0.85 + 0.2 * t; if (noise3(l * 60 + s, 1, 2) > 0.35) k *= 0.6; break; }
    case 'weave': { const u = fract(l / z), v = fract((a + b) / z), c = (u < 0.5) === (v < 0.5) ? 1 : 0; h += (c ? Math.sin(u * T * 2) ** 2 : Math.sin(v * T * 2) ** 2) * z * 0.05; k *= 0.82 + 0.2 * c; break; }
  }

  // ---- rust: spots that grow together, first where the finish is gone or water stays; rough, matt and slightly raised
  if (P.rust > 0) {
    const spot = noise3(qx * 260 + s, qy * 260 + 5, qz * 260), where = big * 0.55 + mid * 0.4 + spot * 0.25 + 0.35 * (1 - ao) + 0.35 * smooth(0.0025, 0, edge), t = smooth(0.95 - P.rust * 1.15, 1.35 - P.rust * 1.15, where) * (P.pattern === 'edge' ? 0.55 : 1), tone = 0.5 + 0.5 * mid + 0.25 * spot;
    r += ((0.3 + 0.2 * tone) - r) * t * 0.92; g += ((0.15 + 0.1 * tone) - g) * t * 0.92; bl += ((0.08 + 0.03 * tone) - bl) * t * 0.92; rough += (0.88 - rough) * t; metal *= 1 - 0.85 * t; h += t * (6e-6 + 1.2e-5 * spot);
  }

  // ---- dirt gathers where it is sheltered; crevices are darker even when clean, which also carries over to tools that only read colour
  const cav = 1 - ao, grime = clamp(smooth(0.2, 0.75, cav + 0.25 * mid) * (0.25 + P.dirt) + smooth(0.35, 0.9, big + 0.4 * mid) * P.dirt * 0.35, 0, 0.85) * (d.look === 'lens' ? 0.25 : d.look === 'glow' ? 0 : 1);
  r *= k; g *= k; bl *= k; const dark = 1 - 0.32 * cav * (o.glow ? 0 : 1); r *= dark; g *= dark; bl *= dark;
  r += (0.12 - r) * grime * 0.6; g += (0.1 - g) * grime * 0.6; bl += (0.08 - bl) * grime * 0.6; rough += (0.88 - rough) * grime * 0.7; metal *= 1 - grime * 0.6;
  o.r = clamp(r, 0, 1); o.g = clamp(g, 0, 1); o.b = clamp(bl, 0, 1); o.rough = clamp(rough, 0.04, 1); o.metal = clamp(metal, 0, 1); o.height = h;

  function mix(ur: number, ug: number, ub: number, uRough: number, uMetal: number, t: number) { r += (ur - r) * t; g += (ug - g) * t; bl += (ub - bl) * t; rough += (uRough - rough) * t; metal += (uMetal - metal) * t; }
}
/** triangle wave 0..1 */
const tri = (x: number) => 1 - Math.abs(fract(x) * 2 - 1);
/** surface coordinates: along the grain, and across it over the face the texel is on */
function around(P: Paint, x: number, y: number, z: number, nx: number, ny: number, nz: number): [number, number] {
  const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
  if (P.grain === 1) return [y, ax > az ? z : x]; if (P.grain === 0) return [x, ay > az ? z : y]; return ax > ay && ax > az * 0.5 ? [z, y] : [z, ay > ax ? x : y];
}
/** pebble pattern, 1 in the middle of a pebble, 0 between pebbles */
function cells(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let d1 = 9, d2 = 9;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const X = xi + i, Y = yi + j, Z = zi + k; let n = Math.imul(X, 374761393) + Math.imul(Y, 668265263) + Math.imul(Z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16;
    const dx = X + ((n & 255) / 255) * 0.8 + 0.1 - x, dy = Y + (((n >> 8) & 255) / 255) * 0.8 + 0.1 - y, dz = Z + (((n >> 16) & 255) / 255) * 0.8 + 0.1 - z, d = dx * dx + dy * dy + dz * dz; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return clamp((Math.sqrt(d2) - Math.sqrt(d1)) * 2.4, 0, 1);
}
