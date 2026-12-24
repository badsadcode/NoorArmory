/** Making recipes: from a style, by dice, and from files. */
import { ATTACHMENTS, WEAPONS } from './catalog';
import { assemble, fits, optionsFor, styleOf } from './assemble';
import { bodies, bodyAt, carries, clashes, shared, SHARED } from './clash';
import { hashText, lerp, Rng } from './rng';
import type { AttachmentInst, Params, Recipe } from './types';

const copy = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

export function makeRecipe(type: string, style?: string, seed = 1): Recipe {
  const d = WEAPONS[type]; if (!d) throw new Error('Unknown weapon type: ' + type);
  const sid = style && d.styles[style] ? style : Object.keys(d.styles)[0], s = d.styles[sid], attachments: Record<string, AttachmentInst> = {};
  for (const [k, a] of Object.entries(s.loadout ?? {})) attachments[k] = typeof a === 'string' ? { type: a } : copy(a);
  return { version: 1, name: s.label, type, style: sid, seed, params: {}, mats: {}, wear: 0.35, dirt: 0.2, detail: 'mid', attachments };
}

/**
 * One number for how used a weapon looks, 0 = new, 1 = found in a ditch. Give every weapon of a set the same number and
 * they look equally old. 0.35 is how weapons come out of the library; rust only starts beyond that.
 */
export const worn = (x: number) => { const v = Math.min(1, Math.max(0, x)), r = (n: number) => +n.toFixed(3); return { wear: r(v), dirt: r(v < 0.35 ? v * 0.2 / 0.35 : 0.2 + (v - 0.35) * 0.6 / 0.65), rust: r(Math.max(0, (v - 0.35) / 0.65)) }; };
/** wear, dirt and rust, to carry over to another weapon */
export const ageOf = (r: Recipe) => ({ wear: r.wear, dirt: r.dirt, ...(r.rust ? { rust: r.rust } : {}) });

/** same type, style and seed -> the same weapon, always */
export function randomRecipe(seed: number, type?: string, style?: string): Recipe {
  const R = new Rng(hashText('armory') ^ seed), t = type ?? R.pick(Object.keys(WEAPONS).filter(k => WEAPONS[k].family !== 'Ammunition')), d = WEAPONS[t], r = makeRecipe(t, style ?? R.pick(Object.keys(d.styles)), seed), s = styleOf(d, r.style);
  const p: Params = {};
  for (const q of d.params) {
    if (s.fixed?.includes(q.id)) { R.next(); continue; }
    const base = s.params?.[q.id] ?? q.def, x = R.next();
    // sliders move around the style's own value, so a rapier stays a rapier; choices mostly stay put
    if (q.options) { if (x > 0.8) p[q.id] = Math.floor(((x - 0.8) / 0.2) * q.options.length * 0.999); }
    else { const span = (q.max - q.min) * 0.22, v = base + (x * 2 - 1) * span, st = q.step ?? (q.max - q.min) / 200; p[q.id] = +Math.min(q.max, Math.max(q.min, Math.round(v / st) * st)).toFixed(5); }
  }
  r.params = p; r.wear = +R.range(0.1, 0.8).toFixed(2); r.dirt = +R.range(0.05, 0.5).toFixed(2);
  // attachments: walk the mounts twice, because an attachment can bring its own mounts
  const D = new Rng(hashText('clear') ^ seed); // second choices have dice of their own, so a weapon without clashes comes out as it always did
  for (let pass = 0; pass < 2; pass++) { const now = assemble(r), there = bodies(now); for (const m of now.mounts) {
    if (m.item || r.attachments[m.path] || !R.chance(MUST.has(m.kind) ? 1 : EXTRA.has(m.kind) ? 0.1 : 0.3)) continue;
    let list = optionsFor(m, d, r.style); if (!list.length) continue; let id = R.pick(list).id; const slide = +lerp(0.15, 0.85, R.next()).toFixed(2);
    for (;;) {
      const inst = { type: id, slide }, b = bodyAt(m, inst, r); if (![...there].some(([p, o]) => !carries(p, m.path) && shared(b, o) > SHARED)) { r.attachments[m.path] = inst; there.set(m.path, b); break; }
      list = list.filter(a => a.id !== id); if (!list.length) break; id = D.pick(list).id;
    }
  } }
  return apart(prune(r));
}
const MUST = new Set(['mag', 'mag_pistol', 'stock', 'pommel', 'nock']);
const EXTRA = new Set(['butt', 'wrap', 'mark', 'panel', 'charm', 'sight_back', 'sight_side', 'sight_top', 'lens_front', 'mag_foot', 'inlay', 'muzzle_clamp', 'grip_foot', 'lock', 'barrel_top', 'cannon_muzzle']); // one or two of these make a weapon somebody's own, six make it a Christmas tree

/** Takes off what runs through something else. New proportions can push the style's own attachments into each other. */
function apart(r: Recipe): Recipe {
  for (let i = 0; i < 20; i++) {
    const m = assemble(r), c = clashes(m)[0]; if (!c) break; const must = (p: string) => MUST.has(m.mounts.find(x => x.path === p)!.kind), off = must(c.b) && !must(c.a) ? c.a : c.b; // a magazine stays, the sling goes
    for (const k of Object.keys(r.attachments)) if (k === off || k.startsWith(off + '/')) delete r.attachments[k];
  }
  return r;
}
/** throws out attachments that do not fit any more, for example after switching style */
export function prune(r: Recipe): Recipe {
  for (let i = 0; i < 4; i++) { const lost = assemble(r).dropped; if (!lost.length) break; for (const k of lost) delete r.attachments[k]; }
  return r;
}
/** keeps what still fits when the style changes and fills the rest from the new style's loadout */
export function restyle(r: Recipe, style: string): Recipe {
  const next = makeRecipe(r.type, style, r.seed), d = WEAPONS[r.type];
  Object.assign(next, ageOf(r)); next.detail = r.detail;
  const mounts = new Map(assemble(next).mounts.map(m => [m.path, m]));
  const came = makeRecipe(r.type, r.style).attachments; // what the old style brought along makes way, what was chosen by hand stays
  for (const [k, a] of Object.entries(r.attachments)) { const m = mounts.get(k), def = ATTACHMENTS[a.type]; if (m && (!next.attachments[k] || a.type !== came[k]?.type) && def && fits(def, m, d, style)) next.attachments[k] = a; }
  return prune(next);
}

/** checks a file that came from outside. Unknown parts are dropped with a note instead of failing. */
export function readRecipe(text: string): { recipe: Recipe; notes: string[] } {
  const x = JSON.parse(text), notes: string[] = [];
  if (!x || typeof x !== 'object' || x.version !== 1 || typeof x.type !== 'string') throw new Error('This is not a NoorArmory project.');
  const d = WEAPONS[x.type]; if (!d) throw new Error(`This project uses a weapon type this version does not know: ${x.type}`);
  if (!d.styles[x.style]) notes.push('Its style is unknown, so the default style is used.');
  const base = makeRecipe(x.type, x.style), num = (v: unknown, f: number) => (typeof v === 'number' && Number.isFinite(v) ? v : f);
  const nums = (o: unknown): Params => Object.fromEntries(Object.entries((o ?? {}) as object).filter(([, v]) => typeof v === 'number' && Number.isFinite(v)));
  const matsOf = (o: unknown) => Object.fromEntries(Object.entries((o ?? {}) as Record<string, { type?: string; color?: string; wear?: number }>).filter(([, m]) => m && typeof m.type === 'string' && m.type in MATS && /^#[0-9a-f]{6}$/i.test(m.color ?? '')).map(([k, m]) => [k, { type: m.type!, color: m.color!, ...(typeof m.wear === 'number' ? { wear: m.wear } : {}) }]));
  const attachments: Record<string, AttachmentInst> = {};
  for (const [k, a] of Object.entries((x.attachments ?? {}) as Record<string, AttachmentInst>)) { if (!a || !ATTACHMENTS[a.type]) { notes.push(`Unknown attachment left out: ${a?.type ?? k}`); continue; } attachments[k] = { type: a.type, slide: num(a.slide, 0.5), params: nums(a.params), mats: matsOf(a.mats) }; }
  const recipe: Recipe = { ...base, name: String(x.name ?? base.name).slice(0, 80), seed: num(x.seed, 1) >>> 0, params: nums(x.params), mats: matsOf(x.mats), wear: Math.min(1, Math.max(0, num(x.wear, 0.35))), dirt: Math.min(1, Math.max(0, num(x.dirt, 0.2))), ...(num(x.rust, 0) > 0 ? { rust: Math.min(1, num(x.rust, 0)) } : {}), detail: ['low', 'mid', 'high'].includes(x.detail) ? x.detail : 'mid', attachments };
  const lost = assemble(recipe).dropped; if (lost.length) notes.push(`These attachments no longer fit and were removed: ${lost.join(', ')}`);
  return { recipe: prune(recipe), notes };
}
import { MATERIALS as MATS } from './materials';
